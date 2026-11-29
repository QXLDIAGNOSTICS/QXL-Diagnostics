"""Service zones (geofences) and admin slot-capacity rules.

Home collection: an address is served by the zone whose geofence contains
its map pin, or — when the address has no pin, or the zone has no geofence —
by the zone of its PIN code. Each zone/slot then takes as many visits as the
admin rule allows (falling back to the collectors on shift).

Centre visits: each centre takes as many *people* per slot as its rule
allows (falling back to ``MAX_BOOKINGS_PER_SLOT``). Several tests booked by
the same person for the same slot are one appointment.
"""

from __future__ import annotations

import math
import uuid
from dataclasses import dataclass
from datetime import date

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError, ValidationError
from app.models.catalog import Center
from app.models.collect import ServiceArea, ServiceZone, SlotCapacityRule

# ── Geometry ────────────────────────────────────────────────────────────────


def point_in_polygon(lat: float, lng: float, polygon: list) -> bool:
    """Ray casting on [lat, lng] vertices. Edges and vertices count as inside
    for points within ~1 m, so pins dropped on a boundary are served."""
    pts = [(float(p[0]), float(p[1])) for p in polygon or [] if len(p) >= 2]
    if len(pts) < 3:
        return False
    inside = False
    n = len(pts)
    for i in range(n):
        y1, x1 = pts[i]
        y2, x2 = pts[(i + 1) % n]
        if _on_segment(lat, lng, y1, x1, y2, x2):
            return True
        if (y1 > lat) != (y2 > lat):
            x_cross = x1 + (lat - y1) * (x2 - x1) / (y2 - y1)
            if lng < x_cross:
                inside = not inside
    return inside


def _on_segment(
    py: float, px: float, y1: float, x1: float, y2: float, x2: float, eps: float = 1e-5
) -> bool:
    cross = (px - x1) * (y2 - y1) - (py - y1) * (x2 - x1)
    if abs(cross) > eps * max(1.0, math.hypot(x2 - x1, y2 - y1)):
        return False
    return (
        min(x1, x2) - eps <= px <= max(x1, x2) + eps
        and min(y1, y2) - eps <= py <= max(y1, y2) + eps
    )


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = math.radians(lat2 - lat1), math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def zone_contains(zone: ServiceZone, lat: float, lng: float) -> bool:
    if zone.polygon and len(zone.polygon) >= 3 and point_in_polygon(lat, lng, zone.polygon):
        return True
    if zone.center_lat is not None and zone.center_lng is not None and (zone.radius_km or 0) > 0:
        return haversine_km(lat, lng, zone.center_lat, zone.center_lng) <= zone.radius_km
    return False


# ── Serviceability ──────────────────────────────────────────────────────────


@dataclass
class Coverage:
    """Where an address is served from. Duck-types the fields callers used
    to read off ``ServiceArea`` (zone, locality, fee, lab)."""

    zone: str
    zone_name: str
    locality: str | None
    collection_fee_paise: int | None
    lab_center_id: uuid.UUID | None
    matched_by: str  # 'geofence' | 'pincode'


def _valid_coords(lat: float | None, lng: float | None) -> bool:
    return (
        lat is not None
        and lng is not None
        and -90 <= lat <= 90
        and -180 <= lng <= 180
        and not (lat == 0 and lng == 0)
    )


async def resolve_coverage(
    db: AsyncSession, pincode: str | None, lat: float | None = None, lng: float | None = None
) -> Coverage | None:
    pincode = (pincode or "").strip()
    zones = {
        z.code: z
        for z in (
            await db.execute(select(ServiceZone).where(ServiceZone.is_active.is_(True)))
        ).scalars()
    }
    area: ServiceArea | None = None
    if len(pincode) == 6 and pincode.isdigit():
        area = (
            await db.execute(
                select(ServiceArea).where(
                    ServiceArea.pincode == pincode, ServiceArea.is_active.is_(True)
                )
            )
        ).scalar_one_or_none()

    has_pin = _valid_coords(lat, lng)
    if has_pin:
        fenced = [z for z in zones.values() if z.has_geofence and zone_contains(z, lat, lng)]  # type: ignore[arg-type]
        if fenced:
            # Prefer the PIN's own zone when it is one of the matches.
            zone = next((z for z in fenced if area is not None and z.code == area.zone), fenced[0])
            same_area = area is not None and area.zone == zone.code
            return Coverage(
                zone=zone.code,
                zone_name=zone.name,
                locality=area.locality if same_area else None,
                collection_fee_paise=(
                    area.collection_fee_paise
                    if same_area and area.collection_fee_paise is not None
                    else zone.collection_fee_paise
                ),
                lab_center_id=(
                    area.lab_center_id if same_area and area.lab_center_id else zone.lab_center_id
                ),
                matched_by="geofence",
            )

    if area is None:
        return None
    zone = zones.get(area.zone)
    if zone is None and area.zone in {
        z.code
        for z in (
            await db.execute(select(ServiceZone).where(ServiceZone.is_active.is_(False)))
        ).scalars()
    }:
        return None  # the PIN's zone has been switched off
    if zone is not None and zone.has_geofence and has_pin:
        return None  # the pin is outside this zone's fence
    return Coverage(
        zone=area.zone,
        zone_name=zone.name if zone else area.zone,
        locality=area.locality,
        collection_fee_paise=(
            area.collection_fee_paise
            if area.collection_fee_paise is not None
            else (zone.collection_fee_paise if zone else None)
        ),
        lab_center_id=area.lab_center_id or (zone.lab_center_id if zone else None),
        matched_by="pincode",
    )


# ── Zones (admin) ───────────────────────────────────────────────────────────


def _clean_polygon(raw: list | None) -> list | None:
    if raw is None:
        return None
    pts = []
    for p in raw:
        if not isinstance(p, (list, tuple)) or len(p) < 2:
            raise ValidationError("Each geofence point needs a latitude and a longitude.")
        lat, lng = float(p[0]), float(p[1])
        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            raise ValidationError("A geofence point is outside valid coordinates.")
        pts.append([round(lat, 6), round(lng, 6)])
    if pts and len(pts) < 3:
        raise ValidationError("A geofence needs at least 3 points.")
    if len(pts) > 200:
        raise ValidationError("A geofence can have at most 200 points.")
    return pts or None


def _zone_code(value: str) -> str:
    code = "".join(
        ch for ch in (value or "").strip().lower().replace(" ", "-") if ch.isalnum() or ch in "-_"
    )
    if not code or len(code) > 40:
        raise ValidationError("Zone code must be 1–40 letters, numbers, - or _.")
    return code


async def ensure_zone_rows(db: AsyncSession) -> None:
    """Every zone named by a PIN code or a collector gets a zone row, so it
    can carry a geofence and limits (covers PINs added by seed scripts)."""
    from app.models.collect import CollectorProfile

    known = set((await db.execute(select(ServiceZone.code))).scalars())
    used = set((await db.execute(select(ServiceArea.zone).distinct())).scalars()) | set(
        (await db.execute(select(CollectorProfile.zone).distinct())).scalars()
    )
    missing = sorted(z for z in used - known if z)
    for code in missing:
        db.add(ServiceZone(code=code, name=code.replace("-", " ").replace("_", " ").title()))
    if missing:
        await db.commit()


async def list_zones(db: AsyncSession) -> list[dict]:
    await ensure_zone_rows(db)
    zones = list((await db.execute(select(ServiceZone).order_by(ServiceZone.name))).scalars())
    pins: dict[str, list[str]] = {}
    for area in (
        await db.execute(select(ServiceArea).where(ServiceArea.is_active.is_(True)))
    ).scalars():
        pins.setdefault(area.zone, []).append(area.pincode)
    return [zone_out(z, sorted(pins.get(z.code, []))) for z in zones]


def zone_out(z: ServiceZone, pincodes: list[str] | None = None) -> dict:
    return {
        "id": z.id,
        "code": z.code,
        "name": z.name,
        "is_active": z.is_active,
        "polygon": z.polygon,
        "center_lat": z.center_lat,
        "center_lng": z.center_lng,
        "radius_km": z.radius_km,
        "collection_fee_paise": z.collection_fee_paise,
        "lab_center_id": z.lab_center_id,
        "notes": z.notes,
        "has_geofence": z.has_geofence,
        "pincodes": pincodes or [],
    }


async def upsert_zone(db: AsyncSession, data: dict, zone_id: uuid.UUID | None = None) -> dict:
    if zone_id is not None:
        zone = await db.get(ServiceZone, zone_id)
        if zone is None:
            raise NotFoundError("Zone not found")
    else:
        code = _zone_code(data.get("code") or data.get("name") or "")
        if (
            await db.execute(select(ServiceZone).where(ServiceZone.code == code))
        ).scalar_one_or_none():
            raise ValidationError(f"A zone with code '{code}' already exists.")
        zone = ServiceZone(code=code, name=(data.get("name") or code).strip())
        db.add(zone)
    if "name" in data and data["name"]:
        zone.name = data["name"].strip()[:120]
    if "is_active" in data and data["is_active"] is not None:
        zone.is_active = bool(data["is_active"])
    if "polygon" in data:
        zone.polygon = _clean_polygon(data["polygon"])
    for f in ("center_lat", "center_lng", "radius_km"):
        if f in data:
            setattr(zone, f, data[f])
    if (zone.radius_km or 0) > 0 and (zone.center_lat is None or zone.center_lng is None):
        raise ValidationError("A radius geofence needs a centre point.")
    if zone.radius_km is not None and not (0 < zone.radius_km <= 100):
        raise ValidationError("Radius must be between 0 and 100 km.")
    for f in ("collection_fee_paise", "lab_center_id", "notes"):
        if f in data:
            setattr(zone, f, data[f])
    if zone.collection_fee_paise is not None and zone.collection_fee_paise < 0:
        raise ValidationError("Collection fee can't be negative.")
    await db.commit()
    await db.refresh(zone)
    pins = [
        a.pincode
        for a in (
            await db.execute(
                select(ServiceArea).where(
                    ServiceArea.zone == zone.code, ServiceArea.is_active.is_(True)
                )
            )
        ).scalars()
    ]
    return zone_out(zone, sorted(pins))


# ── Capacity rules ──────────────────────────────────────────────────────────


def pick_rule(rules: list[SlotCapacityRule], day: date, label: str) -> SlotCapacityRule | None:
    """Most specific rule for ``day``/``label``: date beats weekday beats
    every-day, and a slot-specific rule beats an all-slots one at the same
    level."""
    weekday = day.weekday()
    best: tuple[int, SlotCapacityRule] | None = None
    for r in rules:
        if r.rule_date is not None and r.rule_date != day:
            continue
        if r.weekday is not None and r.weekday != weekday:
            continue
        if r.slot_label is not None and r.slot_label != label:
            continue
        level = 4 if r.rule_date is not None else (2 if r.weekday is not None else 0)
        rank = level + (1 if r.slot_label is not None else 0)
        if best is None or rank > best[0]:
            best = (rank, r)
    return best[1] if best else None


async def rules_for(
    db: AsyncSession, scope: str, *, zone: str | None = None, center_id: uuid.UUID | None = None
) -> list[SlotCapacityRule]:
    q = select(SlotCapacityRule).where(SlotCapacityRule.scope == scope)
    q = (
        q.where(SlotCapacityRule.zone == zone)
        if scope == "home"
        else q.where(SlotCapacityRule.center_id == center_id)
    )
    return list((await db.execute(q)).scalars())


def rule_out(r: SlotCapacityRule) -> dict:
    return {
        "id": r.id,
        "scope": r.scope,
        "zone": r.zone,
        "center_id": r.center_id,
        "rule_date": r.rule_date,
        "weekday": r.weekday,
        "slot_label": r.slot_label,
        "capacity": r.capacity,
        "note": r.note,
    }


async def upsert_rule(db: AsyncSession, data: dict, actor_id: uuid.UUID | None) -> dict:
    from app.services.collect.patients import configured_slots

    scope = data.get("scope")
    if scope not in ("home", "centre"):
        raise ValidationError("Scope must be 'home' or 'centre'.")
    zone = (data.get("zone") or "").strip() or None
    center_id = data.get("center_id")
    if scope == "home":
        await ensure_zone_rows(db)
        if (
            not zone
            or not (
                await db.execute(select(ServiceZone).where(ServiceZone.code == zone))
            ).scalar_one_or_none()
        ):
            raise ValidationError("Choose a home-collection zone.")
        center_id = None
    else:
        if center_id is None or await db.get(Center, center_id) is None:
            raise ValidationError("Choose a centre.")
        zone = None
    rule_date: date | None = data.get("rule_date")
    weekday = data.get("weekday")
    if rule_date is not None and weekday is not None:
        raise ValidationError("A rule applies to a date or a weekday, not both.")
    if weekday is not None and not 0 <= int(weekday) <= 6:
        raise ValidationError("Weekday must be 0 (Monday) to 6 (Sunday).")
    label = (data.get("slot_label") or "").strip() or None
    if label is not None and label not in {s[0] for s in configured_slots()}:
        raise ValidationError("That slot isn't one of the bookable slots.")
    capacity = data.get("capacity")
    if capacity is None or int(capacity) < 0 or int(capacity) > 500:
        raise ValidationError("Capacity must be between 0 and 500.")

    existing = (
        await db.execute(
            select(SlotCapacityRule).where(
                SlotCapacityRule.scope == scope,
                SlotCapacityRule.zone.is_(None) if zone is None else SlotCapacityRule.zone == zone,
                SlotCapacityRule.center_id.is_(None)
                if center_id is None
                else SlotCapacityRule.center_id == center_id,
                SlotCapacityRule.rule_date.is_(None)
                if rule_date is None
                else SlotCapacityRule.rule_date == rule_date,
                SlotCapacityRule.weekday.is_(None)
                if weekday is None
                else SlotCapacityRule.weekday == int(weekday),
                SlotCapacityRule.slot_label.is_(None)
                if label is None
                else SlotCapacityRule.slot_label == label,
            )
        )
    ).scalar_one_or_none()
    rule = existing or SlotCapacityRule(
        scope=scope,
        zone=zone,
        center_id=center_id,
        rule_date=rule_date,
        weekday=None if weekday is None else int(weekday),
        slot_label=label,
        created_by_id=actor_id,
    )
    rule.capacity = int(capacity)
    rule.note = (data.get("note") or "").strip()[:200] or None
    if existing is None:
        db.add(rule)
    await db.commit()
    await db.refresh(rule)
    return rule_out(rule)


async def delete_rule(db: AsyncSession, rule_id: uuid.UUID) -> None:
    result = await db.execute(delete(SlotCapacityRule).where(SlotCapacityRule.id == rule_id))
    if not result.rowcount:
        raise NotFoundError("Rule not found")
    await db.commit()


async def list_rules(
    db: AsyncSession,
    scope: str | None = None,
    zone: str | None = None,
    center_id: uuid.UUID | None = None,
) -> list[dict]:
    q = select(SlotCapacityRule)
    if scope:
        q = q.where(SlotCapacityRule.scope == scope)
    if zone:
        q = q.where(SlotCapacityRule.zone == zone)
    if center_id:
        q = q.where(SlotCapacityRule.center_id == center_id)
    q = q.order_by(
        SlotCapacityRule.rule_date.desc().nulls_last(),
        SlotCapacityRule.weekday.nulls_first(),
        SlotCapacityRule.slot_label.nulls_first(),
    )
    return [rule_out(r) for r in (await db.execute(q)).scalars()]


# ── Slot board (admin) ──────────────────────────────────────────────────────


def _rule_level(rule: SlotCapacityRule | None) -> str | None:
    if rule is None:
        return None
    base = "date" if rule.rule_date else ("weekday" if rule.weekday is not None else "every day")
    return f"{base}, {'this slot' if rule.slot_label else 'all slots'}"


async def home_board(db: AsyncSession, zone: str, day: date) -> dict:
    from app.services.collect import patients

    rules = await rules_for(db, "home", zone=zone)
    slots = []
    for label, start, end in patients.configured_slots():
        capacity, source, collectors = await patients.slot_capacity_detail(
            db, zone, day, label, start, end, rules
        )
        booked = await patients.booked_visits(db, zone, day, label)
        rule = pick_rule(rules, day, label)
        slots.append(
            {
                "label": label,
                "capacity": capacity,
                "booked": booked,
                "remaining": max(capacity - booked, 0),
                "source": source,
                "rule_id": rule.id if rule else None,
                "rule_level": _rule_level(rule),
                "collectors_on_shift": collectors,
            }
        )
    return {"scope": "home", "zone": zone, "date": day, "slots": slots}


async def centre_board(db: AsyncSession, center_id: uuid.UUID, day: date) -> dict:
    from app.services.booking_service import centre_slot_board

    rules = await rules_for(db, "centre", center_id=center_id)
    slots = []
    for s in await centre_slot_board(db, center_id, day):
        rule = pick_rule(rules, day, s["label"])
        slots.append(
            {
                "label": s["label"],
                "capacity": s["capacity"],
                "booked": s["booked"],
                "remaining": max(s["capacity"] - s["booked"], 0),
                "source": "rule" if rule else "default",
                "rule_id": rule.id if rule else None,
                "rule_level": _rule_level(rule),
                "past": s["unavailable_reason"] == "past",
            }
        )
    return {"scope": "centre", "center_id": center_id, "date": day, "slots": slots}
