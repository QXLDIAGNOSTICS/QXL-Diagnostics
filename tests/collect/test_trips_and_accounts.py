"""Manual dispatch with collector workload, trip distance/time against the
expected time, location sharing through the handover, and patients deleting
their own account. HTTP API against a real PostgreSQL database.

    QXL_COLLECT_DB_TESTS=1 DATABASE_URL=postgresql+asyncpg://... \\
    BOOKING_SLOTS="8:00 AM - 10:00 AM,4:00 PM - 6:00 PM" uv run pytest tests/collect
"""

# ruff: noqa: F811  (pytest fixture imported from test_collect_flow)
from __future__ import annotations

import os
import re
import secrets
import uuid
from datetime import UTC, datetime, timedelta

import pytest

from app.services.collect import trips
from tests.collect.test_collect_flow import _book, world  # noqa: F401

API = "/api/v1"
db_only = pytest.mark.skipif(
    os.getenv("QXL_COLLECT_DB_TESTS") != "1", reason="needs a real database"
)


# ── Pure calculations ───────────────────────────────────────────────────────


def _at(minute: int) -> datetime:
    return datetime(2026, 12, 7, 5, 0, tzinfo=UTC) + timedelta(minutes=minute)


def test_path_skips_noise_jitter_and_jumps():
    # ~1.1 km due north in 4 steps, plus a standing-still wobble, a fix with
    # bad accuracy and a 5 km teleport that no scooter could do in 10 s.
    pts = [
        (12.9700, 77.5300, 5.0, _at(0)),
        (12.97002, 77.5300, 5.0, _at(1)),  # 2 m jitter
        (12.9725, 77.5300, 5.0, _at(3)),
        (13.0200, 77.5300, 5.0, _at(3) + timedelta(seconds=10)),  # glitch
        (12.9750, 77.5300, 400.0, _at(5)),  # poor accuracy
        (12.9775, 77.5300, 6.0, _at(6)),
        (12.9800, 77.5300, 6.0, _at(8)),
    ]
    km = trips.path_km(pts)
    assert 1.05 < km < 1.15, km


def test_path_drops_a_stale_first_fix():
    # The first fix is a stale one 5 km away; the real drive is ~0.83 km.
    # The jump must not be counted, not even once enough time has passed
    # for it to look possible.
    pts = [
        (13.0200, 77.5300, 5.0, _at(0)),
        (12.9700, 77.5300, 5.0, _at(0) + timedelta(seconds=10)),
        (12.9725, 77.5300, 5.0, _at(1)),
        (12.9750, 77.5300, 5.0, _at(3)),
        (12.9775, 77.5300, 5.0, _at(5)),
    ]
    km = trips.path_km(pts)
    assert 0.78 < km < 0.88, km


def test_traffic_and_expected_time():
    # 10:00 IST on a Monday is peak; 14:00 is not; Sunday is lighter.
    peak = datetime(2026, 12, 7, 4, 30, tzinfo=UTC)
    midday = datetime(2026, 12, 7, 8, 30, tzinfo=UTC)
    sunday = datetime(2026, 12, 6, 4, 30, tzinfo=UTC)
    assert trips.traffic_kmh(peak) < trips.traffic_kmh(midday) < trips.traffic_kmh(sunday)
    e = trips.expected_travel(5.0, peak)
    # 5 km straight -> 6.75 km road at 14 km/h ≈ 28.9 min + buffer.
    assert 28 < e["drive_min"] < 30 and e["buffer_min"] > 3
    assert e["expected_min"] == pytest.approx(e["drive_min"] + e["buffer_min"], abs=0.11)
    assert trips.expected_travel(None, peak)["estimated"] is True


# ── Through the API ─────────────────────────────────────────────────────────


async def _collector_id(w) -> str:  # noqa: ANN001
    return (await w["collector"].get(f"{API}/collector/me")).json()["user_id"]


@db_only
async def test_manual_dispatch_trip_and_handover_tracking(world):
    w = world
    d, c = w["dispatcher"], w["collector"]
    visit = await _book(w, key=str(uuid.uuid4()), items=["cbc", "lipid"])
    cid = await _collector_id(w)

    # Auto-assignment is gone; the drawer lists every collector to pick from.
    assert (await d.post(f"{API}/ops/visits/{visit['id']}/auto-assign")).status_code in (404, 405)
    detail = (await d.get(f"{API}/ops/visits/{visit['id']}")).json()
    assert "suggestions" not in detail
    mine = next(x for x in detail["candidates"] if x["user_id"] == cid)
    assert mine["problems"] == [] and mine["jobs_that_day"] == 0 and mine["distance_m"] is None
    assert detail["trip"] is None

    before = (await d.get(f"{API}/ops/workload", params={"date": w["day"].isoformat()})).json()
    row = next(x for x in before["collectors"] if x["user_id"] == cid)
    assert row["assigned"] == 0 and before["unassigned"] >= 1

    r = await d.post(f"{API}/ops/visits/{visit['id']}/assign", json={"collector_id": cid})
    assert r.status_code == 200, r.text
    after = (await d.get(f"{API}/ops/workload", params={"date": w["day"].isoformat()})).json()
    row = next(x for x in after["collectors"] if x["user_id"] == cid)
    assert row["assigned"] == 1 and row["to_do"] == 1 and row["slots"]

    jobs = (await c.get(f"{API}/collector/jobs", params={"scope": "upcoming"})).json()
    job_id = next(j["id"] for j in jobs if j["visit_reference"] == visit["reference"])
    trip = (await c.get(f"{API}/collector/jobs/{job_id}")).json()["trip"]
    assert trip["stage"] == "not_started" and trip["spent_min"] is None

    # Start ~2.2 km south of the pin (12.9716, 77.5300), drive up, arrive.
    assert (
        await c.post(f"{API}/collector/jobs/{job_id}/start", json={"lat": 12.9516, "lng": 77.53})
    ).status_code == 200
    # Pretend the journey started 10 minutes ago, then ~550 m every 2 min.
    from sqlalchemy import text

    from app.db.session import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        await db.execute(text("update collection_jobs set en_route_at = en_route_at - interval '10 min' where id = :j"), {"j": job_id})
        await db.execute(text("update collector_locations set recorded_at = recorded_at - interval '10 min' where job_id = :j"), {"j": job_id})
        await db.commit()
    now = datetime.now(UTC)
    path = [(12.9566, now - timedelta(minutes=8)), (12.9616, now - timedelta(minutes=6)),
            (12.9666, now - timedelta(minutes=4)), (12.9712, now - timedelta(minutes=2))]
    r = await c.post(
        f"{API}/collector/jobs/{job_id}/location",
        json={"points": [{"lat": lat, "lng": 77.53, "accuracy_m": 6, "recorded_at": at.isoformat()}
                         for lat, at in path]},
    )
    assert r.json()["accepted"] == 4
    job = (await c.get(f"{API}/collector/jobs/{job_id}")).json()
    assert job["share_location"] is True
    assert job["trip"]["stage"] == "to_patient" and job["trip"]["km_travelled"] > 2.0
    me = (await c.get(f"{API}/collector/me")).json()
    assert me["share_location_job_id"] == job_id

    live = (await d.get(f"{API}/ops/live")).json()
    lj = next(j for j in live["jobs"] if j["job_id"] == job_id)
    assert lj["stage"] == "en_route" and lj["trip"]["legs"][0]["expected_min"] > 0

    assert (
        await c.post(f"{API}/collector/jobs/{job_id}/arrive", json={"lat": 12.9716, "lng": 77.53})
    ).status_code == 200
    await c.post(f"{API}/collector/jobs/{job_id}/verify-identity",
                 json={"name_confirmed": True, "stated_dob": "1990-05-04"})
    barcode = f"QXL{secrets.token_hex(4).upper()}"
    await c.post(f"{API}/collector/jobs/{job_id}/specimens",
                 json={"barcode": barcode, "container_type": "EDTA",
                       "booking_ids": [t["booking_id"] for t in visit["tests"]]})
    detail = (await c.get(f"{API}/collector/jobs/{job_id}")).json()
    checklist = {k: True for k in detail["checklist_keys"]}
    r = await c.post(f"{API}/collector/jobs/{job_id}/complete", json={
        "outcome": "collected", "checklist": checklist,
        "payment": {"mode": "cash", "amount_paise": detail["amount_due_paise"]}})
    assert r.status_code == 200, r.text

    # Carrying the samples: sharing continues and counts towards the trip.
    job = (await c.get(f"{API}/collector/jobs/{job_id}")).json()
    assert job["share_location"] is True and job["trip"]["stage"] == "handover"
    t0 = datetime.now(UTC)
    r = await c.post(f"{API}/collector/jobs/{job_id}/location", json={"points": [
        {"lat": 12.9716, "lng": 77.5350, "accuracy_m": 5, "recorded_at": (t0 + timedelta(seconds=40)).isoformat()},
        {"lat": 12.9716, "lng": 77.5400, "accuracy_m": 5, "recorded_at": (t0 + timedelta(seconds=80)).isoformat()},
    ]})
    assert r.json()["accepted"] == 2
    live = (await d.get(f"{API}/ops/live")).json()
    lj = next(j for j in live["jobs"] if j["job_id"] == job_id)
    assert lj["stage"] == "handover" and lj["trip"]["legs"][2]["km"] > 0.5
    mine = next(x for x in live["collectors"] if x["user_id"] == cid)
    assert "today" in mine

    # Bag handed to the lab: sharing stops, pings are ignored.
    r = await c.post(f"{API}/manifests", json={"barcodes": [barcode], "destination_center_id": w["lab_center"]})
    assert r.status_code in (200, 201), r.text
    job = (await c.get(f"{API}/collector/jobs/{job_id}")).json()
    assert job["share_location"] is False
    r = await c.post(f"{API}/collector/jobs/{job_id}/location",
                     json={"points": [{"lat": 12.98, "lng": 77.55, "accuracy_m": 5}]})
    assert r.json()["accepted"] == 0
    assert (await c.get(f"{API}/collector/me")).json()["share_location_job_id"] is None

    # The dispatcher sees the whole trip on the visit.
    trip = (await d.get(f"{API}/ops/visits/{visit['id']}")).json()["trip"]
    assert trip["km_travelled"] > 2.5 and trip["expected_min"] > 0
    assert [leg["key"] for leg in trip["legs"]] == ["to_patient", "at_door", "handover"]
    # Workload is a dispatcher tool.
    assert (await w["patient"].get(f"{API}/ops/workload")).status_code == 403


def _logged_code(caplog, label: str) -> str:
    for rec in reversed(caplog.records):
        m = re.search(label + r" for \S+: (\d+)", rec.getMessage())
        if m:
            return m.group(1)
    raise AssertionError("no code logged")


@db_only
async def test_patient_deletes_own_account(world, caplog):
    import logging

    from app.db.session import AsyncSessionLocal
    from app.models.collect import HomeVisit
    from app.models.user import User

    caplog.set_level(logging.INFO)
    w = world
    p = w["patient"]
    visit = await _book(w, key=str(uuid.uuid4()), items=["cbc"])

    # Staff can't delete themselves from the app.
    assert (await w["collector"].post(f"{API}/users/me/deletion/start")).status_code == 403

    # A booked home collection blocks deletion until it's cancelled.
    check = (await p.get(f"{API}/users/me/deletion")).json()
    assert check["can_delete"] is False and visit["reference"] in check["problems"][0]
    r = await p.post(f"{API}/users/me/deletion/start")
    assert r.status_code == 422 and r.json()["error"]["code"] == "account_deletion_blocked"
    assert (await p.post(f"{API}/home-visits/{visit['id']}/cancel", json={"reason": "moving"})).status_code == 200
    assert (await p.get(f"{API}/users/me/deletion")).json()["can_delete"] is True

    r = await p.post(f"{API}/users/me/deletion/start")
    assert r.status_code == 200, r.text
    challenge = r.json()["challenge_id"]
    code = _logged_code(caplog, "Account deletion code")

    # The code can't be used to sign in, and a wrong code changes nothing.
    assert (await p.post(f"{API}/auth/login/otp", json={"challenge_id": challenge, "otp": code})).status_code in (401, 422)
    wrong = "0" * len(code) if code != "0" * len(code) else "1" * len(code)
    assert (await p.post(f"{API}/users/me/deletion/confirm",
                         json={"challenge_id": challenge, "code": wrong})).status_code == 401
    # Another account can't use this challenge.
    assert (await w["stranger"].post(f"{API}/users/me/deletion/confirm",
                                     json={"challenge_id": challenge, "code": code})).status_code == 401

    me = (await p.get(f"{API}/auth/me")).json()
    r = await p.post(f"{API}/users/me/deletion/confirm", json={"challenge_id": challenge, "code": code})
    assert r.status_code == 204, r.text
    assert (await p.get(f"{API}/users/me")).status_code == 401
    async with AsyncSessionLocal() as db:
        assert await db.get(User, uuid.UUID(me["id"])) is None
        kept = await db.get(HomeVisit, uuid.UUID(visit["id"]))
        assert kept is not None and kept.account_id is None
