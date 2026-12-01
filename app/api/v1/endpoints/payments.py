"""Razorpay payment endpoints: create order, verify client-side callback, webhook."""

from __future__ import annotations

import json
import uuid

from fastapi import APIRouter, Depends, Request
from sqlalchemy.exc import IntegrityError

from app.api.deps import CurrentUserOptional, DbSession, require_role
from app.core.config import settings
from app.core.exceptions import UnauthorizedError, ValidationError
from app.core.logging import get_logger
from app.core.rate_limit import limiter
from app.models.payment import RazorpayWebhookEvent
from app.models.user import User
from app.schemas.payment import (
    CreateOrderRequest,
    CreateOrderResponse,
    PaymentRead,
    VerifyPaymentRequest,
)
from app.services import payment_service

logger = get_logger(__name__)
router = APIRouter(prefix="/payments", tags=["payments"])


@router.post("/orders", response_model=CreateOrderResponse, status_code=201)
@limiter.limit("20/minute")
async def create_order(
    request: Request, body: CreateOrderRequest, db: DbSession, user: CurrentUserOptional
) -> CreateOrderResponse:
    payment, bookings = await payment_service.create_order(
        db,
        booking_ids=body.booking_ids,
        user=user,
        apply_home_collection_fee=body.apply_home_collection_fee,
    )
    return CreateOrderResponse(
        key_id=settings.RAZORPAY_KEY_ID,
        order_id=payment.razorpay_order_id,
        amount=payment.amount,
        currency=payment.currency,
        booking_ids=[b.id for b in bookings],
        collection_fee=payment.amount - sum(b.amount_paise or 0 for b in bookings),
    )


@router.post("/verify", response_model=PaymentRead)
@limiter.limit("30/minute")
async def verify_payment(
    request: Request, body: VerifyPaymentRequest, db: DbSession, user: CurrentUserOptional
) -> PaymentRead:
    """Checkout success callback. Send the order id the server issued (not
    the one echoed by Checkout). The signature is checked, then Razorpay is
    asked directly that the payment was captured for the full amount."""
    payment = await payment_service.verify_payment(
        db,
        order_id=body.razorpay_order_id,
        payment_id=body.razorpay_payment_id,
        signature=body.razorpay_signature,
        user=user,
    )
    return PaymentRead.model_validate(payment)


@router.post("/orders/{order_id}/status", response_model=PaymentRead)
@limiter.limit("30/minute")
async def order_status(
    request: Request, order_id: str, db: DbSession, user: CurrentUserOptional
) -> PaymentRead:
    """Did this order get paid? For checkouts that ended without a success
    callback (cancelled, network error, external wallet, app closed). Asks
    Razorpay and records a captured payment; never records a failure."""
    payment = await payment_service.check_order_for(db, order_id=order_id, user=user)
    return PaymentRead.model_validate(payment)


@router.post("/webhook", status_code=200)
async def razorpay_webhook(request: Request, db: DbSession) -> dict:
    """Server-to-server webhook. Verifies the signature over the RAW body —
    do not parse/re-serialise the JSON before checking it. Each delivery's
    ``x-razorpay-event-id`` is recorded so retries are processed once."""
    raw_body = await request.body()
    signature = request.headers.get("x-razorpay-signature", "")

    if not payment_service.verify_webhook_signature(raw_body=raw_body, signature=signature):
        raise UnauthorizedError("Invalid webhook signature")

    try:
        event = json.loads(raw_body)
    except ValueError as exc:
        raise ValidationError("Malformed webhook payload") from exc

    event_id = request.headers.get("x-razorpay-event-id", "").strip()[:64]
    if event_id:
        if await db.get(RazorpayWebhookEvent, event_id) is not None:
            return {"status": "duplicate"}
        db.add(RazorpayWebhookEvent(event_id=event_id, event=str(event.get("event", ""))[:64]))
    try:
        await payment_service.handle_webhook_event(db, event)
        await db.commit()
    except IntegrityError:
        # The same event is being processed by a concurrent delivery.
        await db.rollback()
        return {"status": "duplicate"}
    return {"status": "ok"}


@router.post("/{payment_id}/reconcile", response_model=PaymentRead)
async def reconcile_payment(
    payment_id: uuid.UUID, db: DbSession, user: User = Depends(require_role("admin"))
) -> PaymentRead:
    """Admin-triggered reconciliation: re-verify a payment's true status
    directly against the Razorpay API instead of relying solely on webhooks."""
    payment = await payment_service.reconcile_payment(db, payment_id=payment_id)
    return PaymentRead.model_validate(payment)
