"""Website home-collection bookings reach Dispatch as visits.

Enabled with QXL_COLLECT_DB_TESTS=1 (writes data — use a throwaway DB).
"""

from __future__ import annotations

import os
import secrets
import uuid
from datetime import date, timedelta

import pytest
from httpx import ASGITransport, AsyncClient

from app.models.collect import HomeVisit
from app.services.collect.visits import address_line
from app.services.collect.website import split_address

db_only = pytest.mark.skipif(
    os.getenv("QXL_COLLECT_DB_TESTS") != "1", reason="needs a real database"
)


def test_split_address_reads_the_website_line():
    house, locality, pin = split_address("No. 14, 2nd Cross, Sanjaynagar, Bengaluru - 560094")
    assert pin == "560094"
    assert locality == "Sanjaynagar"
    assert house == "No. 14, 2nd Cross"
    assert split_address("Kengeri, Bengaluru") == ("Kengeri", "Kengeri", None)


def test_address_line_reads_naturally():
    v = HomeVisit(
        house="12",
        landmark="Near RMV bus stop",
        locality="Sanjaynagar",
        city="Bengaluru",
        pincode="560094",
    )
    assert address_line(v) == "12, Near RMV bus stop, Sanjaynagar, Bengaluru, 560094"
    v.landmark, v.house = "temple", "Sanjaynagar"
    assert address_line(v) == "Sanjaynagar, near temple, Bengaluru, 560094"


def _phone() -> str:
    return "+9197" + "".join(secrets.choice("0123456789") for _ in range(8))


def _anon() -> AsyncClient:
    from app.main import app

    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")


async def _user(role: str):
    from app.db.session import AsyncSessionLocal
    from app.models.user import User

    async with AsyncSessionLocal() as db:
        u = User(phone=_phone(), name=role.title(), role=role)
        db.add(u)
        await db.commit()
        await db.refresh(u)
        return u


async def _client(user) -> AsyncClient:  # noqa: ANN001
    from app.core.config import settings
    from app.db.session import AsyncSessionLocal
    from app.services import session_service

    async with AsyncSessionLocal() as db:
        token = await session_service.create_session(
            db, user, user_agent="pytest", ip_address="127.0.0.1"
        )
    c = _anon()
    c.cookies.set(settings.SESSION_COOKIE_NAME, token)
    return c


async def _tests(*prices: int) -> list[str]:
    """Catalogue tests with unique names (the API only books real tests)."""
    from app.db.session import AsyncSessionLocal
    from app.models.catalog import TestCatalog

    tag = secrets.token_hex(3)
    names = [f"Web test {tag} {i}" for i in range(len(prices))]
    async with AsyncSessionLocal() as db:
        db.add_all(
            TestCatalog(name=n, slug=f"web-{tag}-{i}", price=p, is_active=True,
                        home_collection_available=True)
            for i, (n, p) in enumerate(zip(names, prices, strict=True))
        )
        await db.commit()
    return names


def _day() -> date:
    # Slots take only a few bookings (MAX_BOOKINGS_PER_SLOT) and the test
    # database keeps them, so spread runs over about two years of days.
    return date.today() + timedelta(days=2 + secrets.randbelow(700))


def _body(phone: str, day: date, test: str, **extra) -> dict:
    return {
        "patient_name": "Website Patient",
        "patient_phone": phone,
        "patient_age": 41,
        "patient_gender": "female",
        "test_name": test,
        "collection_type": "home",
        "collection_address": "No. 14, 2nd Cross, Sanjaynagar, Bengaluru - 560094",
        "preferred_date": day.isoformat(),
        "preferred_time": "8:00 – 10:00 AM",  # the website's own label
        **extra,
    }


async def _visit(visit_id: str):
    from app.db.session import AsyncSessionLocal
    from app.services.collect.visits import load_visit

    async with AsyncSessionLocal() as db:
        return await load_visit(db, uuid.UUID(visit_id))


@db_only
async def test_cash_checkout_is_one_visit_ready_to_assign():
    phone, day = _phone(), _day()
    cbc, lipid = await _tests(400, 600)
    async with _anon() as c:
        cash = {"payment_mode": "pay_on_visit"}
        a = await c.post("/api/v1/bookings", json=_body(phone, day, cbc, **cash))
        b = await c.post("/api/v1/bookings", json=_body(phone, day, lipid, **cash))
    assert a.status_code == 201, a.text
    assert b.status_code == 201, b.text
    assert a.json()["visit_id"] and a.json()["visit_id"] == b.json()["visit_id"]
    assert a.json()["payment_status"] == "pay_on_visit"

    visit = await _visit(a.json()["visit_id"])
    assert (visit.source, visit.status) == ("website", "confirmed")
    assert visit.payment_mode == "pay_on_visit"
    assert (visit.pincode, visit.locality) == ("560094", "Sanjaynagar")
    assert address_line(visit) == "No. 14, 2nd Cross, Sanjaynagar, Bengaluru, 560094"
    assert len(visit.bookings) == 2
    # ₹1,000 of tests: above the free-collection threshold, so no fee.
    assert (visit.items_total_paise, visit.collection_fee_paise) == (100000, 0)
    assert [j.status for j in visit.jobs] == ["unassigned"]

    admin = await _user("admin")
    async with await _client(admin) as staff:
        r = await staff.get("/api/v1/ops/visits", params={"date": day.isoformat(), "q": phone})
    assert r.status_code == 200, r.text
    assert [row["reference"] for row in r.json()["items"]] == [visit.reference]


@db_only
async def test_online_checkout_waits_for_payment_then_reaches_dispatch():
    from app.db.session import AsyncSessionLocal
    from app.models.booking import Booking
    from app.services.collect.visits import on_bookings_paid

    phone, day = _phone(), _day()
    (hba1c,) = await _tests(300)
    async with _anon() as c:
        r = await c.post("/api/v1/bookings", json=_body(phone, day, hba1c, payment_mode="online"))
    assert r.status_code == 201, r.text
    visit = await _visit(r.json()["visit_id"])
    assert visit.status == "pending_payment" and visit.jobs == []
    assert visit.collection_fee_paise == 15000  # under ₹499: the site fee

    booking_id = uuid.UUID(r.json()["id"])
    async with AsyncSessionLocal() as db:
        (await db.get(Booking, booking_id)).payment_status = "paid"
        await on_bookings_paid(db, [booking_id])
        await db.commit()
    visit = await _visit(r.json()["visit_id"])
    assert visit.status == "confirmed"
    assert [j.status for j in visit.jobs] == ["unassigned"]


@db_only
async def test_signed_in_website_booking_shows_in_the_app():
    patient = await _user("patient")
    day = _day()
    (vit_d,) = await _tests(900)
    async with await _client(patient) as c:
        r = await c.post(
            "/api/v1/bookings",
            json=_body(patient.phone, day, vit_d, payment_mode="pay_on_visit"),
        )
        assert r.status_code == 201, r.text
        listed = await c.get("/api/v1/home-visits")
    assert listed.status_code == 200
    assert r.json()["visit_id"] in [v["id"] for v in listed.json()["items"]]


@db_only
async def test_centre_bookings_stay_out_of_dispatch():
    (cbc,) = await _tests(400)
    async with _anon() as c:
        r = await c.post(
            "/api/v1/bookings",
            json=_body(_phone(), _day(), cbc, collection_type="center", collection_address=None),
        )
    assert r.status_code == 201, r.text
    assert r.json()["visit_id"] is None
