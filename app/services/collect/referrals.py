"""Referral (partner) labs.

QXL onboards a partner lab and gives it a code. The lab's staff connect their
QXL app account to the lab with that code, then refer patients' samples to QXL:
each referral is an ordinary home visit (source "referral") billed to the lab
at its discount, so it flows through the existing dispatch, custody, lab and
report pipeline. Samples arrive one of two ways, chosen per order:

* ``pickup``  — a QXL collector picks the labelled tubes up at the lab; the
  order gets a normal collection job and appears on Dispatch.
* ``dropoff`` — the lab sends the tubes itself; there is no collector job and
  Lab Receiving registers each tube against the order when it arrives.

Referral orders have no patient account (``account_id`` is empty): the
connected lab members see them, and their reports, through the referral
endpoints only.
"""

from __future__ import annotations

import re
import secrets
import uuid
from datetime import date, datetime, timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.exceptions import NotFoundError, ValidationError
from app.core.roles import ROLE_PATIENT
from app.models.booking import Booking
from app.models.collect import (
    CollectEvent,
    HomeVisit,
    LabReport,
    ReferralLab,
    ReferralLabMember,
    ReportAccessLog,
    Specimen,
)
from app.models.user import User
from app.services.collect import patients, visits
from app.services.collect.common import (
    now_utc,
    record_event,
    today_ist,
    visit_code,
    visit_reference,
)
from app.services.collect.notify import notify_user
from app.services.collect.visits import ConflictError, address_line, load_visit

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no 0/O, 1/I
CODE_RE = re.compile(r"^[A-Z0-9][A-Z0-9-]{3,15}$")
PHONE_RE = re.compile(r"^[6-9]\d{9}$")
BARCODE_RE = re.compile(r"^[A-Za-z0-9\-]{6,40}$")
DROPOFF_ZONE = "referral"
DROPOFF_LABEL = "Lab drop-off"
MAX_CONNECT_FAILURES_PER_HOUR = 5
REFERRAL_MODES = ("pickup", "dropoff")


def new_code() -> str:
    return "RL-" + "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))


def lab_price_paise(price_rupees: int | float, discount_percent: float) -> int:
    gross = int(round(float(price_rupees) * 100))
    return int(round(gross * (100 - discount_percent) / 100))


def _clean(value: str | None, limit: int) -> str | None:
    text = (value or "").strip()
    return text[:limit] or None


def _phone(value: str | None) -> str | None:
    digits = re.sub(r"\D", "", value or "")
    if digits.startswith("91") and len(digits) == 12:
        digits = digits[2:]
    return digits or None


# ── Admin: onboarding & management ──────────────────────────────────────────


def lab_row(lab: ReferralLab, stats: dict | None = None) -> dict:
    stats = stats or {}
    return {
        "id": lab.id,
        "name": lab.name,
        "code": lab.code,
        "contact_name": lab.contact_name,
        "phone": lab.phone,
        "email": lab.email,
        "house": lab.house,
        "street": lab.street,
        "locality": lab.locality,
        "city": lab.city,
        "pincode": lab.pincode,
        "landmark": lab.landmark,
        "lat": lab.lat,
        "lng": lab.lng,
        "discount_percent": lab.discount_percent,
        "is_active": lab.is_active,
        "notes": lab.notes,
        "created_at": lab.created_at,
        "members": stats.get("members", 0),
        "orders_this_month": stats.get("orders", 0),
        "billed_this_month_paise": stats.get("billed", 0),
    }


def _month_bounds(month: str | None) -> tuple[date, date]:
    """``YYYY-MM`` (default: this month in IST) → first and last day."""
    if month:
        try:
            first = datetime.strptime(month, "%Y-%m").date()
        except ValueError as exc:
            raise ValidationError("Month must look like 2026-12.") from exc
    else:
        first = today_ist().replace(day=1)
    nxt = (first.replace(day=28) + timedelta(days=4)).replace(day=1)
    return first, nxt - timedelta(days=1)


async def _lab_stats(db: AsyncSession, lab_ids: list[uuid.UUID], month: str | None) -> dict:
    if not lab_ids:
        return {}
    # Billed by service month: the pickup or drop-off date.
    first, last = _month_bounds(month)
    members = dict(
        (
            await db.execute(
                select(ReferralLabMember.lab_id, func.count())
                .where(ReferralLabMember.lab_id.in_(lab_ids))
                .group_by(ReferralLabMember.lab_id)
            )
        ).all()
    )
    orders = (
        await db.execute(
            select(
                HomeVisit.referral_lab_id,
                func.count(HomeVisit.id),
                func.coalesce(func.sum(HomeVisit.items_total_paise), 0),
            )
            .where(
                HomeVisit.referral_lab_id.in_(lab_ids),
                HomeVisit.status != "cancelled",
                HomeVisit.slot_date >= first,
                HomeVisit.slot_date <= last,
            )
            .group_by(HomeVisit.referral_lab_id)
        )
    ).all()
    out: dict = {i: {"members": members.get(i, 0)} for i in lab_ids}
    for lab_id, count, billed in orders:
        out[lab_id].update(orders=count, billed=int(billed))
    return out


async def list_labs(db: AsyncSession, q: str | None = None) -> list[dict]:
    query = select(ReferralLab).order_by(ReferralLab.is_active.desc(), ReferralLab.name)
    if q and q.strip():
        like = f"%{q.strip()}%"
        query = query.where(
            or_(
                ReferralLab.name.ilike(like),
                ReferralLab.code.ilike(like),
                ReferralLab.locality.ilike(like),
            )
        )
    labs = list((await db.execute(query)).scalars())
    stats = await _lab_stats(db, [lab.id for lab in labs], None)
    return [lab_row(lab, stats.get(lab.id)) for lab in labs]


async def get_lab(db: AsyncSession, lab_id: uuid.UUID) -> ReferralLab:
    lab = await db.get(ReferralLab, lab_id)
    if lab is None:
        raise NotFoundError("Referral lab not found")
    return lab


async def _code_taken(db: AsyncSession, code: str, exclude: uuid.UUID | None = None) -> bool:
    query = select(ReferralLab.id).where(func.upper(ReferralLab.code) == code.upper())
    if exclude is not None:
        query = query.where(ReferralLab.id != exclude)
    return (await db.execute(query)).first() is not None


async def _unique_code(db: AsyncSession) -> str:
    for _ in range(20):
        code = new_code()
        if not await _code_taken(db, code):
            return code
    raise ConflictError("Couldn't generate a unique code. Try again.")


def _apply_lab_fields(lab: ReferralLab, data: dict, *, creating: bool) -> None:
    def has(key: str) -> bool:
        return creating or key in data

    if has("name"):
        name = (data.get("name") or "").strip()
        if not 2 <= len(name) <= 160:
            raise ValidationError("Enter the lab's name.")
        lab.name = name
    if has("house"):
        house = (data.get("house") or "").strip()
        if not house:
            raise ValidationError("Enter the lab's building / street address.")
        lab.house = house[:200]
    if has("locality"):
        locality = (data.get("locality") or "").strip()
        if not locality:
            raise ValidationError("Enter the lab's locality.")
        lab.locality = locality[:120]
    if has("pincode"):
        pincode = (data.get("pincode") or "").strip()
        if len(pincode) != 6 or not pincode.isdigit():
            raise ValidationError("Enter a valid 6-digit PIN code.")
        lab.pincode = pincode
    if has("phone"):
        phone = _phone(data.get("phone"))
        if phone and not PHONE_RE.match(phone):
            raise ValidationError("Enter a valid 10-digit mobile number for the lab.")
        lab.phone = phone
    if has("email"):
        email = _clean(data.get("email"), 254)
        if email and ("@" not in email or "." not in email.split("@")[-1]):
            raise ValidationError("Enter a valid email address.")
        lab.email = email.lower() if email else None
    if has("discount_percent"):
        try:
            discount = float(data.get("discount_percent") or 0)
        except (TypeError, ValueError) as exc:
            raise ValidationError("Discount must be a number.") from exc
        if not 0 <= discount <= 90:
            raise ValidationError("Discount must be between 0 and 90%.")
        lab.discount_percent = round(discount, 2)
    for key, limit in (
        ("contact_name", 120),
        ("street", 200),
        ("landmark", 200),
        ("notes", 2000),
    ):
        if has(key):
            setattr(lab, key, _clean(data.get(key), limit))
    if has("city"):
        lab.city = _clean(data.get("city"), 60) or "Bengaluru"
    if has("lat") or has("lng"):
        lat, lng = data.get("lat"), data.get("lng")
        if (lat is None) != (lng is None):
            raise ValidationError("Map location needs both latitude and longitude.")
        if lat is not None and not (-90 <= lat <= 90 and -180 <= lng <= 180):
            raise ValidationError("Invalid map location.")
        lab.lat, lab.lng = lat, lng


async def _set_code(db: AsyncSession, lab: ReferralLab, raw: str | None) -> None:
    code = (raw or "").strip().upper()
    if not code:
        lab.code = await _unique_code(db)
        return
    if not CODE_RE.match(code):
        raise ValidationError(
            "Codes are 4–16 letters, digits or dashes, starting with a letter or digit."
        )
    if await _code_taken(db, code, exclude=lab.id):
        raise ConflictError("Another lab already uses that code.")
    lab.code = code


async def create_lab(db: AsyncSession, actor: User, data: dict) -> ReferralLab:
    lab = ReferralLab(id=uuid.uuid4(), created_by_id=actor.id, is_active=True)
    _apply_lab_fields(lab, data, creating=True)
    await _set_code(db, lab, data.get("code"))
    db.add(lab)
    await record_event(
        db,
        entity_type="referral_lab",
        entity_id=lab.id,
        event="referral_lab_created",
        actor=actor,
        details={"name": lab.name, "code": lab.code, "discount_percent": lab.discount_percent},
    )
    await db.commit()
    await db.refresh(lab)
    return lab


async def update_lab(
    db: AsyncSession, actor: User, lab_id: uuid.UUID, data: dict
) -> ReferralLab:
    lab = await get_lab(db, lab_id)
    before = {"discount_percent": lab.discount_percent, "is_active": lab.is_active}
    _apply_lab_fields(lab, data, creating=False)
    if "code" in data:
        await _set_code(db, lab, data.get("code"))
    if "is_active" in data and data["is_active"] is not None:
        lab.is_active = bool(data["is_active"])
    await record_event(
        db,
        entity_type="referral_lab",
        entity_id=lab.id,
        event="referral_lab_updated",
        actor=actor,
        details={
            "fields": sorted(k for k in data if k != "notes"),
            "before": before,
            "after": {"discount_percent": lab.discount_percent, "is_active": lab.is_active},
        },
    )
    await db.commit()
    await db.refresh(lab)
    return lab


async def regenerate_code(db: AsyncSession, actor: User, lab_id: uuid.UUID) -> ReferralLab:
    """New code for new connections; staff already connected stay connected."""
    lab = await get_lab(db, lab_id)
    old = lab.code
    lab.code = await _unique_code(db)
    await record_event(
        db,
        entity_type="referral_lab",
        entity_id=lab.id,
        event="referral_code_changed",
        actor=actor,
        details={"old": old, "new": lab.code},
    )
    await db.commit()
    await db.refresh(lab)
    return lab


async def list_members(db: AsyncSession, lab_id: uuid.UUID) -> list[dict]:
    await get_lab(db, lab_id)
    rows = (
        await db.execute(
            select(ReferralLabMember, User)
            .join(User, User.id == ReferralLabMember.user_id)
            .where(ReferralLabMember.lab_id == lab_id)
            .order_by(ReferralLabMember.connected_at)
        )
    ).all()
    return [
        {
            "user_id": u.id,
            "name": u.name,
            "phone": u.phone,
            "email": u.email,
            "connected_at": m.connected_at,
        }
        for m, u in rows
    ]


async def remove_member(
    db: AsyncSession, actor: User, lab_id: uuid.UUID, user_id: uuid.UUID
) -> None:
    member = (
        await db.execute(
            select(ReferralLabMember).where(
                ReferralLabMember.lab_id == lab_id, ReferralLabMember.user_id == user_id
            )
        )
    ).scalar_one_or_none()
    if member is None:
        raise NotFoundError("That account isn't connected to this lab.")
    await db.delete(member)
    await record_event(
        db,
        entity_type="referral_lab",
        entity_id=lab_id,
        event="referral_member_removed",
        actor=actor,
        details={"user_id": str(user_id)},
    )
    await notify_user(
        db,
        user_id,
        kind="referral_disconnected",
        title="Referral lab access removed",
        body="QXL removed your account from your referral lab. Contact QXL if this is a mistake.",
    )
    await db.commit()


def order_row(visit: HomeVisit, lab_name: str | None = None) -> dict:
    live = [b for b in visit.bookings if b.status != "cancelled"]
    return {
        "id": visit.id,
        "reference": visit.reference,
        "status": visit.status,
        "mode": visit.referral_mode,
        "lab_id": visit.referral_lab_id,
        "lab_name": lab_name,
        "patient_name": visit.patient_name,
        "patient_phone": visit.patient_phone,
        "lab_patient_ref": visit.lab_patient_ref,
        "slot_date": visit.slot_date,
        "slot_label": visit.slot_label,
        "tests": [b.test_name for b in live],
        "lab_statuses": [b.lab_status for b in live],
        "billed_paise": visit.items_total_paise,
        "created_at": visit.created_at,
    }


async def lab_orders(
    db: AsyncSession, lab_id: uuid.UUID, month: str | None
) -> dict:
    lab = await get_lab(db, lab_id)
    first, last = _month_bounds(month)
    rows = list(
        (
            await db.execute(
                select(HomeVisit)
                .where(
                    HomeVisit.referral_lab_id == lab.id,
                    HomeVisit.slot_date >= first,
                    HomeVisit.slot_date <= last,
                )
                .options(selectinload(HomeVisit.bookings))
                .order_by(HomeVisit.slot_date.desc(), HomeVisit.created_at.desc())
            )
        ).scalars()
    )
    live = [v for v in rows if v.status != "cancelled"]
    gross = sum(v.referral_catalogue_paise or v.items_total_paise for v in live)
    billed = sum(v.items_total_paise for v in live)
    return {
        "lab": lab_row(lab),
        "month": f"{first:%Y-%m}",
        "orders": [order_row(v, lab.name) for v in rows],
        "summary": {
            "orders": len(live),
            "tests": sum(len([b for b in v.bookings if b.status != "cancelled"]) for v in live),
            "catalogue_paise": gross,
            "billed_paise": billed,
            "discount_paise": max(gross - billed, 0),
        },
    }


async def billing_summary(db: AsyncSession, month: str | None) -> dict:
    first, last = _month_bounds(month)
    labs = list((await db.execute(select(ReferralLab).order_by(ReferralLab.name))).scalars())
    stats = await _lab_stats(db, [lab.id for lab in labs], f"{first:%Y-%m}")
    rows = [
        {
            "lab_id": lab.id,
            "name": lab.name,
            "code": lab.code,
            "discount_percent": lab.discount_percent,
            "orders": stats.get(lab.id, {}).get("orders", 0),
            "billed_paise": stats.get(lab.id, {}).get("billed", 0),
        }
        for lab in labs
    ]
    return {
        "month": f"{first:%Y-%m}",
        "labs": rows,
        "total_billed_paise": sum(r["billed_paise"] for r in rows),
        "total_orders": sum(r["orders"] for r in rows),
    }


# ── App: connecting a lab ───────────────────────────────────────────────────


async def search_labs(db: AsyncSession, q: str) -> list[dict]:
    """Active labs by name, for the picker. Never returns codes or contacts."""
    term = (q or "").strip()
    if len(term) < 2:
        return []
    like = f"%{term}%"
    rows = (
        await db.execute(
            select(ReferralLab)
            .where(ReferralLab.is_active.is_(True), ReferralLab.name.ilike(like))
            .order_by(
                # Names that start with the term first.
                ReferralLab.name.ilike(f"{term}%").desc(),
                ReferralLab.name,
            )
            .limit(10)
        )
    ).scalars()
    return [
        {"id": lab.id, "name": lab.name, "locality": lab.locality, "city": lab.city}
        for lab in rows
    ]


async def membership(db: AsyncSession, user: User) -> tuple[ReferralLabMember, ReferralLab] | None:
    row = (
        await db.execute(
            select(ReferralLabMember, ReferralLab)
            .join(ReferralLab, ReferralLab.id == ReferralLabMember.lab_id)
            .where(ReferralLabMember.user_id == user.id)
        )
    ).first()
    return (row[0], row[1]) if row else None


async def require_lab(db: AsyncSession, user: User) -> ReferralLab:
    found = await membership(db, user)
    if found is None:
        raise ConflictError("Connect your referral lab first.")
    lab = found[1]
    if not lab.is_active:
        raise ConflictError("Your referral lab is paused. Contact QXL.")
    return lab


def connection_view(member: ReferralLabMember | None, lab: ReferralLab | None) -> dict:
    if member is None or lab is None:
        return {"connected": False}
    return {
        "connected": True,
        "connected_at": member.connected_at,
        "lab": {
            "id": lab.id,
            "name": lab.name,
            "locality": lab.locality,
            "city": lab.city,
            "address": ", ".join(
                p for p in (lab.house, lab.street, lab.locality, lab.city, lab.pincode) if p
            ),
            "discount_percent": lab.discount_percent,
            "is_active": lab.is_active,
        },
    }


async def my_connection(db: AsyncSession, user: User) -> dict:
    found = await membership(db, user)
    return connection_view(*found) if found else {"connected": False}


async def _recent_failures(db: AsyncSession, user: User) -> int:
    return (
        await db.scalar(
            select(func.count())
            .select_from(CollectEvent)
            .where(
                CollectEvent.entity_type == "referral_lab",
                CollectEvent.event == "referral_connect_failed",
                CollectEvent.actor_id == user.id,
                CollectEvent.at >= now_utc() - timedelta(hours=1),
            )
        )
    ) or 0


async def connect(db: AsyncSession, user: User, lab_id: uuid.UUID, code: str) -> dict:
    if user.role != ROLE_PATIENT:
        raise ValidationError("Only QXL app user accounts can connect to a referral lab.")
    if await _recent_failures(db, user) >= MAX_CONNECT_FAILURES_PER_HOUR:
        raise ConflictError("Too many incorrect codes. Try again in an hour or contact QXL.")
    existing = await membership(db, user)
    lab = await db.get(ReferralLab, lab_id)
    given = (code or "").strip().upper()
    ok = (
        lab is not None
        and lab.is_active
        and bool(given)
        and secrets.compare_digest(given.encode(), lab.code.upper().encode())
    )
    if not ok:
        await record_event(
            db,
            entity_type="referral_lab",
            entity_id=lab_id,
            event="referral_connect_failed",
            actor=user,
        )
        await db.commit()
        raise ValidationError("That code doesn't match the lab you picked. Check it and try again.")
    if existing is not None:
        member, current = existing
        if current.id == lab.id:
            return connection_view(member, current)
        raise ConflictError(
            f"Your account is connected to {current.name}. Disconnect it first."
        )
    member = ReferralLabMember(lab_id=lab.id, user_id=user.id)
    db.add(member)
    await record_event(
        db,
        entity_type="referral_lab",
        entity_id=lab.id,
        event="referral_member_connected",
        actor=user,
    )
    await notify_user(
        db,
        user.id,
        kind="referral_connected",
        title="Connected to Partner Lab",
        body=f"You can now refer patients from {lab.name} to QXL.",
    )
    await db.commit()
    await db.refresh(member)
    return connection_view(member, lab)


async def disconnect(db: AsyncSession, user: User) -> None:
    found = await membership(db, user)
    if found is None:
        return
    member, lab = found
    await db.delete(member)
    await record_event(
        db,
        entity_type="referral_lab",
        entity_id=lab.id,
        event="referral_member_left",
        actor=user,
    )
    await db.commit()


# ── App: referral orders ────────────────────────────────────────────────────


async def quote(db: AsyncSession, user: User, items: list[dict]) -> dict:
    lab = await require_lab(db, user)
    resolved = await visits._resolve_items(db, items)
    rows = [
        {
            "kind": kind,
            "id": row.id,
            "name": row.name,
            "catalogue_paise": int(round(float(row.price) * 100)),
            "lab_paise": lab_price_paise(row.price, lab.discount_percent),
        }
        for kind, row in resolved
    ]
    return {
        "items": rows,
        "discount_percent": lab.discount_percent,
        "catalogue_paise": sum(r["catalogue_paise"] for r in rows),
        "total_paise": sum(r["lab_paise"] for r in rows),
    }


async def pickup_slots(db: AsyncSession, user: User, day: date) -> dict:
    lab = await require_lab(db, user)
    return await patients.visit_slots(db, day, lab.pincode, lab.lat, lab.lng)


def _validate_patient(data: dict) -> dict:
    name = (data.get("name") or "").strip()
    if not 2 <= len(name) <= 120:
        raise ValidationError("Enter the patient's full name.")
    phone = _phone(data.get("phone"))
    if not phone or not PHONE_RE.match(phone):
        raise ValidationError("Enter the patient's 10-digit mobile number.")
    dob = data.get("date_of_birth")
    if dob is not None:
        if dob > today_ist():
            raise ValidationError("Date of birth can't be in the future.")
        if dob < today_ist().replace(year=today_ist().year - 125):
            raise ValidationError("Please check the date of birth.")
    gender = (data.get("gender") or "").strip().lower() or None
    if gender and gender not in ("male", "female", "other"):
        raise ValidationError("Gender must be male, female or other.")
    return {
        "name": name,
        "phone": phone,
        "date_of_birth": dob,
        "gender": gender,
        "lab_patient_ref": _clean(data.get("lab_patient_ref"), 60),
    }


async def create_order(
    db: AsyncSession, user: User, data: dict, idempotency_key: str | None
) -> HomeVisit:
    lab = await require_lab(db, user)
    key = (idempotency_key or "").strip()[:80] or None
    if key:
        existing = (
            await db.execute(
                select(HomeVisit.id).where(
                    HomeVisit.referred_by_id == user.id,
                    HomeVisit.source == "referral",
                    HomeVisit.idempotency_key == key,
                )
            )
        ).scalar_one_or_none()
        if existing is not None:
            return await load_visit(db, existing)
    if not data.get("consent_accepted"):
        raise ValidationError(
            "Confirm the patient agreed to have their samples tested at QXL."
        )
    patient = _validate_patient(data.get("patient") or {})
    mode = data.get("mode")
    if mode not in REFERRAL_MODES:
        raise ValidationError("Choose QXL pickup or lab drop-off.")
    resolved = await visits._resolve_items(db, data.get("items") or [])
    day: date = data.get("slot_date") or today_ist()
    if mode == "pickup":
        area = await patients.service_area_for(db, lab.pincode, lab.lat, lab.lng)
        if area is None:
            raise ValidationError(
                "QXL doesn't pick up from your lab's area yet. Choose drop-off instead."
            )
        zone = area.zone
        slot_label = await visits._validate_slot(db, zone, day, data.get("slot_label") or "")
    else:
        if day < today_ist() or day > today_ist() + timedelta(
            days=settings.HOME_VISIT_BOOKING_DAYS
        ):
            raise ValidationError("Choose a drop-off date within the booking window.")
        zone, slot_label = DROPOFF_ZONE, DROPOFF_LABEL

    prices = [lab_price_paise(row.price, lab.discount_percent) for _, row in resolved]
    notes = _clean(data.get("notes"), 1000)
    visit = HomeVisit(
        reference=visit_reference(),
        account_id=None,
        profile_id=None,
        idempotency_key=key,
        source="referral",
        status="confirmed",
        payment_mode="lab_billed",
        patient_name=patient["name"],
        patient_dob=patient["date_of_birth"],
        patient_gender=patient["gender"],
        patient_phone=patient["phone"],
        visit_code=visit_code(),
        house=lab.house,
        street=lab.street,
        locality=lab.locality,
        city=lab.city or "Bengaluru",
        pincode=lab.pincode,
        landmark=lab.landmark,
        address_instructions=f"Referral pickup at {lab.name}" if mode == "pickup" else None,
        lat=lab.lat,
        lng=lab.lng,
        zone=zone,
        slot_date=day,
        slot_label=slot_label,
        items_total_paise=sum(prices),
        referral_catalogue_paise=sum(int(round(float(row.price) * 100)) for _, row in resolved),
        collection_fee_paise=0,
        consent_version=settings.CONSENT_VERSION,
        consent_accepted_at=now_utc(),
        notes=notes,
        referral_lab_id=lab.id,
        referral_mode=mode,
        referred_by_id=user.id,
        lab_patient_ref=patient["lab_patient_ref"],
    )
    db.add(visit)
    await db.flush()
    age = visits._age_on(patient["date_of_birth"], day)
    line = address_line(visit)
    for (kind, row), price in zip(resolved, prices, strict=True):
        db.add(
            Booking(
                user_id=None,
                visit_id=visit.id,
                profile_id=None,
                patient_name=patient["name"],
                patient_phone=patient["phone"],
                patient_email=None,
                patient_age=age,
                patient_gender=(patient["gender"] or "")[:8] or None,
                test_name=row.name,
                test_id=row.id if kind == "test" else None,
                package_id=row.id if kind == "package" else None,
                collection_type="home",
                collection_address=line,
                preferred_date=day.isoformat(),
                preferred_time=slot_label,
                notes=f"Referred by {lab.name}" + (f". {notes}" if notes else ""),
                amount_paise=price,
                payment_status="lab_billed",
                status="confirmed",
            )
        )
    if mode == "pickup":
        await visits._open_job(db, visit, actor=user)
    await record_event(
        db,
        entity_type="visit",
        entity_id=visit.id,
        visit_id=visit.id,
        event="referral_booked",
        to_status=visit.status,
        actor=user,
        details={
            "lab": lab.name,
            "lab_id": str(lab.id),
            "mode": mode,
            "items": len(resolved),
            "discount_percent": lab.discount_percent,
        },
        patient_visible=True,
    )
    await notify_user(
        db,
        user.id,
        kind="referral_booked",
        title="Referral sent to QXL",
        body=(
            f"{visit.reference} for {patient['name']}: "
            + (
                f"pickup {day:%d %b}, {slot_label}."
                if mode == "pickup"
                else f"send the samples to QXL by {day:%d %b}."
            )
        ),
        data={"referral_id": visit.id},
    )
    await db.commit()
    return await load_visit(db, visit.id)


async def _lab_visit(db: AsyncSession, user: User, visit_id: uuid.UUID) -> HomeVisit:
    lab = await require_lab(db, user)
    visit = await load_visit(db, visit_id)
    if visit.referral_lab_id != lab.id:
        raise NotFoundError("Referral not found")
    return visit


async def list_orders(
    db: AsyncSession,
    user: User,
    *,
    q: str | None = None,
    limit: int = 30,
    offset: int = 0,
) -> dict:
    lab = await require_lab(db, user)
    query = select(HomeVisit).where(HomeVisit.referral_lab_id == lab.id)
    if q and q.strip():
        like = f"%{q.strip()}%"
        query = query.where(
            or_(
                HomeVisit.patient_name.ilike(like),
                HomeVisit.patient_phone.ilike(like),
                HomeVisit.reference.ilike(like),
                HomeVisit.lab_patient_ref.ilike(like),
            )
        )
    total = (await db.scalar(select(func.count()).select_from(query.subquery()))) or 0
    rows = list(
        (
            await db.execute(
                query.options(selectinload(HomeVisit.bookings), selectinload(HomeVisit.jobs))
                .order_by(HomeVisit.created_at.desc())
                .limit(min(max(limit, 1), 50))
                .offset(max(offset, 0))
            )
        ).scalars()
    )
    released = await _released_counts(db, [v.id for v in rows])
    items = []
    for v in rows:
        row = order_row(v, lab.name)
        row["reports"] = released.get(v.id, 0)
        row["stage"] = await _stage(db, v)
        items.append(row)
    return {"items": items, "count": total}


async def _released_counts(db: AsyncSession, visit_ids: list[uuid.UUID]) -> dict:
    if not visit_ids:
        return {}
    return dict(
        (
            await db.execute(
                select(LabReport.visit_id, func.count())
                .where(LabReport.visit_id.in_(visit_ids), LabReport.status == "released")
                .group_by(LabReport.visit_id)
            )
        ).all()
    )


async def _stage(db: AsyncSession, visit: HomeVisit) -> str:
    specimens = list(
        (await db.execute(select(Specimen).where(Specimen.visit_id == visit.id))).scalars()
    )
    reports = list(
        (
            await db.execute(
                select(LabReport).where(
                    LabReport.visit_id == visit.id,
                    LabReport.status.in_(("released", "superseded")),
                )
            )
        ).scalars()
    )
    stage = visits.patient_stage(visit, specimens, reports)
    if visit.referral_mode == "dropoff" and stage == "awaiting_assignment":
        return "awaiting_dropoff"
    return stage


async def order_detail(db: AsyncSession, user: User, visit_id: uuid.UUID) -> dict:
    visit = await _lab_visit(db, user, visit_id)
    detail = await visits.visit_detail(db, visit, for_patient=True)
    detail["stage"] = await _stage(db, visit)
    detail["visit_code"] = None
    detail["can_cancel"] = await _can_cancel(db, visit)
    detail["can_reschedule"] = False
    detail["referral"] = await referral_tag(db, visit)
    # The lab labelled the tubes, so it may see its own barcodes.
    specimens = list(
        (
            await db.execute(
                select(Specimen)
                .where(Specimen.visit_id == visit.id)
                .order_by(Specimen.collected_at)
            )
        ).scalars()
    )
    for row, s in zip(detail["specimens"], specimens, strict=False):
        row["barcode"] = s.barcode
    return detail


async def _can_cancel(db: AsyncSession, visit: HomeVisit) -> bool:
    if visit.status != "confirmed":
        return False
    has_tubes = await db.scalar(
        select(func.count()).select_from(Specimen).where(Specimen.visit_id == visit.id)
    )
    if has_tubes:
        return False
    job = visits.active_job(visit)
    return job is None or job.status in ("unassigned", "assigned", "acknowledged")


async def cancel_order(
    db: AsyncSession, user: User, visit_id: uuid.UUID, reason: str | None
) -> HomeVisit:
    visit = await _lab_visit(db, user, visit_id)
    if not await _can_cancel(db, visit):
        raise ConflictError("This referral can't be cancelled now. Contact QXL.")
    visit.status = "cancelled"
    for b in visit.bookings:
        if b.status != "cancelled":
            b.status = "cancelled"
    job = visits.active_job(visit)
    if job is not None and job.status in ("unassigned", "assigned", "acknowledged"):
        job.status = "cancelled"
    await record_event(
        db,
        entity_type="visit",
        entity_id=visit.id,
        visit_id=visit.id,
        event="cancelled",
        from_status="confirmed",
        to_status="cancelled",
        actor=user,
        details={"reason": _clean(reason, 300), "by": "referral_lab"},
        patient_visible=True,
    )
    await db.commit()
    return await load_visit(db, visit.id)


async def lab_reports(db: AsyncSession, user: User) -> list[dict]:
    lab = await require_lab(db, user)
    rows = (
        await db.execute(
            select(LabReport, HomeVisit)
            .join(HomeVisit, HomeVisit.id == LabReport.visit_id)
            .where(
                HomeVisit.referral_lab_id == lab.id,
                LabReport.status.in_(("released", "superseded")),
            )
            .order_by(LabReport.released_at.desc())
            .limit(200)
        )
    ).all()
    return [
        {
            "id": r.id,
            "reference": r.reference,
            "visit_id": r.visit_id,
            "visit_reference": v.reference,
            "title": r.title,
            "version": r.version,
            "is_partial": r.is_partial,
            "status": r.status,
            "released_at": r.released_at,
            "patient_name": v.patient_name,
            "lab_patient_ref": v.lab_patient_ref,
            "amendment_note": r.amendment_note,
        }
        for r, v in rows
    ]


async def report_access(
    db: AsyncSession, user: User, report_id: uuid.UUID, ip: str | None
) -> dict:
    from app.services.storage_service import storage_service

    lab = await require_lab(db, user)
    report = await db.get(LabReport, report_id)
    visit = await db.get(HomeVisit, report.visit_id) if report and report.visit_id else None
    if report is None or visit is None or visit.referral_lab_id != lab.id:
        raise NotFoundError("Report not found")
    if report.status != "released":
        raise ConflictError("This version has been replaced. Open the latest report instead.")
    url = storage_service.signed_url(report.file_path, expires_in=settings.REPORT_LINK_TTL_SECONDS)
    db.add(
        ReportAccessLog(report_id=report.id, user_id=user.id, channel="referral", ip_address=ip)
    )
    await record_event(
        db,
        entity_type="report",
        entity_id=report.id,
        visit_id=report.visit_id,
        event="accessed",
        actor=user,
        details={"channel": "referral", "lab_id": str(lab.id)},
    )
    await db.commit()
    return {"url": url, "expires_in": settings.REPORT_LINK_TTL_SECONDS}


async def notify_report_released(db: AsyncSession, visit: HomeVisit, title: str) -> None:
    """Tell everyone connected to the referring lab (caller commits)."""
    if visit.referral_lab_id is None:
        return
    members = (
        await db.execute(
            select(ReferralLabMember.user_id).where(
                ReferralLabMember.lab_id == visit.referral_lab_id
            )
        )
    ).scalars()
    for user_id in members:
        await notify_user(
            db,
            user_id,
            kind="referral_report_ready",
            title=title,
            body=f"{visit.reference} · {visit.patient_name}: open Referrals in the QXL app.",
            data={"referral_id": visit.id},
        )


async def notify_resample(db: AsyncSession, visit: HomeVisit, reason: str | None) -> None:
    """A drop-off tube was rejected: the lab must send a fresh one (caller commits)."""
    members = (
        await db.execute(
            select(ReferralLabMember.user_id).where(
                ReferralLabMember.lab_id == visit.referral_lab_id
            )
        )
    ).scalars()
    for user_id in members:
        await notify_user(
            db,
            user_id,
            kind="referral_resample",
            title="A new sample is needed",
            body=(
                f"{visit.reference} · {visit.patient_name}: "
                f"{reason or 'the lab could not use the sample'}. Please send a fresh sample."
            ),
            data={"referral_id": visit.id},
        )


# ── Ops: tags for dispatch, and drop-off receiving ──────────────────────────


async def lab_names(db: AsyncSession, lab_ids: set[uuid.UUID]) -> dict[uuid.UUID, str]:
    if not lab_ids:
        return {}
    return dict(
        (
            await db.execute(
                select(ReferralLab.id, ReferralLab.name).where(ReferralLab.id.in_(lab_ids))
            )
        ).all()
    )


async def referral_tag(db: AsyncSession, visit: HomeVisit) -> dict | None:
    if visit.referral_lab_id is None:
        return None
    lab = await db.get(ReferralLab, visit.referral_lab_id)
    return {
        "lab_id": visit.referral_lab_id,
        "lab_name": lab.name if lab else None,
        "lab_phone": lab.phone if lab else None,
        "contact_name": lab.contact_name if lab else None,
        "mode": visit.referral_mode,
        "lab_patient_ref": visit.lab_patient_ref,
    }


async def pending_dropoffs(db: AsyncSession, q: str | None = None) -> list[dict]:
    """Drop-off referrals whose tubes haven't all been registered at the lab."""
    query = (
        select(HomeVisit)
        .where(
            HomeVisit.referral_mode == "dropoff",
            HomeVisit.status == "confirmed",
        )
        .options(selectinload(HomeVisit.bookings))
        .order_by(HomeVisit.slot_date, HomeVisit.created_at)
        .limit(200)
    )
    if q and q.strip():
        like = f"%{q.strip()}%"
        query = query.where(
            or_(
                HomeVisit.reference.ilike(like),
                HomeVisit.patient_name.ilike(like),
                HomeVisit.lab_patient_ref.ilike(like),
            )
        )
    rows = list((await db.execute(query)).scalars())
    names = await lab_names(db, {v.referral_lab_id for v in rows if v.referral_lab_id})
    tubes: dict[uuid.UUID, list[Specimen]] = {}
    if rows:
        for s in (
            await db.execute(select(Specimen).where(Specimen.visit_id.in_([v.id for v in rows])))
        ).scalars():
            tubes.setdefault(s.visit_id, []).append(s)
    return [
        {
            **order_row(v, names.get(v.referral_lab_id)),
            "patient_dob": v.patient_dob,
            "patient_gender": v.patient_gender,
            "notes": v.notes,
            "bookings": [
                {"booking_id": b.id, "name": b.test_name, "lab_status": b.lab_status}
                for b in v.bookings
                if b.status != "cancelled"
            ],
            "tubes": [
                {
                    "barcode": s.barcode,
                    "container_type": s.container_type,
                    "booking_ids": s.booking_ids,
                    "status": s.status,
                }
                for s in tubes.get(v.id, [])
            ],
        }
        for v in rows
    ]


async def register_dropoff_tubes(
    db: AsyncSession, actor: User, visit_id: uuid.UUID, tubes: list[dict]
) -> dict:
    """Lab Receiving scans in tubes a referral lab sent itself. Each tube is
    received on registration; accept/reject then works as for any specimen."""
    visit = await load_visit(db, visit_id)
    if visit.referral_mode != "dropoff":
        raise ValidationError("Only lab drop-off referrals are registered here.")
    if visit.status == "cancelled":
        raise ConflictError("This referral was cancelled.")
    if not tubes:
        raise ValidationError("Scan at least one tube.")
    live = {str(b.id): b for b in visit.bookings if b.status != "cancelled"}
    now = now_utc()
    created: list[str] = []
    seen: set[str] = set()
    for tube in tubes:
        barcode = (tube.get("barcode") or "").strip().upper()
        if not BARCODE_RE.match(barcode):
            raise ValidationError(f"'{barcode or 'blank'}' isn't a valid tube label.")
        if barcode in seen:
            raise ValidationError(f"{barcode} is scanned twice.")
        seen.add(barcode)
        if (
            await db.execute(select(Specimen.id).where(Specimen.barcode == barcode))
        ).first() is not None:
            raise ConflictError(f"{barcode} is already linked to another specimen.")
        booking_ids = [str(x) for x in (tube.get("booking_ids") or [])]
        if not booking_ids or not set(booking_ids) <= set(live):
            raise ValidationError(f"Pick the tests in tube {barcode}.")
        container = (tube.get("container_type") or "").strip()
        if not container:
            raise ValidationError(f"Choose the container type for {barcode}.")
        specimen = Specimen(
            barcode=barcode,
            visit_id=visit.id,
            job_id=None,
            booking_ids=booking_ids,
            container_type=container[:40],
            sample_type=_clean(tube.get("sample_type"), 60),
            collected_at=tube.get("collected_at") or now,
            collected_by_id=None,
            custodian_id=actor.id,
            received_at=now,
            received_by_id=actor.id,
            observations=_clean(tube.get("observations"), 500),
            status="received",
        )
        db.add(specimen)
        await db.flush()
        for bid in booking_ids:
            b = live[bid]
            if b.lab_status == "not_received":
                b.lab_status = "received"
            if b.status in ("pending", "confirmed"):
                b.status = "sample_collected"
        await record_event(
            db,
            entity_type="specimen",
            entity_id=specimen.id,
            visit_id=visit.id,
            event="lab_received",
            to_status="received",
            actor=actor,
            details={"barcode": barcode, "referral_dropoff": True, "tests": len(booking_ids)},
            patient_visible=True,
        )
        created.append(barcode)
    all_tubes = list(
        (await db.execute(select(Specimen).where(Specimen.visit_id == visit.id))).scalars()
    )
    covered = {bid for s in all_tubes for bid in s.booking_ids}
    if set(live) <= covered:
        visit.status = "completed"
        await record_event(
            db,
            entity_type="visit",
            entity_id=visit.id,
            visit_id=visit.id,
            event="referral_samples_received",
            from_status="confirmed",
            to_status="completed",
            actor=actor,
            patient_visible=True,
        )
    await db.commit()
    return {
        "registered": created,
        "complete": visit.status == "completed",
        "missing_tests": [b.test_name for bid, b in live.items() if bid not in covered],
    }
