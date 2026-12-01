"""Razorpay end-to-end rules through the HTTP API against a real database,
with Razorpay's own API replaced by in-memory fakes:

- an interrupted checkout can be checked by its owner (and only its owner),
  and that check never records a failure;
- a new order is refused when an earlier order for the same booking was
  actually paid (no double charge);
- the success callback is bound to the signed-in owner;
- webhooks are processed once per ``x-razorpay-event-id``.

    QXL_COLLECT_DB_TESTS=1 DATABASE_URL=postgresql+asyncpg://... uv run pytest tests/collect
"""

# ruff: noqa: F811  (pytest fixture imported from test_collect_flow)
from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets

import pytest
from httpx import ASGITransport, AsyncClient

from tests.collect.test_collect_flow import _book, world  # noqa: F401, E402

pytestmark = pytest.mark.skipif(
    os.getenv("QXL_COLLECT_DB_TESTS") != "1", reason="needs a real database"
)

API = "/api/v1"
KEY_SECRET = "test_key_secret"
HOOK_SECRET = "test_hook_secret"


def _phone() -> str:
    return "+9197" + "".join(secrets.choice("0123456789") for _ in range(8))


def _sig(secret: str, msg: bytes) -> str:
    return hmac.new(secret.encode(), msg, hashlib.sha256).hexdigest()


async def _client(user=None) -> AsyncClient:  # noqa: ANN001
    from app.core.config import settings
    from app.db.session import AsyncSessionLocal
    from app.main import app
    from app.services import session_service

    c = AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
    if user is not None:
        async with AsyncSessionLocal() as db:
            token = await session_service.create_session(
                db, user, user_agent="pytest", ip_address="127.0.0.1"
            )
        c.cookies.set(settings.SESSION_COOKIE_NAME, token)
    return c


async def _user():
    from app.db.session import AsyncSessionLocal
    from app.models.user import User

    async with AsyncSessionLocal() as db:
        u = User(phone=_phone(), name="Payer", role="patient")
        db.add(u)
        await db.commit()
        await db.refresh(u)
        return u


async def _booking(user, amount: int = 80000):  # noqa: ANN001
    from app.db.session import AsyncSessionLocal
    from app.models.booking import Booking

    async with AsyncSessionLocal() as db:
        b = Booking(
            user_id=user.id,
            patient_name="Payer",
            patient_phone=user.phone,
            collection_type="centre",
            status="confirmed",
            payment_status="unpaid",
            amount_paise=amount,
        )
        db.add(b)
        await db.commit()
        return b.id


async def _status(booking_id):  # noqa: ANN001
    from app.db.session import AsyncSessionLocal
    from app.models.booking import Booking

    async with AsyncSessionLocal() as db:
        return (await db.get(Booking, booking_id)).payment_status


@pytest.fixture
def razorpay(monkeypatch):
    """In-memory Razorpay: orders we create and the attempts on them."""
    from app.core.config import settings
    from app.services import payment_service

    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "rzp_test_fake")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", KEY_SECRET)
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", HOOK_SECRET)
    state: dict = {"orders": [], "attempts": {}, "payments": {}, "notified": []}

    async def create(body: dict) -> dict:
        order_id = f"order_{secrets.token_hex(6)}"
        state["orders"].append((order_id, body))
        state["attempts"][order_id] = []
        return {"id": order_id, "currency": body["currency"], "amount": body["amount"]}

    async def attempts(order_id: str):
        return state["attempts"].get(order_id, [])

    async def fetch(payment_id: str):
        return state["payments"].get(payment_id)

    async def notify(db, booking, *, notification_type="payment"):  # noqa: ANN001
        state["notified"].append((booking.id, notification_type))

    monkeypatch.setattr(payment_service, "_create_razorpay_order", create)
    monkeypatch.setattr(payment_service, "_order_attempts", attempts)
    monkeypatch.setattr(payment_service, "_fetch_razorpay_payment", fetch)
    monkeypatch.setattr(payment_service, "_queue_payment_notification", notify)
    return state


def _attempt(order_id: str, amount: int, status: str) -> dict:
    pid = f"pay_{secrets.token_hex(6)}"
    return {"id": pid, "order_id": order_id, "amount": amount, "currency": "INR", "status": status}


async def test_owner_can_check_an_interrupted_checkout(razorpay):
    owner, other = await _user(), await _user()
    booking = await _booking(owner)
    me, them, anon = await _client(owner), await _client(other), await _client()
    r = await me.post(f"{API}/payments/orders", json={"booking_ids": [str(booking)]})
    assert r.status_code == 201, r.text
    order = r.json()["order_id"]
    assert r.json()["amount"] == 80000 and r.json()["key_id"] == "rzp_test_fake"
    # The amount Razorpay is asked for comes from the booking, not the app.
    assert razorpay["orders"][-1][1]["amount"] == 80000

    # Nobody else can ask about this order.
    assert (await them.post(f"{API}/payments/orders/{order}/status")).status_code == 404
    assert (await anon.post(f"{API}/payments/orders/{order}/status")).status_code == 404

    # Cancelled before paying, or a failed attempt: nothing is recorded, so
    # the patient can still retry the same order.
    r = await me.post(f"{API}/payments/orders/{order}/status")
    assert r.status_code == 200 and r.json()["status"] == "created"
    razorpay["attempts"][order].append(_attempt(order, 80000, "failed"))
    r = await me.post(f"{API}/payments/orders/{order}/status")
    assert r.json()["status"] == "created"
    assert await _status(booking) == "pending"

    # A captured attempt for less than the order is never accepted.
    razorpay["attempts"][order].insert(0, _attempt(order, 100, "captured"))
    r = await me.post(f"{API}/payments/orders/{order}/status")
    assert r.json()["status"] == "created"

    # The real one, for the full amount, settles it.
    razorpay["attempts"][order].insert(0, _attempt(order, 80000, "captured"))
    r = await me.post(f"{API}/payments/orders/{order}/status")
    assert r.json()["status"] == "paid"
    assert await _status(booking) == "paid"
    assert razorpay["notified"].count((booking, "payment")) == 1
    for c in (me, them, anon):
        await c.aclose()


async def test_no_second_order_after_an_unnoticed_payment(razorpay):
    owner = await _user()
    booking = await _booking(owner, amount=45000)
    me = await _client(owner)
    first = (await me.post(f"{API}/payments/orders", json={"booking_ids": [str(booking)]})).json()

    # The first checkout was abandoned: a fresh order is fine.
    r = await me.post(f"{API}/payments/orders", json={"booking_ids": [str(booking)]})
    assert r.status_code == 201 and r.json()["order_id"] != first["order_id"]

    # But the first one was actually paid (UPI app, app killed before the
    # callback): the next attempt finds it and refuses to charge again.
    razorpay["attempts"][first["order_id"]].append(_attempt(first["order_id"], 45000, "captured"))
    r = await me.post(f"{API}/payments/orders", json={"booking_ids": [str(booking)]})
    assert r.status_code == 409, r.text
    assert r.json()["error"]["code"] == "already_paid"
    assert await _status(booking) == "paid"
    assert len(razorpay["orders"]) == 2
    await me.aclose()


async def test_success_callback_is_bound_to_the_owner(razorpay):
    owner, other = await _user(), await _user()
    booking = await _booking(owner, amount=30000)
    me, them = await _client(owner), await _client(other)
    order = (await me.post(f"{API}/payments/orders", json={"booking_ids": [str(booking)]})).json()[
        "order_id"
    ]
    paid = _attempt(order, 30000, "captured")
    razorpay["payments"][paid["id"]] = paid
    body = {
        "razorpay_order_id": order,
        "razorpay_payment_id": paid["id"],
        "razorpay_signature": _sig(KEY_SECRET, f"{order}|{paid['id']}".encode()),
    }
    assert (await them.post(f"{API}/payments/verify", json=body)).status_code == 404
    assert await _status(booking) == "pending"
    # Signed for a different order: rejected.
    forged = {**body, "razorpay_signature": _sig(KEY_SECRET, f"order_x|{paid['id']}".encode())}
    assert (await me.post(f"{API}/payments/verify", json=forged)).status_code == 401
    r = await me.post(f"{API}/payments/verify", json=body)
    assert r.status_code == 200 and r.json()["status"] == "paid"
    assert await _status(booking) == "paid"
    await me.aclose()
    await them.aclose()


async def test_webhooks_are_processed_once_per_event_id(razorpay):
    owner = await _user()
    booking = await _booking(owner, amount=60000)
    me, rzp = await _client(owner), await _client()
    order = (await me.post(f"{API}/payments/orders", json={"booking_ids": [str(booking)]})).json()[
        "order_id"
    ]

    def delivery(event: str, entity: dict, event_id: str | None):
        raw = json.dumps({"event": event, "payload": {"payment": {"entity": entity}}}).encode()
        headers = {"x-razorpay-signature": _sig(HOOK_SECRET, raw)}
        if event_id:
            headers["x-razorpay-event-id"] = event_id
        return rzp.post(f"{API}/payments/webhook", content=raw, headers=headers)

    captured = _attempt(order, 60000, "captured")
    event_id = f"evt_{secrets.token_hex(6)}"
    r = await delivery("payment.captured", captured, event_id)
    assert r.json() == {"status": "ok"}
    assert await _status(booking) == "paid"
    # Razorpay retries the same delivery: recognised and skipped.
    r = await delivery("payment.captured", captured, event_id)
    assert r.json() == {"status": "duplicate"}
    assert razorpay["notified"].count((booking, "payment")) == 1
    # A late failure for another attempt never undoes the payment.
    failed = {**_attempt(order, 60000, "failed"), "error_description": "Bank declined"}
    await delivery("payment.failed", failed, f"evt_{secrets.token_hex(6)}")
    assert await _status(booking) == "paid"
    # A webhook for an order we never created (e.g. another environment
    # sharing the account) is acknowledged and ignored.
    stray = _attempt("order_elsewhere", 100, "captured")
    assert (await delivery("payment.captured", stray, None)).status_code == 200
    await me.aclose()
    await rzp.aclose()


async def test_payment_after_cancelling_a_visit_is_flagged_for_refund(world, razorpay):
    import uuid

    w = world
    p, d, rzp = w["patient"], w["dispatcher"], await _client()
    visit = await _book(w, key=str(uuid.uuid4()), items=["cbc"], payment_mode="online")
    assert visit["status"] == "pending_payment"
    order = (await p.post(f"{API}/home-visits/{visit['id']}/pay")).json()
    assert order["order_id"] and order["amount"] == visit["total_paise"]

    # The patient cancels while the checkout is still open…
    r = await p.post(f"{API}/home-visits/{visit['id']}/cancel", json={"reason": "Changed plans"})
    assert r.status_code == 200 and r.json()["status"] == "cancelled"
    # …and the payment still lands.
    entity = _attempt(order["order_id"], order["amount"], "captured")
    raw = json.dumps({"event": "payment.captured", "payload": {"payment": {"entity": entity}}})
    headers = {
        "x-razorpay-signature": _sig(HOOK_SECRET, raw.encode()),
        "x-razorpay-event-id": f"evt_{secrets.token_hex(6)}",
    }
    assert (
        await rzp.post(f"{API}/payments/webhook", content=raw, headers=headers)
    ).status_code == 200

    # The visit is not re-opened, and dispatch is told to refund it.
    assert (await p.get(f"{API}/home-visits/{visit['id']}")).json()["status"] == "cancelled"
    alerts = (await d.get(f"{API}/ops/alerts")).json()
    due = [a for a in alerts if a["type"] == "refund_due" and a["reference"] == visit["reference"]]
    assert due and due[0]["severity"] == "high"

    # Once Razorpay reports the full refund, the alert clears.
    refunded = {**entity, "amount_refunded": order["amount"]}
    raw = json.dumps({"event": "refund.processed", "payload": {"payment": {"entity": refunded}}})
    headers = {
        "x-razorpay-signature": _sig(HOOK_SECRET, raw.encode()),
        "x-razorpay-event-id": f"evt_{secrets.token_hex(6)}",
    }
    await rzp.post(f"{API}/payments/webhook", content=raw, headers=headers)
    alerts = (await d.get(f"{API}/ops/alerts")).json()
    assert not [
        a for a in alerts if a["type"] == "refund_due" and a["reference"] == visit["reference"]
    ]
    await rzp.aclose()
