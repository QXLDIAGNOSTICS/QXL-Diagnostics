"""Website home-collection bookings -> QXL Collect visits.

The website (/book) saves one ``Booking`` per test with a free-text address.
Dispatch works on ``HomeVisit`` rows, so every website home booking is put
under a visit here: the tests of one checkout share one visit, which then
shows in Dispatch for a collector to be assigned.

- Pay on collection: the visit is confirmed and queued for dispatch at once.
- Pay online: the visit waits for payment; ``visits.on_bookings_paid``
  confirms and queues it when the payment is verified.

The website takes the patient's date of birth, which the collector checks at
the door. Bookings belong to the patient account with the same phone number:
at once when it exists, otherwise when that number first signs in
(``claim_guest_bookings``), so they show in the app with their visit code.
"""

from __future__ import annotations

import re
from datetime import date, timedelta

from sqlalchemy import func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import normalize_phone_number
from app.models.booking import Booking
from app.models.collect import HomeVisit
from app.models.user import User
from app.services.collect import patients
from app.services.collect.common import now_utc, record_event, visit_code, visit_reference
from app.services.collect.notify import notify_user

# Tests of one checkout are saved one request at a time; a later test for
# the same patient, address and slot joins the visit made for the first.
_GROUP_WINDOW = timedelta(minutes=30)
_PIN = re.compile(r"(?<!\d)(\d{6})(?!\d)")
_CITY_WORDS = {"bengaluru", "bangalore", "karnataka", "india"}

PAYMENT_MODES = ("online", "pay_on_visit")


def split_address(text: str) -> tuple[str, str, str | None]:
    """(house line, locality, PIN) from the website's one-line address,
    e.g. "12 2nd Cross, Sanjaynagar, Bengaluru - 560094"."""
    raw = " ".join((text or "").split())
    pins = _PIN.findall(raw)
    pincode = pins[-1] if pins else None
    body = _PIN.sub("", raw).strip(" ,-")
    parts = [p.strip(" -") for p in body.split(",") if p.strip(" -")]
    named = [p for p in parts if p.lower() not in _CITY_WORDS]
    locality = (named[-1] if named else "Bengaluru")[:120]
    # The house line stops before the area, which the visit keeps separately.
    house = (", ".join(named[:-1]) or locality)[:200]
    return house, locality, pincode


def _phone_key(column):
    """The last 10 digits of a stored phone number, however it was typed."""
    return func.right(func.regexp_replace(column, r"\D", "", "g"), 10)


async def patient_account_for_phone(db: AsyncSession, phone: str) -> User | None:
    try:
        normalized = normalize_phone_number(phone)
    except ValueError:
        return None
    user = (await db.execute(select(User).where(User.phone == normalized))).scalars().first()
    if user is None or user.role != "patient" or not user.is_active:
        return None
    return user


async def claim_guest_bookings(db: AsyncSession, user: User) -> int:
    """Give a patient account the bookings made as a guest with its phone
    number (website checkout without signing in), and their visits.

    Only someone who proved they hold the number (OTP sign-in) gets here, so
    they see what was booked with it. Referral orders are left alone: those
    belong to the partner lab. Caller commits."""
    if user.role != "patient":
        return 0
    phone = user.phone or ""
    key = phone[3:]
    if not phone.startswith("+91") or len(key) != 10:
        return 0
    website_visits = select(HomeVisit.id).where(HomeVisit.source == "website")
    claimed = await db.execute(
        update(Booking)
        .where(
            Booking.user_id.is_(None),
            _phone_key(Booking.patient_phone) == key,
            or_(Booking.visit_id.is_(None), Booking.visit_id.in_(website_visits)),
        )
        .values(user_id=user.id)
        .execution_options(synchronize_session=False)
    )
    await db.execute(
        update(HomeVisit)
        .where(
            HomeVisit.account_id.is_(None),
            HomeVisit.source == "website",
            _phone_key(HomeVisit.patient_phone) == key,
        )
        .values(account_id=user.id)
        .execution_options(synchronize_session=False)
    )
    return claimed.rowcount or 0


def site_fee_paise(items_total_paise: int) -> int:
    """The fee the website charges (payment_service.home_collection_fee_paise)."""
    if settings.HOME_COLLECTION_FEE <= 0:
        return 0
    if items_total_paise >= settings.HOME_COLLECTION_FREE_ABOVE * 100:
        return 0
    return settings.HOME_COLLECTION_FEE * 100


async def _open_visit_for(
    db: AsyncSession, booking: Booking, *, slot_date: date, payment_mode: str
) -> HomeVisit | None:
    since = now_utc().replace(tzinfo=None) - _GROUP_WINDOW
    house, _, _ = split_address(booking.collection_address or "")
    return (
        await db.execute(
            select(HomeVisit)
            .where(
                HomeVisit.source == "website",
                HomeVisit.patient_phone == booking.patient_phone,
                HomeVisit.slot_date == slot_date,
                HomeVisit.slot_label == booking.preferred_time,
                HomeVisit.payment_mode == payment_mode,
                HomeVisit.house == house,
                HomeVisit.status.in_(("pending_payment", "confirmed")),
                HomeVisit.created_at >= since,
            )
            .order_by(HomeVisit.created_at.desc())
            .limit(1)
        )
    ).scalars().first()


async def link_website_booking(
    db: AsyncSession,
    booking: Booking,
    *,
    payment_mode: str | None,
    patient_dob: date | None = None,
) -> HomeVisit | None:
    """Put a new home-collection booking under a visit. Caller commits."""
    from app.services.collect.visits import _open_job

    if booking.user_id is None:
        owner = await patient_account_for_phone(db, booking.patient_phone)
        if owner is not None:
            booking.user_id = owner.id
    if booking.collection_type != "home" or booking.visit_id is not None:
        return None
    try:
        slot_date = date.fromisoformat(booking.preferred_date)
    except (TypeError, ValueError):
        return None
    mode = payment_mode if payment_mode in PAYMENT_MODES else "online"
    if mode == "pay_on_visit" and booking.payment_status == "unpaid":
        booking.payment_status = "pay_on_visit"
    amount = int(booking.amount_paise or 0)

    visit = await _open_visit_for(db, booking, slot_date=slot_date, payment_mode=mode)
    if visit is not None:
        booking.visit_id = visit.id
        if visit.patient_dob is None and patient_dob is not None:
            visit.patient_dob = patient_dob
        if visit.account_id is None and booking.user_id is not None:
            visit.account_id = booking.user_id
        visit.items_total_paise += amount
        visit.collection_fee_paise = site_fee_paise(visit.items_total_paise)
        await record_event(
            db,
            entity_type="visit",
            entity_id=visit.id,
            visit_id=visit.id,
            event="item_added",
            details={"test": booking.test_name, "source": "website"},
        )
        return visit

    house, locality, pincode = split_address(booking.collection_address or "")
    area = await patients.service_area_for(db, pincode) if pincode else None
    visit = HomeVisit(
        reference=visit_reference(),
        account_id=booking.user_id,
        profile_id=booking.profile_id,
        source="website",
        status="confirmed" if mode == "pay_on_visit" else "pending_payment",
        payment_mode=mode,
        patient_name=booking.patient_name[:120],
        patient_gender=booking.patient_gender,
        patient_dob=patient_dob,
        patient_phone=booking.patient_phone,
        visit_code=visit_code(),
        house=house,
        locality=locality,
        city="Bengaluru",
        pincode=pincode or "000000",
        zone=area.zone if area is not None else "default",
        slot_date=slot_date,
        slot_label=booking.preferred_time[:40],
        items_total_paise=amount,
        collection_fee_paise=site_fee_paise(amount),
        notes=booking.notes,
    )
    db.add(visit)
    await db.flush()
    booking.visit_id = visit.id
    if visit.status == "confirmed":
        await _open_job(db, visit, actor=None)
    await record_event(
        db,
        entity_type="visit",
        entity_id=visit.id,
        visit_id=visit.id,
        event="booked",
        to_status=visit.status,
        details={
            "source": "website",
            "payment_mode": mode,
            "serviceable": area is not None,
            "pincode": pincode,
        },
        patient_visible=True,
    )
    if booking.user_id is not None:
        await notify_user(
            db,
            booking.user_id,
            kind="visit_booked",
            title="Home collection booked",
            body=f"{visit.reference}: {visit.slot_date:%d %b}, {visit.slot_label}.",
            data={"visit_id": visit.id},
        )
    return visit
