"""Razorpay payment integration.

Uses direct REST calls via ``httpx`` (Basic Auth with key_id:key_secret)
against the Razorpay Orders API, rather than the synchronous ``razorpay``
Python SDK, to stay consistent with the rest of this async codebase.

Two independent signature checks matter here, and they are NOT the same:
  - ``verify_payment_signature``: checked on the client-side "payment success"
    callback (``order_id|payment_id`` HMAC-SHA256 with the key secret).
  - ``verify_webhook_signature``: checked on the server-to-server webhook,
    which HMACs the *raw* request body (must not be re-serialised JSON) with
    a separate webhook secret configured in the Razorpay dashboard.

Both checks MUST pass before a booking is ever marked as paid — the
client-side callback alone is not trustworthy on its own, and is treated as
a fast-path UX signal while the webhook is the durable source of truth.
"""

from __future__ import annotations

import hashlib
import hmac
import uuid
from datetime import UTC, datetime

import httpx
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.exceptions import (
    AppError,
    NotFoundError,
    PermissionDeniedError,
    UnauthorizedError,
    ValidationError,
)
from app.core.logging import get_logger
from app.models.booking import Booking
from app.models.catalog import HealthPackage, TestCatalog
from app.models.payment import Payment
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.payment_repository import PaymentRepository

logger = get_logger(__name__)

_RAZORPAY_BASE_URL = "https://api.razorpay.com/v1"
# How far back to look for an unsettled earlier order before opening a new one.
OPEN_ORDER_LOOKBACK_HOURS = 48


class PaymentProviderUnavailableError(AppError):
    """Razorpay couldn't be reached; nothing was created or charged."""

    status_code = 503
    code = "payment_provider_unavailable"


class AlreadyPaidError(ValidationError):
    """The bookings were paid on an earlier order; don't charge again."""

    status_code = 409
    code = "already_paid"


async def _amount_for_booking(db: AsyncSession, booking: Booking) -> int:
    """Resolve the amount to charge, in paise (INR smallest unit)."""
    amount: int | None = None
    if booking.amount_paise:
        amount = booking.amount_paise
    elif booking.package_id is not None:
        package = await db.get(HealthPackage, booking.package_id)
        if package is not None and package.price is not None:
            amount = int(package.price) * 100
    elif booking.test_id is not None:
        test = await db.get(TestCatalog, booking.test_id)
        if test is not None and test.price is not None:
            amount = int(test.price) * 100
    if amount is None:
        raise ValidationError("Unable to determine an amount for this booking")
    if amount < 100:
        # Razorpay's minimum chargeable amount is 100 paise (₹1).
        raise ValidationError("Payment amount must be at least ₹1")
    return amount


def home_collection_fee_paise(bookings: list[Booking], items_total_paise: int) -> int:
    """Same rule the /book page displays: a flat fee for home collection
    when the items total is below ``HOME_COLLECTION_FREE_ABOVE``."""
    if settings.HOME_COLLECTION_FEE <= 0:
        return 0
    if not any(b.collection_type == "home" for b in bookings):
        return 0
    if items_total_paise >= settings.HOME_COLLECTION_FREE_ABOVE * 100:
        return 0
    return settings.HOME_COLLECTION_FEE * 100


async def _create_razorpay_order(body: dict) -> dict:
    """Orders API. The amount always comes from our database, never the app."""
    try:
        async with httpx.AsyncClient(
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET), timeout=15.0
        ) as client:
            resp = await client.post(f"{_RAZORPAY_BASE_URL}/orders", json=body)
    except httpx.HTTPError as exc:
        logger.warning("Razorpay order creation unreachable: %s", type(exc).__name__)
        raise PaymentProviderUnavailableError(
            "Online payment is temporarily unavailable. Please try again in a minute."
        ) from exc
    if resp.status_code in (401, 403):
        logger.error("Razorpay auth failed: %s", resp.status_code)
        raise UnauthorizedError("Razorpay authentication failed — check API keys")
    if resp.status_code >= 400:
        logger.error("Razorpay order creation failed: %s %s", resp.status_code, resp.text)
        raise ValidationError("Unable to create payment order")
    return resp.json()


async def create_order(
    db: AsyncSession,
    *,
    booking_ids: list[uuid.UUID],
    user: User | None,
    apply_home_collection_fee: bool = False,
    collection_fee_override_paise: int | None = None,
) -> tuple[Payment, list[Booking]]:
    """Create a single Razorpay order covering one or more bookings.

    When a user books several tests/packages together, all of their
    ``booking_ids`` should be passed here so they pay ONCE for the combined
    total instead of once per booking.
    """
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise ValidationError("Payments are not configured")
    if not booking_ids:
        raise ValidationError("At least one booking is required to create a payment order")

    # De-dupe while preserving order.
    seen: set[uuid.UUID] = set()
    unique_ids = [b for b in booking_ids if not (b in seen or seen.add(b))]

    booking_repo = BookingRepository(db)
    bookings: list[Booking] = []
    for booking_id in unique_ids:
        booking = await booking_repo.get_by_id(booking_id)
        if booking is None:
            raise NotFoundError(f"Booking {booking_id} not found")
        # Guest bookings (user_id is None) may be paid by anyone holding the
        # booking id; bookings tied to an account may only be paid by that account.
        if booking.user_id is not None and (user is None or booking.user_id != user.id):
            raise PermissionDeniedError("You do not have access to this booking")
        if booking.payment_status == "paid":
            raise ValidationError("This booking has already been paid for")
        if booking.status == "cancelled":
            raise ValidationError("This booking has been cancelled and can no longer be paid for")
        bookings.append(booking)

    # An earlier checkout for these bookings may have been paid even though
    # the app never heard back (app killed, UPI app switch, network). Ask
    # Razorpay before opening a new order, so nobody pays twice.
    payment_repo = PaymentRepository(db)
    for open_order in await payment_repo.open_orders_for(
        [b.id for b in bookings], hours=OPEN_ORDER_LOOKBACK_HOURS
    ):
        await refresh_order(db, open_order, record_failures=False)
    if any(b.payment_status == "paid" for b in bookings):
        raise AlreadyPaidError(
            "Your earlier payment for this booking went through, so there's nothing more to pay."
        )

    amounts = [await _amount_for_booking(db, booking) for booking in bookings]
    total_amount = sum(amounts)
    if collection_fee_override_paise is not None:
        # Home visits carry their own fee (per-PIN rule) shown at booking.
        total_amount += max(collection_fee_override_paise, 0)
    elif apply_home_collection_fee:
        total_amount += home_collection_fee_paise(bookings, total_amount)

    order = await _create_razorpay_order(
        {
            "amount": total_amount,
            "currency": "INR",
            "receipt": str(bookings[0].id),
            # Capture immediately on success — otherwise an "authorized"
            # payment is auto-refunded by Razorpay if never captured.
            "payment_capture": 1,
            "notes": {"booking_ids": ",".join(str(b.id) for b in bookings)},
        }
    )

    payment = await payment_repo.create(
        booking_id=bookings[0].id,
        extra_booking_ids=[str(b.id) for b in bookings[1:]] or None,
        user_id=user.id if user is not None else bookings[0].user_id,
        razorpay_order_id=order["id"],
        amount=total_amount,
        currency=order.get("currency", "INR"),
        status="created",
    )
    for booking, amount in zip(bookings, amounts, strict=True):
        await booking_repo.update_payment_status(
            booking, payment_status="pending", amount_paise=amount
        )
    await db.commit()
    await db.refresh(payment)

    # Intentionally no notification here: an order being *created* just means
    # the checkout modal is about to open — the user hasn't paid (or even
    # tried) yet. Only genuine outcomes (paid / failed, below) should ever
    # reach the patient's inbox/phone.
    return payment, bookings


def _payment_booking_ids(payment: Payment) -> list[uuid.UUID]:
    """All bookings covered by a single payment (primary + any extras)."""
    ids = [payment.booking_id]
    for raw in payment.extra_booking_ids or []:
        ids.append(uuid.UUID(raw))
    return ids


async def _mark_bookings_payment_status(
    db: AsyncSession, payment: Payment, *, payment_status: str, notify: bool = True
) -> None:
    """Updates each covered booking's payment_status. ``notify`` should be
    False when this is a repeat confirmation of a state we already recorded
    (e.g. a Razorpay webhook retry, or the webhook arriving after the
    client-side ``/verify`` callback already handled the same payment) —
    otherwise the patient gets duplicate "payment successful" emails/SMS."""
    booking_repo = BookingRepository(db)
    for booking_id in _payment_booking_ids(payment):
        booking = await booking_repo.get_by_id(booking_id)
        if booking is not None:
            # A booking can have several orders (the patient retried checkout).
            # A late failure/pending event for an abandoned order must never
            # undo a payment that succeeded on another one — only a refund can.
            if booking.payment_status == "paid" and payment_status not in {"paid", "refunded"}:
                continue
            await booking_repo.update_payment_status(booking, payment_status=payment_status)
            if (
                payment_status == "paid"
                and booking.status == "cancelled"
                and booking.visit_id is None
            ):
                await _flag_paid_after_cancellation(db, booking)
            if not notify:
                continue
            if payment_status == "paid":
                await _queue_payment_notification(db, booking, notification_type="payment")
            elif payment_status == "failed":
                await _queue_payment_notification(db, booking, notification_type="payment_failed")


async def _flag_paid_after_cancellation(db: AsyncSession, booking: Booking) -> None:
    """Money arrived for a booking that was already cancelled; staff must refund
    it (shown as a "Refund due" alert until the refund webhook lands)."""
    from app.services.collect.common import record_event

    await record_event(
        db,
        entity_type="booking",
        entity_id=booking.id,
        event="paid_after_cancellation",
        details={"amount_paise": booking.amount_paise},
    )


async def _confirm_collect_visits(db: AsyncSession, payment: Payment) -> None:
    """QXL Collect: a verified payment confirms the home visit and queues it
    for dispatch. No-op for website bookings without a visit."""
    from app.services.collect.visits import on_bookings_paid

    await on_bookings_paid(db, _payment_booking_ids(payment))


async def _queue_payment_notification(
    db: AsyncSession, booking: Booking, *, notification_type: str = "payment"
) -> None:
    """Best-effort payment SMS/email (success, failed, or pending/processing)
    — never blocks the payment flow."""
    try:
        from app.services.booking_notification_service import queue_notification

        channel = "both" if booking.patient_email else "sms"
        await queue_notification(
            db,
            booking=booking,
            channel=channel,
            notification_type=notification_type,
            created_by="system",
        )
    except Exception:  # noqa: BLE001
        logger.exception(
            "Failed to queue %s notification for booking=%s", notification_type, booking.id
        )


def verify_payment_signature(*, order_id: str, payment_id: str, signature: str) -> bool:
    if not settings.RAZORPAY_KEY_SECRET:
        # An empty HMAC key would make signatures forgeable.
        return False
    expected = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode(),
        f"{order_id}|{payment_id}".encode(),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


class PaymentPendingError(ValidationError):
    """Razorpay hasn't confirmed the money yet (or couldn't be reached). The
    webhook or a reconciliation will finish it; the app shows "confirming"."""

    status_code = 409
    code = "payment_pending"


async def _fetch_razorpay_payment(payment_id: str) -> dict | None:
    """The payment as Razorpay records it, or None if Razorpay can't be reached."""
    try:
        async with httpx.AsyncClient(
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET), timeout=15.0
        ) as client:
            resp = await client.get(f"{_RAZORPAY_BASE_URL}/payments/{payment_id}")
    except httpx.HTTPError:
        logger.exception("Razorpay payment lookup failed for payment=%s", payment_id)
        return None
    if resp.status_code >= 400:
        logger.error("Razorpay payment lookup failed: %s %s", resp.status_code, resp.text)
        return None
    return resp.json()


def _matches_order(entity: dict, payment: Payment) -> bool:
    """The money Razorpay received is for this order, in full, in our currency."""
    return (
        entity.get("order_id") == payment.razorpay_order_id
        and int(entity.get("amount") or 0) == int(payment.amount)
        and (entity.get("currency") or "").upper() == (payment.currency or "INR").upper()
    )


async def verify_payment(
    db: AsyncSession,
    *,
    order_id: str,
    payment_id: str,
    signature: str,
    user: User | None = None,
) -> Payment:
    """Client callback after checkout. The signature proves Razorpay issued
    this payment for this order; we then ask Razorpay directly that it was
    captured, for the full amount, before marking anything paid."""
    if not order_id or not payment_id or not signature:
        raise UnauthorizedError("Invalid payment signature")
    if not verify_payment_signature(order_id=order_id, payment_id=payment_id, signature=signature):
        raise UnauthorizedError("Invalid payment signature")

    payment_repo = PaymentRepository(db)
    payment = await payment_repo.get_by_order_id(order_id, for_update=True)
    if payment is None:
        raise NotFoundError("Payment order not found")
    # A signed-in caller may only confirm their own order.
    if user is not None and payment.user_id is not None and payment.user_id != user.id:
        raise NotFoundError("Payment order not found")
    if (
        payment.razorpay_payment_id
        and payment.razorpay_payment_id != payment_id
        and payment.status == "paid"
    ):
        # Already paid by a different attempt on the same order: nothing to do.
        return payment

    already_paid = payment.status == "paid"
    if not already_paid:
        entity = await _fetch_razorpay_payment(payment_id)
        if entity is None:
            raise PaymentPendingError(
                "We couldn't confirm your payment with Razorpay yet. It will update shortly."
            )
        if not _matches_order(entity, payment):
            logger.error(
                "Razorpay payment %s does not match order %s (amount/currency/order)",
                payment_id,
                order_id,
            )
            raise ValidationError("This payment doesn't match the order. Contact QXL support.")
        if entity.get("status") == "authorized":
            entity = (
                await _capture_payment(entity, amount=payment.amount, currency=payment.currency)
                or entity
            )
        if entity.get("status") != "captured":
            raise PaymentPendingError("Your payment hasn't completed yet. It will update shortly.")

    payment.razorpay_payment_id = payment_id
    payment.razorpay_signature = signature
    if not already_paid:
        payment.status = "paid"
        payment.paid_at = datetime.now(UTC)

    await _mark_bookings_payment_status(db, payment, payment_status="paid", notify=not already_paid)
    await _confirm_collect_visits(db, payment)

    await db.commit()
    await db.refresh(payment)
    return payment


def verify_webhook_signature(*, raw_body: bytes, signature: str) -> bool:
    """Per Razorpay docs: HMAC-SHA256 of the raw (unparsed) request body."""
    if not settings.RAZORPAY_WEBHOOK_SECRET:
        logger.warning(
            "Razorpay webhook received but RAZORPAY_WEBHOOK_SECRET is not configured — "
            "rejecting. See RAZORPAY_WEBHOOK_SETUP.md."
        )
        return False
    expected = hmac.new(
        settings.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"), raw_body, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


async def handle_webhook_event(db: AsyncSession, event: dict) -> None:
    event_type = event.get("event", "")
    payload = event.get("payload", {})
    payment_entity = payload.get("payment", {}).get("entity", {})
    order_id = payment_entity.get("order_id")
    if not order_id:
        return

    payment_repo = PaymentRepository(db)
    payment = await payment_repo.get_by_order_id(order_id, for_update=True)
    if payment is None:
        logger.warning("Webhook for unknown order_id=%s", order_id)
        return

    if event_type in {"payment.captured", "order.paid"}:
        if not _matches_order(payment_entity, payment):
            logger.error(
                "Webhook %s for order=%s doesn't match the order amount/currency; not marking paid",
                event_type,
                order_id,
            )
            payment.failure_reason = (
                f"Razorpay reported {payment_entity.get('amount')} "
                f"{payment_entity.get('currency')} for this order; check before refunding."
            )[:250]
            await db.commit()
            return
        already_paid = payment.status == "paid"
        payment.razorpay_payment_id = payment_entity.get("id") or payment.razorpay_payment_id
        if not already_paid:
            payment.status = "paid"
            payment.paid_at = datetime.now(UTC)
        # Webhooks are retried by Razorpay and can also arrive after the
        # client-side /verify callback already confirmed the same payment —
        # only notify on the first time we record it as paid.
        await _mark_bookings_payment_status(
            db, payment, payment_status="paid", notify=not already_paid
        )
        await _confirm_collect_visits(db, payment)
    elif event_type == "payment.failed":
        # One order can see a failed attempt followed by a successful retry,
        # and webhooks may arrive out of order — never downgrade a paid order.
        if payment.status in {"paid", "refunded"}:
            logger.info("Ignoring payment.failed for already-%s order=%s", payment.status, order_id)
        else:
            already_failed = payment.status == "failed"
            payment.status = "failed"
            payment.failure_reason = payment_entity.get("error_description")
            await _mark_bookings_payment_status(
                db, payment, payment_status="failed", notify=not already_failed
            )
    elif event_type in {"refund.processed", "refund.created"}:
        refunded = int(payment_entity.get("amount_refunded") or 0)
        if refunded < int(payment.amount):
            # Partial refund: the bookings stay paid; staff see it in Razorpay.
            logger.info("Partial refund %s/%s on order=%s", refunded, payment.amount, order_id)
            await db.commit()
            return
        already_refunded = payment.status == "refunded"
        payment.status = "refunded"
        await _mark_bookings_payment_status(
            db, payment, payment_status="refunded", notify=not already_refunded
        )

    await db.commit()
    logger.info("Razorpay webhook processed: event=%s order_id=%s", event_type, order_id)


async def _capture_payment(attempt: dict, *, amount: int, currency: str) -> dict | None:
    try:
        async with httpx.AsyncClient(
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET), timeout=15.0
        ) as client:
            resp = await client.post(
                f"{_RAZORPAY_BASE_URL}/payments/{attempt['id']}/capture",
                json={"amount": amount, "currency": currency},
            )
    except httpx.HTTPError:
        logger.exception("Razorpay capture unreachable for payment=%s", attempt.get("id"))
        return None
    if resp.status_code >= 400:
        logger.error(
            "Razorpay capture failed for payment=%s: %s %s",
            attempt.get("id"),
            resp.status_code,
            resp.text,
        )
        return None
    return resp.json()


async def _order_attempts(order_id: str) -> list[dict] | None:
    """Every payment attempt Razorpay has on this order, newest first, or
    None if Razorpay can't be reached."""
    try:
        async with httpx.AsyncClient(
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET), timeout=15.0
        ) as client:
            resp = await client.get(f"{_RAZORPAY_BASE_URL}/orders/{order_id}/payments")
    except httpx.HTTPError:
        logger.exception("Razorpay order lookup failed for order=%s", order_id)
        return None
    if resp.status_code >= 400:
        logger.error("Razorpay order lookup failed: %s %s", resp.status_code, resp.text)
        return None
    return resp.json().get("items", [])


async def refresh_order(
    db: AsyncSession, payment: Payment, *, record_failures: bool, strict: bool = False
) -> Payment:
    """Bring one order up to date from Razorpay's own records.

    - A captured attempt for the full amount marks it paid (and confirms a
      home visit); an authorized one is captured first.
    - ``record_failures`` (staff reconciliation only) also records a failed
      or never-attempted order. The patient-facing check leaves those alone,
      because the patient may still retry on the same order.
    - ``strict`` raises when Razorpay can't be reached; otherwise the order
      is returned unchanged and the webhook will settle it.
    """
    await db.refresh(payment, with_for_update=True)
    if payment.status in {"paid", "refunded"}:
        return payment
    attempts = await _order_attempts(payment.razorpay_order_id)
    if attempts is None:
        if strict:
            raise ValidationError("Unable to reach Razorpay to reconcile this payment")
        return payment

    captured = next((a for a in attempts if a.get("status") == "captured"), None)
    authorized = next((a for a in attempts if a.get("status") == "authorized"), None)
    if captured is None and authorized is not None and _matches_order(authorized, payment):
        # Authorized but not captured (auto-capture off): capture rather
        # than let Razorpay auto-refund it.
        captured = await _capture_payment(
            authorized, amount=payment.amount, currency=payment.currency
        )

    if captured is not None and not _matches_order(captured, payment):
        logger.error(
            "Captured payment on order=%s doesn't match amount/currency", payment.razorpay_order_id
        )
    elif captured is not None and captured.get("status") == "captured":
        payment.razorpay_payment_id = captured.get("id") or payment.razorpay_payment_id
        payment.status = "paid"
        payment.paid_at = datetime.now(UTC)
        await _mark_bookings_payment_status(db, payment, payment_status="paid")
        await _confirm_collect_visits(db, payment)
    elif record_failures:
        latest = attempts[0] if attempts else None
        if latest is None:
            payment.status = "failed"
            payment.failure_reason = "No payment attempts found at Razorpay during reconciliation"
            await _mark_bookings_payment_status(db, payment, payment_status="failed")
        elif latest.get("status") == "failed":
            payment.status = "failed"
            payment.failure_reason = latest.get("error_description") or "Payment failed at Razorpay"
            await _mark_bookings_payment_status(db, payment, payment_status="failed")

    await db.commit()
    await db.refresh(payment)
    return payment


async def reconcile_payment(db: AsyncSession, *, payment_id: uuid.UUID) -> Payment:
    """Staff recovery for a payment stuck in ``created`` (e.g. the webhook
    never arrived): re-checks Razorpay and records success or failure."""
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise ValidationError("Payments are not configured")
    payment = await PaymentRepository(db).get_by_id(payment_id)
    if payment is None:
        raise NotFoundError("Payment not found")
    return await refresh_order(db, payment, record_failures=True, strict=True)


async def check_order_for(db: AsyncSession, *, order_id: str, user: User | None) -> Payment:
    """Patient-facing "did my payment go through?" — after a cancelled or
    interrupted checkout, an external wallet, or reopening the app. Only the
    account that owns the order (or anyone, for a guest booking) may ask."""
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise ValidationError("Payments are not configured")
    payment = await PaymentRepository(db).get_by_order_id(order_id)
    if payment is None or (
        payment.user_id is not None and (user is None or user.id != payment.user_id)
    ):
        raise NotFoundError("Payment order not found")
    return await refresh_order(db, payment, record_failures=False)
