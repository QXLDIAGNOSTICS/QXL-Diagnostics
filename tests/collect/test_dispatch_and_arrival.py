"""Dispatch guards, the arrival geofence, declining a job and masked calls,
through the HTTP API against a real PostgreSQL database.

    QXL_COLLECT_DB_TESTS=1 DATABASE_URL=postgresql+asyncpg://... \\
    BOOKING_SLOTS="8:00 AM - 10:00 AM,4:00 PM - 6:00 PM" uv run pytest tests/collect
"""

# ruff: noqa: F811  (pytest fixture imported from test_collect_flow)
from __future__ import annotations

import os
import secrets
import uuid

import pytest

from tests.collect.test_collect_flow import _book, _client, _user, world  # noqa: F401

pytestmark = pytest.mark.skipif(
    os.getenv("QXL_COLLECT_DB_TESTS") != "1", reason="needs a real database"
)

API = "/api/v1"
PIN = (12.9716, 77.5300)  # the map pin _book() puts on the address
FAR = (12.9743, 77.5300)  # ~300 m north of the pin


async def _second_booking(w) -> dict:  # noqa: ANN001
    """A visit for another account in the same zone and slot."""
    s = w["stranger"]
    r = await s.post(
        f"{API}/me/profiles",
        json={
            "full_name": "Other Person",
            "date_of_birth": "1985-01-02",
            "gender": "male",
            "relation": "self",
        },
    )
    assert r.status_code == 201, r.text
    body = {
        "profile_id": r.json()["id"],
        "items": [{"kind": "test", "id": w["tests"]["cbc"]}],
        "address": {
            "house": "4, 1st Main",
            "locality": "Vijayanagar",
            "pincode": w["pincode"],
            "lat": PIN[0],
            "lng": PIN[1],
        },
        "slot_date": w["day"].isoformat(),
        "slot_label": "8:00 AM - 10:00 AM",
        "payment_mode": "pay_on_visit",
        "consent_accepted": True,
    }
    r = await s.post(
        f"{API}/home-visits", json=body, headers={"Idempotency-Key": str(uuid.uuid4())}
    )
    assert r.status_code == 201, r.text
    return r.json()


async def _collector_id(w) -> str:  # noqa: ANN001
    me = (await w["collector"].get(f"{API}/collector/me")).json()
    return me["user_id"] if "user_id" in me else me["id"]


async def _job_for(w, reference: str) -> str:  # noqa: ANN001
    jobs = (await w["collector"].get(f"{API}/collector/jobs", params={"scope": "upcoming"})).json()
    return next(j["id"] for j in jobs if j["visit_reference"] == reference)


async def _assigned_job(w) -> tuple[dict, str]:  # noqa: ANN001
    visit = await _book(w, key=str(uuid.uuid4()), items=["cbc"])
    r = await w["dispatcher"].post(
        f"{API}/ops/visits/{visit['id']}/assign", json={"collector_id": await _collector_id(w)}
    )
    assert r.status_code == 200, r.text
    return visit, await _job_for(w, visit["reference"])


async def test_manual_assignment_blocks_double_booking(world, monkeypatch):
    from app.core.config import settings
    from app.db.session import AsyncSessionLocal
    from app.models.collect import CollectorProfile

    w = world
    d = w["dispatcher"]
    first = await _book(w, key=str(uuid.uuid4()), items=["cbc"])
    second = await _second_booking(w)
    collector_id = await _collector_id(w)
    # One visit per collector per slot from here on.
    monkeypatch.setattr(settings, "VISITS_PER_COLLECTOR_PER_SLOT", 1)

    r = await d.post(f"{API}/ops/visits/{first['id']}/assign", json={"collector_id": collector_id})
    assert r.status_code == 200, r.text

    # Same collector, same slot: rejected with the reason.
    r = await d.post(f"{API}/ops/visits/{second['id']}/assign", json={"collector_id": collector_id})
    assert r.status_code == 409, r.text
    err = r.json()["error"]
    assert err["code"] == "assignment_conflict"
    assert any("in this slot" in p for p in err["detail"]["problems"])

    # Override needs a reason.
    r = await d.post(
        f"{API}/ops/visits/{second['id']}/assign",
        json={"collector_id": collector_id, "override": True},
    )
    assert r.status_code == 409
    r = await d.post(
        f"{API}/ops/visits/{second['id']}/assign",
        json={"collector_id": collector_id, "override": True, "reason": "Next-door flats"},
    )
    assert r.status_code == 200, r.text

    # A collector from another zone is flagged too.
    async with AsyncSessionLocal() as db:
        other = await _user(db, "collector", "Zone Other")
        db.add(
            CollectorProfile(
                user_id=other.id,
                employee_code=f"C{secrets.token_hex(3)}",
                display_name="Zone Other",
                zone=f"{w['zone']}x",
                shift_start="06:00",
                shift_end="20:00",
                working_days=[0, 1, 2, 3, 4, 5, 6],
                is_active=True,
            )
        )
        await db.commit()
        other_id = str(other.id)
    r = await d.post(f"{API}/ops/visits/{first['id']}/assign", json={"collector_id": other_id})
    assert r.status_code == 409
    assert any("works zone" in p for p in r.json()["error"]["detail"]["problems"])


async def test_arrival_needs_to_be_near_the_pin(world):
    w = world
    c, d = w["collector"], w["dispatcher"]
    visit, job_id = await _assigned_job(w)
    assert (await c.post(f"{API}/collector/jobs/{job_id}/acknowledge")).status_code == 200
    r = await c.post(f"{API}/collector/jobs/{job_id}/start", json={"lat": 12.95, "lng": 77.52})
    assert r.status_code == 200

    # ~300 m away: refused, with the distance.
    r = await c.post(f"{API}/collector/jobs/{job_id}/arrive", json={"lat": FAR[0], "lng": FAR[1]})
    assert r.status_code == 409, r.text
    err = r.json()["error"]
    assert err["code"] == "arrival_outside_fence"
    assert 250 <= err["detail"]["distance_m"] <= 350
    assert err["detail"]["radius_m"] == 100

    # No GPS at all: refused too.
    r = await c.post(f"{API}/collector/jobs/{job_id}/arrive", json={})
    assert r.status_code == 409
    assert r.json()["error"]["detail"]["distance_m"] is None

    # With a reason it goes through and dispatch is told.
    r = await c.post(
        f"{API}/collector/jobs/{job_id}/arrive",
        json={"lat": FAR[0], "lng": FAR[1], "reason": "Patient met me at the gate"},
    )
    assert r.status_code == 200, r.text
    job = r.json()
    assert job["status"] == "arrived"
    assert job["arrival_note"] == "Patient met me at the gate"
    assert 250 <= job["arrival_distance_m"] <= 350
    alerts = (await d.get(f"{API}/ops/alerts")).json()
    hit = [
        a
        for a in alerts
        if a["type"] == "arrived_away_from_pin" and a["reference"] == visit["reference"]
    ]
    assert hit and hit[0]["note"] == "Patient met me at the gate"


async def test_arrival_inside_the_fence_is_clean(world):
    w = world
    c = w["collector"]
    _, job_id = await _assigned_job(w)
    r = await c.post(f"{API}/collector/jobs/{job_id}/start", json={"lat": 12.95, "lng": 77.52})
    assert r.status_code == 200
    r = await c.post(f"{API}/collector/jobs/{job_id}/arrive", json={"lat": 12.9718, "lng": 77.5301})
    assert r.status_code == 200, r.text
    job = r.json()
    assert job["arrival_note"] is None and job["arrival_distance_m"] < 100


async def test_decline_returns_the_job_to_dispatch(world):
    w = world
    c, d = w["collector"], w["dispatcher"]
    visit, job_id = await _assigned_job(w)

    r = await c.post(f"{API}/collector/jobs/{job_id}/decline", json={})
    assert r.status_code == 422
    r = await c.post(f"{API}/collector/jobs/{job_id}/decline", json={"reason": "Bike broke down"})
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "unassigned"

    # The collector no longer sees it; dispatch gets a high alert with the reason.
    assert (await c.get(f"{API}/collector/jobs/{job_id}")).status_code in (403, 404)
    alerts = (await d.get(f"{API}/ops/alerts")).json()
    hit = next(a for a in alerts if a.get("reference") == visit["reference"])
    assert hit["type"] == "declined" and hit["note"] == "Bike broke down"

    # And it can be assigned again (by hand: auto-assignment is switched off).
    r = await d.post(f"{API}/ops/visits/{visit['id']}/auto-assign")
    assert r.status_code in (404, 405)
    r = await d.post(
        f"{API}/ops/visits/{visit['id']}/assign", json={"collector_id": await _collector_id(w)}
    )
    assert r.status_code == 200, r.text


async def test_calls_direct_then_masked(world, monkeypatch):
    from app.core.config import settings
    from app.services.collect import calls

    w = world
    c, p = w["collector"], w["patient"]
    visit, job_id = await _assigned_job(w)

    # No Exotel: each side gets the number to dial.
    r = await c.post(f"{API}/collector/jobs/{job_id}/call")
    assert r.status_code == 200, r.text
    assert r.json()["mode"] == "direct" and r.json()["phone"].startswith("+91")
    r = await p.post(f"{API}/home-visits/{visit['id']}/call-collector")
    assert r.status_code == 200, r.text
    assert r.json() == {"mode": "direct", "phone": "+919800000001"}

    # Exotel configured: a bridge call, and neither side sees a number.
    placed: list[tuple[str, str]] = []

    async def fake_connect(caller: str, callee: str) -> str:
        placed.append((caller, callee))
        return "CA-test"

    for name, value in {
        "EXOTEL_ACCOUNT_SID": "sid",
        "EXOTEL_API_KEY": "key",
        "EXOTEL_API_TOKEN": "token",
        "EXOTEL_CALLER_ID": "08000000000",
    }.items():
        monkeypatch.setattr(settings, name, value)
    monkeypatch.setattr(calls, "_exotel_connect", fake_connect)

    r = await p.post(f"{API}/home-visits/{visit['id']}/call-collector")
    assert r.json() == {"mode": "bridge", "phone": None}
    assert placed[-1][1] == "+919800000001"
    r = await c.post(f"{API}/collector/jobs/{job_id}/call")
    assert r.json()["mode"] == "bridge"
    assert placed[-1][0] == "+919800000001"
    job = (await c.get(f"{API}/collector/jobs/{job_id}")).json()
    assert job["patient"]["phone"] is None and job["masked_calls"] is True
    track = (await p.get(f"{API}/home-visits/{visit['id']}/tracking")).json()
    assert track["collector"]["phone"] is None and track["collector"]["can_call"] is True

    # Once the visit is cancelled the call window is closed.
    r = await p.post(f"{API}/home-visits/{visit['id']}/cancel", json={"reason": "Travelling"})
    assert r.status_code == 200, r.text
    r = await p.post(f"{API}/home-visits/{visit['id']}/call-collector")
    assert r.status_code == 409
