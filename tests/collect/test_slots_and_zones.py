"""Service zones (geofences), admin slot limits, payment holds and centre
capacity, through the HTTP API against a real PostgreSQL database.

    QXL_COLLECT_DB_TESTS=1 DATABASE_URL=postgresql+asyncpg://... \\
    BOOKING_SLOTS="8:00 AM - 10:00 AM,4:00 PM - 6:00 PM" uv run pytest tests/collect
"""
from __future__ import annotations

import os
import secrets
import uuid
from datetime import timedelta

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import update

pytestmark = pytest.mark.skipif(os.getenv("QXL_COLLECT_DB_TESTS") != "1", reason="needs a real database")

SLOT = "8:00 AM - 10:00 AM"
API = "/api/v1"
# A square fence around (12.95, 77.60).
FENCE = [[12.90, 77.55], [12.90, 77.65], [13.00, 77.65], [13.00, 77.55]]
INSIDE = (12.95, 77.60)
OUTSIDE = (13.20, 77.60)


def _phone() -> str:
    return "+9198" + "".join(secrets.choice("0123456789") for _ in range(8))


async def _client(db, user):  # noqa: ANN001
    from app.core.config import settings
    from app.main import app
    from app.services import session_service

    token = await session_service.create_session(db, user, user_agent="pytest", ip_address="127.0.0.1")
    return AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test", cookies={settings.SESSION_COOKIE_NAME: token}
    )


@pytest.fixture
async def world():
    from app.db.session import AsyncSessionLocal
    from app.models.catalog import Center, TestCatalog
    from app.models.collect import CollectorProfile, ServiceArea
    from app.models.user import User
    from app.services.collect.common import today_ist

    tag = secrets.token_hex(3)
    zone = f"z{tag}"
    pins = [f"5{secrets.randbelow(10**5):05d}" for _ in range(2)]
    async with AsyncSessionLocal() as db:
        users = {}
        for role, name in [("patient", "Asha"), ("patient", "Bala"), ("patient", "Chitra"),
                           ("collector", "Ravi"), ("dispatcher", "Dee")]:
            u = User(phone=_phone(), name=name, role=role)
            db.add(u)
            await db.flush()
            users[name] = u
        db.add(CollectorProfile(user_id=users["Ravi"].id, employee_code=f"C{tag}", display_name="Ravi",
                                zone=zone, shift_start="06:00", shift_end="20:00",
                                working_days=[0, 1, 2, 3, 4, 5, 6], is_active=True))
        db.add(ServiceArea(pincode=pins[0], locality="Inside", zone=zone, is_active=True))
        test = TestCatalog(name=f"CBC {tag}", slug=f"cbc-{tag}", price=400, is_active=True,
                           home_collection_available=True)
        test2 = TestCatalog(name=f"Sugar {tag}", slug=f"sugar-{tag}", price=150, is_active=True,
                            home_collection_available=True)
        centre_a = Center(name=f"A {tag}", slug=f"a-{tag}", address="A", city="Bengaluru", is_active=True)
        centre_b = Center(name=f"B {tag}", slug=f"b-{tag}", address="B", city="Bengaluru", is_active=True)
        db.add_all([test, test2, centre_a, centre_b])
        await db.commit()
        clients = {name: await _client(db, u) for name, u in users.items()}
        await db.commit()
    yield {
        **clients,
        "users": users,
        "zone": zone,
        "pins": pins,
        "test": str(test.id),
        "test2": str(test2.id),
        "centre_a": str(centre_a.id),
        "centre_b": str(centre_b.id),
        "day": today_ist() + timedelta(days=1),
    }
    for c in clients.values():
        await c.aclose()


async def _profile(client) -> str:  # noqa: ANN001
    profiles = (await client.get(f"{API}/me/profiles")).json()
    if profiles:
        return profiles[0]["id"]
    r = await client.post(f"{API}/me/profiles", json={"full_name": "Pat Ient", "date_of_birth": "1990-05-04",
                                                     "relation": "self"})
    assert r.status_code == 201, r.text
    return r.json()["id"]


async def _visit(w, who: str, *, pin: str | None = None, coords=None, payment_mode="pay_on_visit"):  # noqa: ANN001
    c = w[who]
    address = {"house": "1", "locality": "Somewhere", "pincode": pin or w["pins"][0]}
    if coords:
        address |= {"lat": coords[0], "lng": coords[1]}
    body = {"profile_id": await _profile(c), "items": [{"kind": "test", "id": w["test"]}], "address": address,
            "slot_date": w["day"].isoformat(), "slot_label": SLOT, "payment_mode": payment_mode,
            "consent_accepted": True}
    return await c.post(f"{API}/home-visits", json=body, headers={"Idempotency-Key": str(uuid.uuid4())})


async def _zone_id(w) -> str:  # noqa: ANN001
    zones = (await w["Dee"].get(f"{API}/ops/zones")).json()
    return next(z["id"] for z in zones if z["code"] == w["zone"])


async def test_geofence_decides_serviceability(world):
    w, ops = world, world["Dee"]
    try:
        await _fence_checks(w, ops)
    finally:
        # Leave no active fence behind for other tests.
        await ops.patch(f"{API}/ops/zones/{await _zone_id(w)}", json={"is_active": False})


async def _fence_checks(w, ops):  # noqa: ANN001
    check = f"{API}/service-areas/check"
    pin, other_pin = w["pins"]

    # Before a fence: the PIN alone decides, wherever the map pin is.
    assert (await ops.get(check, params={"pincode": pin, "lat": OUTSIDE[0], "lng": OUTSIDE[1]})).json()["serviceable"]

    r = await ops.patch(f"{API}/ops/zones/{await _zone_id(w)}", json={"polygon": FENCE, "name": "Central"})
    assert r.status_code == 200, r.text
    assert r.json()["has_geofence"] and r.json()["pincodes"] == [pin]

    inside = (await ops.get(check, params={"pincode": pin, "lat": INSIDE[0], "lng": INSIDE[1]})).json()
    assert inside["serviceable"] and inside["matched_by"] == "geofence" and inside["zone"] == w["zone"]
    # Outside the fence the PIN no longer helps.
    assert not (await ops.get(check, params={"pincode": pin, "lat": OUTSIDE[0], "lng": OUTSIDE[1]})).json()["serviceable"]
    # No map pin: fall back to the PIN list.
    assert (await ops.get(check, params={"pincode": pin})).json()["matched_by"] == "pincode"
    # An unlisted PIN inside the fence is served by the fence.
    assert (await ops.get(check, params={"pincode": other_pin, "lat": INSIDE[0], "lng": INSIDE[1]})).json()["serviceable"]
    assert not (await ops.get(check, params={"pincode": other_pin})).json()["serviceable"]

    # Booking follows the same rule.
    assert (await _visit(w, "Asha", coords=OUTSIDE)).status_code == 422
    r = await _visit(w, "Asha", pin=other_pin, coords=INSIDE)
    assert r.status_code == 201, r.text

    # Switching the zone off stops it.
    assert (await ops.patch(f"{API}/ops/zones/{await _zone_id(w)}", json={"is_active": False})).status_code == 200
    assert not (await ops.get(check, params={"pincode": pin})).json()["serviceable"]

    # Fences are validated.
    bad = await ops.patch(f"{API}/ops/zones/{await _zone_id(w)}", json={"polygon": [[1, 1], [2, 2]]})
    assert bad.status_code == 422


async def test_admin_limit_closure_and_fallback(world):
    w, ops = world, world["Dee"]
    day = w["day"].isoformat()

    async def slot():  # noqa: ANN202
        r = await w["Asha"].get(f"{API}/home-collection/slots", params={"date": day, "pincode": w["pins"][0]})
        return next(s for s in r.json()["slots"] if s["label"] == SLOT)

    # One collector on shift → collector-based capacity (3 per collector by default).
    from app.core.config import settings

    assert (await slot())["capacity"] == settings.VISITS_PER_COLLECTOR_PER_SLOT

    # Patients can't set limits.
    rule = {"scope": "home", "zone": w["zone"], "slot_label": SLOT, "capacity": 1}
    assert (await w["Asha"].put(f"{API}/ops/slot-rules", json=rule)).status_code == 403

    r = await ops.put(f"{API}/ops/slot-rules", json=rule)
    assert r.status_code == 200, r.text
    rule_id = r.json()["id"]
    # Saving the same target again updates it instead of duplicating.
    assert (await ops.put(f"{API}/ops/slot-rules", json=rule)).json()["id"] == rule_id
    assert (await slot())["capacity"] == 1

    assert (await _visit(w, "Asha")).status_code == 201
    s = await slot()
    assert not s["available"] and s["unavailable_reason"] == "full"
    assert (await _visit(w, "Bala")).status_code == 409

    board = (await ops.get(f"{API}/ops/slot-board", params={"date": day, "scope": "home", "zone": w["zone"]})).json()
    row = next(s for s in board["slots"] if s["label"] == SLOT)
    assert row["booked"] == 1 and row["capacity"] == 1 and row["source"] == "rule"
    assert row["collectors_on_shift"] == 1

    # A date rule closes the whole day; it beats the every-day slot rule.
    r = await ops.put(f"{API}/ops/slot-rules",
                      json={"scope": "home", "zone": w["zone"], "rule_date": day, "capacity": 0, "note": "Holiday"})
    assert r.status_code == 200
    s = await slot()
    assert s["unavailable_reason"] == "closed"
    await ops.delete(f"{API}/ops/slot-rules/{r.json()['id']}")

    # Removing the limit falls back to the collectors on shift.
    assert (await ops.delete(f"{API}/ops/slot-rules/{rule_id}")).status_code == 204
    assert (await slot())["capacity"] == settings.VISITS_PER_COLLECTOR_PER_SLOT
    assert (await _visit(w, "Bala")).status_code == 201

    # Bad rules are refused.
    assert (await ops.put(f"{API}/ops/slot-rules", json={**rule, "slot_label": "3:00 AM - 4:00 AM"})).status_code == 422
    assert (await ops.put(f"{API}/ops/slot-rules", json={**rule, "zone": "no-such-zone"})).status_code == 422


async def test_unpaid_hold_releases_slot(world):
    from app.db.session import AsyncSessionLocal
    from app.models.collect import HomeVisit

    w, ops = world, world["Dee"]
    await ops.put(f"{API}/ops/slot-rules", json={"scope": "home", "zone": w["zone"], "slot_label": SLOT, "capacity": 1})

    r = await _visit(w, "Asha", payment_mode="online")
    assert r.status_code == 201 and r.json()["status"] == "pending_payment"
    unpaid = r.json()["id"]
    assert (await _visit(w, "Bala")).status_code == 409  # held for Asha's payment

    # The hold runs out: the slot is offered again, and Asha can't pay into a full slot.
    async with AsyncSessionLocal() as db:
        await db.execute(update(HomeVisit).where(HomeVisit.id == uuid.UUID(unpaid))
                         .values(created_at=HomeVisit.created_at - timedelta(hours=3)))
        await db.commit()
    assert (await _visit(w, "Bala")).status_code == 201
    pay = await w["Asha"].post(f"{API}/home-visits/{unpaid}/pay")
    assert pay.status_code == 409, pay.text
    assert "reschedule" in pay.text.lower()


async def test_centre_capacity_counts_people_per_centre(world):
    w, ops = world, world["Dee"]
    day = w["day"].isoformat()

    async def book(name: str, phone: str, centre: str, test: str):  # noqa: ANN202
        return await w["Asha"].post(f"{API}/bookings", json={
            "patient_name": name, "patient_phone": phone, "test_id": test, "collection_type": "center",
            "center_id": centre, "preferred_date": day, "preferred_time": SLOT})

    r = await ops.put(f"{API}/ops/slot-rules",
                      json={"scope": "centre", "center_id": w["centre_a"], "slot_label": SLOT, "capacity": 1})
    assert r.status_code == 200, r.text

    first = _phone()
    assert (await book("First Person", first, w["centre_a"], w["test"])).status_code == 201
    # A second test for the same person is the same appointment.
    assert (await book("First Person", first, w["centre_a"], w["test2"])).status_code == 201
    full = await book("Second Person", _phone(), w["centre_a"], w["test"])
    assert full.status_code == 422 and "fully booked" in full.text
    # Another centre has its own capacity.
    assert (await book("Second Person", _phone(), w["centre_b"], w["test"])).status_code == 201

    avail = (await w["Asha"].get(f"{API}/bookings/slot-availability",
                                 params={"date": day, "center_id": w["centre_a"]})).json()
    s = next(s for s in avail["slots"] if s["label"] == SLOT)
    assert s["booked"] == 1 and s["capacity"] == 1 and s["unavailable_reason"] == "full"
    other = (await w["Asha"].get(f"{API}/bookings/slot-availability",
                                 params={"date": day, "center_id": w["centre_b"]})).json()
    assert next(s for s in other["slots"] if s["label"] == SLOT)["available"]

    board = (await ops.get(f"{API}/ops/slot-board",
                           params={"date": day, "scope": "centre", "center_id": w["centre_a"]})).json()
    assert next(s for s in board["slots"] if s["label"] == SLOT)["source"] == "rule"

    # Closing the centre for a date stops bookings there.
    await ops.put(f"{API}/ops/slot-rules",
                  json={"scope": "centre", "center_id": w["centre_b"], "rule_date": day, "capacity": 0})
    closed = await book("Third Person", _phone(), w["centre_b"], w["test"])
    assert closed.status_code == 422 and "isn't available" in closed.text


async def test_home_visits_do_not_use_centre_capacity(world):
    from app.core.config import settings

    w = world
    day = w["day"].isoformat()
    before = (await w["Asha"].get(f"{API}/bookings/slot-availability", params={"date": day})).json()
    for who in ("Asha", "Bala", "Chitra"):
        assert (await _visit(w, who)).status_code == 201
    after = (await w["Asha"].get(f"{API}/bookings/slot-availability", params={"date": day})).json()
    assert before["booked"].get(SLOT, 0) == after["booked"].get(SLOT, 0)
    assert after["max_per_slot"] == settings.MAX_BOOKINGS_PER_SLOT
