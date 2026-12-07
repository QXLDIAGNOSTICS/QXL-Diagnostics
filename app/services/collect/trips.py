"""Trip metrics for a collection job: distance travelled and time spent on the
whole trip (to the patient, at the door, to the lab or courier handover),
compared with what a normal day with traffic should take.

Nothing is stored: every figure is computed from the job timestamps, the
location pings the Collector app sends and the specimen handover records,
so it stays correct if a record is corrected later.

Expected time per leg:

* travel legs: straight-line distance x ``ROAD_FACTOR`` at the city speed
  for that time of day (``traffic_kmh``), plus a buffer for parking, finding
  the door and stairs that grows with the trip (``travel_buffer_min``);
* at the door: a base time plus a little per extra test, card/UPI payment
  and child/elderly patients (``onsite_expected_min``);
* handover: carrying samples to the lab (as a travel leg + check-in), or a
  courier pickup (``COURIER_HANDOVER_MIN``).
"""

from __future__ import annotations

import uuid
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.catalog import Center
from app.models.collect import (
    CollectEvent,
    CollectionJob,
    CollectorLocation,
    CollectorProfile,
    HomeVisit,
    ServiceArea,
    ServiceZone,
    Specimen,
    TransportManifest,
)
from app.services.collect.common import IST, aware, haversine_m, now_utc

ROAD_FACTOR = 1.35  # straight line -> road distance in Bengaluru
COURIER_HANDOVER_MIN = 10.0
LAB_CHECKIN_MIN = 5.0
UNKNOWN_TRAVEL_MIN = 25.0  # no start point or lab location known
# Pings worse than this, or implying faster than this, are GPS noise.
MAX_ACCURACY_M = 80.0
MAX_SPEED_KMH = 110.0
MIN_STEP_M = 8.0  # standing still: ignore jitter
CLOCK_SLACK_MIN = 2
# Pings for the handover leg are accepted this long after collection.
HANDOVER_TRACKING_HOURS = 6
# A trip still open this long after it started is stuck (never closed in the
# app), not a long journey: shown as such instead of hours of "spent" time.
STALE_TRIP_HOURS = 12


def traffic_kmh(at: datetime | None) -> float:
    """Typical door-to-door speed by time of day (IST), weekday traffic."""
    hour = (aware(at) or now_utc()).astimezone(IST)
    h = hour.hour + hour.minute / 60
    if hour.weekday() == 6:  # Sunday
        return 24.0 if 7 <= h < 22 else 30.0
    if 7.5 <= h < 10.5 or 16.5 <= h < 20.5:
        return 14.0  # peak
    if 10.5 <= h < 16.5:
        return 19.0
    if 20.5 <= h < 23:
        return 22.0
    return 28.0  # night / early morning


def travel_buffer_min(drive_min: float) -> float:
    """Parking, finding the door, lifts and stairs: 3 min, plus 15% of the
    drive for longer trips (more turns, more chance of a wrong lane)."""
    return round(3.0 + 0.15 * drive_min, 1)


def expected_travel(km_straight: float | None, at: datetime | None) -> dict:
    if km_straight is None:
        return {
            "drive_min": None,
            "buffer_min": None,
            "expected_min": UNKNOWN_TRAVEL_MIN,
            "estimated": True,
        }
    speed = traffic_kmh(at)
    drive = km_straight * ROAD_FACTOR / speed * 60
    buffer = travel_buffer_min(drive)
    return {
        "drive_min": round(drive, 1),
        "buffer_min": buffer,
        "expected_min": round(drive + buffer, 1),
        "speed_kmh": speed,
        "road_km": round(km_straight * ROAD_FACTOR, 2),
        "estimated": False,
    }


def onsite_expected_min(visit: HomeVisit) -> float:
    tests = max(len(visit.bookings or []), 1)
    minutes = 10.0 + 2.0 * (tests - 1)
    if visit.payment_mode == "pay_on_visit":
        minutes += 3.0
    if visit.patient_dob is not None:
        age = (visit.slot_date - visit.patient_dob).days // 365
        if age < 12 or age >= 75:
            minutes += 5.0
    return min(minutes, 30.0)


def path_km(points: list[tuple[float, float, float | None, datetime]]) -> float:
    """Distance along the pings (lat, lng, accuracy_m, at), skipping noisy
    fixes, jitter while standing still and impossible jumps."""
    total = 0.0
    prev: tuple[float, float, datetime] | None = None
    # A fix that jumped impossibly far from `prev`. If the next fix agrees
    # with it rather than with `prev`, `prev` was the bad one (e.g. a stale
    # first fix): carry on from here without counting the jump.
    jumped: tuple[float, float, datetime] | None = None

    def plausible(
        a: tuple[float, float, datetime], lat: float, lng: float, at: datetime
    ) -> float | None:
        step = haversine_m(a[0], a[1], lat, lng)
        seconds = max((at - a[2]).total_seconds(), 1.0)
        return None if step / seconds * 3.6 > MAX_SPEED_KMH else step

    for lat, lng, acc, at in points:
        if acc is not None and acc > MAX_ACCURACY_M:
            continue
        at = aware(at)
        if prev is None:
            prev = (lat, lng, at)
            continue
        step = haversine_m(prev[0], prev[1], lat, lng)
        if step < max(MIN_STEP_M, (acc or 0) / 2):
            continue
        if plausible(prev, lat, lng, at) is None:
            if jumped is not None and (from_jump := plausible(jumped, lat, lng, at)) is not None:
                total += from_jump
                prev, jumped = (lat, lng, at), None
            else:
                jumped = (lat, lng, at)
            continue
        jumped = None
        total += step
        prev = (lat, lng, at)
    return total / 1000


def _minutes(a: datetime | None, b: datetime | None) -> float | None:
    if a is None or b is None:
        return None
    return round(max((aware(b) - aware(a)).total_seconds(), 0) / 60, 1)


@dataclass
class _Handover:
    at: datetime | None  # when the samples left the collector's hands
    to: str | None  # "lab" | "courier" | None (not yet)
    lab: tuple[float, float] | None


async def _pings(
    db: AsyncSession, jobs: list[CollectionJob]
) -> dict[uuid.UUID, list[tuple[float, float, float | None, datetime]]]:
    """Pings per job from its current collector (a reassigned job keeps the
    previous collector's pings, which aren't this trip)."""
    out: dict[uuid.UUID, list] = defaultdict(list)
    if not jobs:
        return out
    collector_of = {j.id: j.collector_id for j in jobs}
    rows = await db.execute(
        select(
            CollectorLocation.job_id,
            CollectorLocation.collector_id,
            CollectorLocation.lat,
            CollectorLocation.lng,
            CollectorLocation.accuracy_m,
            CollectorLocation.recorded_at,
        )
        .where(CollectorLocation.job_id.in_(list(collector_of)))
        .order_by(CollectorLocation.job_id, CollectorLocation.recorded_at)
    )
    for job_id, collector_id, lat, lng, acc, at in rows.all():
        if collector_id == collector_of.get(job_id):
            out[job_id].append((lat, lng, acc, at))
    return out


async def _labs_for(
    db: AsyncSession, visits: list[HomeVisit]
) -> dict[uuid.UUID, tuple[float, float]]:
    """The lab each visit's samples go to: the PIN's lab, else the zone's."""
    pins = {v.pincode for v in visits}
    zones = {v.zone for v in visits}
    if not visits:
        return {}
    area_lab = dict(
        (
            await db.execute(
                select(ServiceArea.pincode, ServiceArea.lab_center_id).where(
                    ServiceArea.pincode.in_(pins)
                )
            )
        ).all()
    )
    zone_lab = dict(
        (
            await db.execute(
                select(ServiceZone.code, ServiceZone.lab_center_id).where(
                    ServiceZone.code.in_(zones)
                )
            )
        ).all()
    )
    center_ids = {c for c in (*area_lab.values(), *zone_lab.values()) if c}
    coords = await _center_coords(db, center_ids)
    result = {}
    for v in visits:
        center = area_lab.get(v.pincode) or zone_lab.get(v.zone)
        if center in coords:
            result[v.id] = coords[center]
    return result


async def _center_coords(db: AsyncSession, ids: set) -> dict:
    if not ids:
        return {}
    rows = await db.execute(select(Center.id, Center.lat, Center.lng).where(Center.id.in_(ids)))
    return {
        cid: (float(lat), float(lng))
        for cid, lat, lng in rows.all()
        if lat is not None and lng is not None
    }


async def _handovers(db: AsyncSession, jobs: list[CollectionJob]) -> dict[uuid.UUID, _Handover]:
    """For each job, the first bag its collector made with the job's samples:
    to a courier (handover ends when the bag is created and scanned over) or
    carried to a lab (ends when the lab checks it in)."""
    job_ids = [j.id for j in jobs]
    if not job_ids:
        return {}
    rows = (
        await db.execute(
            select(Specimen.job_id, TransportManifest)
            .join(TransportManifest, TransportManifest.id == Specimen.manifest_id)
            .where(Specimen.job_id.in_(job_ids))
            .order_by(TransportManifest.dispatched_at)
        )
    ).all()
    collector_of = {j.id: j.collector_id for j in jobs}
    first: dict[uuid.UUID, TransportManifest] = {}
    for job_id, manifest in rows:
        if manifest.created_by_id == collector_of.get(job_id) and job_id not in first:
            first[job_id] = manifest
    if not first:
        return {}
    manifests = {m.id: m for m in first.values()}
    created = dict(
        (
            await db.execute(
                select(CollectEvent.entity_id, CollectEvent.details).where(
                    CollectEvent.entity_type == "manifest",
                    CollectEvent.event == "created",
                    CollectEvent.entity_id.in_([str(m) for m in manifests]),
                )
            )
        ).all()
    )
    coords = await _center_coords(
        db, {m.destination_center_id for m in manifests.values() if m.destination_center_id}
    )
    result = {}
    for job_id, m in first.items():
        details = created.get(str(m.id)) or {}
        to_courier = bool(details.get("to")) or m.pending_receiver_id is not None
        if to_courier:
            result[job_id] = _Handover(at=m.dispatched_at, to="courier", lab=None)
        else:
            result[job_id] = _Handover(
                at=m.received_at, to="lab", lab=coords.get(m.destination_center_id)
            )
    return result


def _leg(key: str, label: str, start, end, expected: dict, km: float | None, now: datetime) -> dict:
    running = start is not None and end is None
    spent = _minutes(start, end or (now if running else None))
    return {
        "key": key,
        "label": label,
        "started_at": start,
        "ended_at": end,
        "running": running,
        "done": end is not None,
        "spent_min": spent,
        "expected_min": expected.get("expected_min"),
        "buffer_min": expected.get("buffer_min"),
        "speed_kmh": expected.get("speed_kmh"),
        "estimated": expected.get("estimated", False),
        "km": round(km, 2) if km is not None else None,
    }


def _trip(
    job: CollectionJob,
    pings: list,
    handover: _Handover | None,
    lab: tuple[float, float] | None,
    home: tuple[float, float] | None,
    now: datetime,
) -> dict:
    v = job.visit
    start, arrived, collected = (
        aware(job.en_route_at),
        aware(job.arrived_at),
        aware(job.completed_at),
    )
    collected_ok = job.status in ("collected", "partially_collected")
    # Phone clocks drift a little from the server's, so leg windows get a
    # couple of minutes' slack; pings at the door are jitter and skipped.
    slack = timedelta(minutes=CLOCK_SLACK_MIN)
    to_patient = [
        p
        for p in pings
        if start
        and aware(p[3]) >= start - slack
        and (arrived is None or aware(p[3]) <= arrived + slack)
        and (collected is None or aware(p[3]) < collected)
    ]
    to_lab = [p for p in pings if collected and aware(p[3]) >= collected]

    # Leg 1: from where the journey started (first fix, else home) to the pin.
    origin = (to_patient[0][0], to_patient[0][1]) if to_patient else home
    straight = (
        haversine_m(origin[0], origin[1], v.lat, v.lng) / 1000
        if origin is not None and v.lat is not None
        else None
    )
    leg1 = _leg(
        "to_patient",
        "To the patient",
        start,
        arrived,
        expected_travel(straight, start),
        path_km(to_patient),
        now,
    )
    leg2 = _leg(
        "at_door",
        "At the door",
        arrived,
        collected,
        {"expected_min": onsite_expected_min(v)},
        None,
        now,
    )
    legs = [leg1, leg2]
    if collected_ok:
        h = handover or _Handover(at=None, to=None, lab=None)
        dest = h.lab or lab
        if h.to == "courier":
            exp = {"expected_min": COURIER_HANDOVER_MIN}
            label = "Handover to courier"
        else:
            straight_lab = (
                haversine_m(v.lat, v.lng, dest[0], dest[1]) / 1000
                if dest is not None and v.lat is not None
                else None
            )
            exp = expected_travel(straight_lab, collected)
            exp["expected_min"] = round(exp["expected_min"] + LAB_CHECKIN_MIN, 1)
            label = "To the lab"
        legs.append(_leg("handover", label, collected, aware(h.at), exp, path_km(to_lab), now))

    started = start is not None
    finished = all(leg["done"] for leg in legs) and started
    spent = _minutes(start, legs[-1]["ended_at"] if finished else (now if started else None))
    expected = round(sum(leg["expected_min"] or 0 for leg in legs), 1)
    # Expected time up to now: finished legs in full, the running leg in full
    # only once it has overrun (so a trip isn't "late" before it could be).
    km = round(sum(leg["km"] or 0 for leg in legs), 2)
    elapsed_expected = sum(
        leg["expected_min"] or 0 for leg in legs if leg["done"] or leg["running"]
    )
    delta = (
        round(spent - (expected if finished else elapsed_expected), 1)
        if spent is not None
        else None
    )
    if not started:
        stage = "not_started"
    elif finished:
        stage = "done"
    else:
        stage = next((leg["key"] for leg in legs if leg["running"]), "done")
    stale = bool(
        started and not finished and start < now - timedelta(hours=STALE_TRIP_HOURS)
    )
    return {
        "job_id": job.id,
        "stage": stage,
        "stale": stale,
        "started_at": start,
        "km_travelled": km,
        "spent_min": spent,
        "expected_min": expected,
        "delta_min": delta,
        "late": bool(
            delta is not None
            and delta > 5
            and (
                finished
                or any(
                    leg["running"] and (leg["spent_min"] or 0) > (leg["expected_min"] or 0)
                    for leg in legs
                )
            )
        ),
        "legs": legs,
    }


async def trips_for(db: AsyncSession, jobs: list[CollectionJob]) -> dict[uuid.UUID, dict]:
    """Trip metrics for jobs whose ``visit`` (with bookings) is loaded."""
    if not jobs:
        return {}
    now = now_utc()
    pings = await _pings(db, jobs)
    handovers = await _handovers(db, jobs)
    labs = await _labs_for(db, [j.visit for j in jobs])
    homes = dict(
        (
            (uid, (lat, lng))
            for uid, lat, lng in (
                await db.execute(
                    select(
                        CollectorProfile.user_id,
                        CollectorProfile.home_lat,
                        CollectorProfile.home_lng,
                    ).where(
                        CollectorProfile.user_id.in_(
                            {j.collector_id for j in jobs if j.collector_id}
                        )
                    )
                )
            ).all()
            if lat is not None and lng is not None
        )
    )
    return {
        j.id: _trip(
            j,
            pings.get(j.id, []),
            handovers.get(j.id),
            labs.get(j.visit_id),
            homes.get(j.collector_id),
            now,
        )
        for j in jobs
    }


def summarize(trips: list[dict]) -> dict:
    """Day totals for one collector."""
    done = [t for t in trips if t["stage"] == "done"]
    # A stuck trip's hours aren't travel time; it's counted on its own.
    started = [t for t in trips if t["stage"] != "not_started" and not t["stale"]]
    return {
        "km_travelled": round(sum(t["km_travelled"] for t in started), 2),
        "spent_min": round(sum(t["spent_min"] or 0 for t in started), 1),
        "expected_min": round(sum(t["expected_min"] for t in started), 1),
        "trips_done": len(done),
        "trips_running": len(started) - len(done),
        "late_trips": sum(1 for t in started if t["late"]),
        "stuck_trips": sum(1 for t in trips if t["stale"]),
    }


def handover_open(job: CollectionJob, now: datetime | None = None) -> bool:
    """A collected job whose samples are still with the collector (they may
    keep sharing location until the bag is handed over)."""
    if job.status not in ("collected", "partially_collected") or job.completed_at is None:
        return False
    now = now or now_utc()
    return aware(job.completed_at) >= now - timedelta(hours=HANDOVER_TRACKING_HOURS)


async def samples_with_collector(db: AsyncSession, job: CollectionJob) -> bool:
    held = await db.scalar(
        select(Specimen.id)
        .where(
            Specimen.job_id == job.id,
            Specimen.custodian_id == job.collector_id,
            Specimen.manifest_id.is_(None),
            Specimen.status == "collected",
        )
        .limit(1)
    )
    return held is not None


def day_window(day: date) -> tuple[datetime, datetime]:
    start = datetime(day.year, day.month, day.day, tzinfo=IST)
    return start, start + timedelta(days=1)
