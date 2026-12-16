"""Session lifetimes, the admin fee rule and completing home collections,
against a real database.

Enabled with QXL_COLLECT_DB_TESTS=1 (writes data — use a throwaway DB).
"""

from __future__ import annotations

import os
import secrets
from datetime import datetime, timedelta, timezone

import pytest
from httpx import ASGITransport, AsyncClient

pytestmark = pytest.mark.skipif(
    os.getenv("QXL_COLLECT_DB_TESTS") != "1", reason="needs a real database"
)


def _phone() -> str:
    return "+9196" + "".join(secrets.choice("0123456789") for _ in range(8))


def _anon() -> AsyncClient:
    from app.main import app

    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")


async def _make_user(role: str):
    from app.db.session import AsyncSessionLocal
    from app.models.user import User

    async with AsyncSessionLocal() as db:
        u = User(phone=_phone(), name=role.title(), role=role)
        db.add(u)
        await db.commit()
        await db.refresh(u)
        return u


async def _client(user, user_agent: str) -> tuple[AsyncClient, str]:  # noqa: ANN001
    from app.core.config import settings
    from app.db.session import AsyncSessionLocal
    from app.services import session_service

    async with AsyncSessionLocal() as db:
        token = await session_service.create_session(
            db, user, user_agent=user_agent, ip_address="127.0.0.1"
        )
    c = _anon()
    c.cookies.set(settings.SESSION_COOKIE_NAME, token)
    return c, token


async def _age_session(token: str, *, idle: timedelta) -> datetime:
    """Pretend the session was last used `idle` ago; returns its expiry."""
    from app.db.session import AsyncSessionLocal
    from app.repositories.session_repository import SessionRepository
    from app.services.session_service import _hash_token

    async with AsyncSessionLocal() as db:
        s = await SessionRepository(db).get_by_token_hash(_hash_token(token))
        s.last_seen_at = datetime.now(timezone.utc) - idle
        await db.commit()
        return s.expires_at


async def _signed_in(c: AsyncClient) -> bool:
    r = await c.get("/api/v1/auth/me")
    assert r.status_code == 200
    return r.json() is not None


async def test_patient_app_sessions_outlast_a_day_off():
    patient = await _make_user("patient")
    c, token = await _client(patient, "QXLMobile")
    expires = await _age_session(token, idle=timedelta(days=3))
    # 90-day ceiling instead of 14, and three idle days don't sign them out.
    assert expires - datetime.now(timezone.utc) > timedelta(days=80)
    assert await _signed_in(c)
    # A month unused still does.
    await _age_session(token, idle=timedelta(days=31))
    assert not await _signed_in(c)


async def test_website_and_staff_sessions_keep_the_24_hour_limit():
    patient = await _make_user("patient")
    web, web_token = await _client(patient, "Mozilla/5.0")
    expires = await _age_session(web_token, idle=timedelta(hours=25))
    assert expires - datetime.now(timezone.utc) < timedelta(days=15)
    assert not await _signed_in(web)

    # Staff can't get the longer patient-app session by sending its User-Agent.
    collector = await _make_user("collector")
    app, app_token = await _client(collector, "QXLMobile")
    expires = await _age_session(app_token, idle=timedelta(hours=25))
    assert expires - datetime.now(timezone.utc) < timedelta(days=15)
    assert not await _signed_in(app)


async def test_fee_rule_is_visible_to_dispatch_only():
    from app.core.config import settings

    admin, _ = await _client(await _make_user("admin"), "pytest")
    r = await admin.get("/api/v1/ops/fee-rule")
    assert r.status_code == 200, r.text
    assert r.json()["default_fee_paise"] == max(0, settings.HOME_COLLECTION_FEE) * 100
    patient, _ = await _client(await _make_user("patient"), "QXLMobile")
    assert (await patient.get("/api/v1/ops/fee-rule")).status_code == 403


async def test_completing_a_home_collection_needs_payment_but_not_for_lab_billed():
    from app.db.session import AsyncSessionLocal
    from app.models.booking import Booking

    admin, _ = await _client(await _make_user("admin"), "pytest")
    ids = {}
    async with AsyncSessionLocal() as db:
        for payment in ("pending", "lab_billed", "paid"):
            b = Booking(
                patient_name=f"Status {payment}",
                patient_phone=_phone(),
                collection_type="home",
                status="pending",
                amount_paise=50000,
                payment_status=payment,
            )
            db.add(b)
            await db.flush()
            ids[payment] = str(b.id)
        await db.commit()

    r = await admin.patch(f"/api/v1/bookings/{ids['pending']}/status", json={"status": "completed"})
    assert r.status_code == 422
    assert "Collect payment first" in r.json()["error"]["message"]
    for payment in ("lab_billed", "paid"):
        url = f"/api/v1/bookings/{ids[payment]}/status"
        r = await admin.patch(url, json={"status": "completed"})
        assert r.status_code == 200, r.text
        assert r.json()["status"] == "completed"


async def test_payment_alert_fires_for_the_payment_not_for_later_edits():
    from app.db.session import AsyncSessionLocal
    from app.models.booking import Booking
    from app.models.payment import Payment

    admin, _ = await _client(await _make_user("admin"), "pytest")
    long_ago = datetime.now(timezone.utc) - timedelta(hours=2)
    async with AsyncSessionLocal() as db:
        old = Booking(
            patient_name="Paid Earlier",
            patient_phone=_phone(),
            collection_type="home",
            status="pending",
            amount_paise=39500,
            payment_status="paid",
        )
        new = Booking(
            patient_name="Paid Just Now",
            patient_phone=_phone(),
            collection_type="home",
            status="pending",
            amount_paise=100,
            payment_status="paid",
        )
        db.add_all([old, new])
        await db.flush()
        db.add_all(
            [
                Payment(
                    booking_id=old.id,
                    razorpay_order_id=f"order_{secrets.token_hex(6)}",
                    amount=39500,
                    status="paid",
                    paid_at=long_ago,
                ),
                Payment(
                    booking_id=new.id,
                    razorpay_order_id=f"order_{secrets.token_hex(6)}",
                    amount=100,
                    status="paid",
                    paid_at=datetime.now(timezone.utc),
                ),
            ]
        )
        await db.commit()
        old_id, new_id = str(old.id), str(new.id)

    since = (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat()
    # Completing the booking paid two hours ago is not a new payment.
    r = await admin.patch(f"/api/v1/bookings/{old_id}/status", json={"status": "completed"})
    assert r.status_code == 200, r.text
    r = await admin.get("/api/v1/bookings/notifications-feed", params={"since": since, "limit": 50})
    assert r.status_code == 200, r.text
    paid = {i["id"] for i in r.json()["items"] if i["kind"] == "payment"}
    assert new_id in paid
    assert old_id not in paid
