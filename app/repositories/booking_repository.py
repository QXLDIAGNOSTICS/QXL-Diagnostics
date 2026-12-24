"""Repository for Bookings."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.booking import Booking


class BookingRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def create(self, **kwargs) -> Booking:  # noqa: ANN003
        booking = Booking(**kwargs)
        self.db.add(booking)
        await self.db.flush()
        return booking

    async def get_by_id(self, booking_id: uuid.UUID) -> Booking | None:
        """Deliberately uses ``select()`` + ``execute()`` rather than
        ``Session.get()``: when the booking is already resident in this
        session's identity map (e.g. right after ``repo.create()`` in the
        same request), ``Session.get()`` short-circuits and returns the
        cached object WITHOUT applying ``options`` — leaving
        ``assigned_staff`` unloaded and crashing any later synchronous
        access (e.g. Pydantic's ``BookingRead.assigned_to_name``) with
        ``MissingGreenlet``. A ``select()`` always executes the eager-load
        query and populates the relationship regardless of identity-map
        state.
        """
        return (
            await self.db.execute(
                select(Booking).options(selectinload(Booking.assigned_staff)).where(Booking.id == booking_id)
            )
        ).scalar_one_or_none()

    async def list_for_user(
        self, user_id: uuid.UUID, limit: int = 50, offset: int = 0
    ) -> tuple[list[Booking], int]:
        count = (
            await self.db.execute(
                select(func.count()).select_from(Booking).where(Booking.user_id == user_id)
            )
        ).scalar_one()
        rows = list(
            (
                await self.db.execute(
                    select(Booking)
                    .options(selectinload(Booking.assigned_staff), selectinload(Booking.visit))
                    .where(Booking.user_id == user_id)
                    .order_by(Booking.created_at.desc())
                    .limit(limit)
                    .offset(offset)
                )
            ).scalars().all()
        )
        return rows, count

    async def list_created_after(self, since: datetime, limit: int = 20) -> list[Booking]:
        """Bookings created after ``since`` — powers the admin notification bell feed.

        ``Booking.created_at`` is stored as a naive UTC timestamp (via
        ``TimestampMixin`` / ``func.now()``), so a tz-aware ``since`` must be
        normalised to naive UTC first — asyncpg raises a ``DataError`` if you
        try to bind an offset-aware datetime against a
        ``TIMESTAMP WITHOUT TIME ZONE`` column.
        """
        if since.tzinfo is not None:
            since = since.astimezone(timezone.utc).replace(tzinfo=None)
        rows = list(
            (
                await self.db.execute(
                    select(Booking)
                    .options(selectinload(Booking.assigned_staff))
                    .where(Booking.created_at > since)
                    .order_by(Booking.created_at.desc())
                    .limit(limit)
                )
            ).scalars().all()
        )
        return rows

    async def list_payment_events_after(
        self, since: datetime, limit: int = 20
    ) -> list[tuple[Booking, datetime]]:
        """Bookings paid (or whose online payment failed) after ``since``, with
        when it happened — for the admin "payment received" alert.

        Read from the payment records themselves (Razorpay payments and cash
        or UPI taken at a home visit), not from the booking's ``updated_at``:
        completing, rescheduling or collecting a paid booking also moves that,
        and used to announce the same payment again.
        """
        from app.models.collect import VisitPayment
        from app.models.payment import Payment

        if since.tzinfo is None:
            since = since.replace(tzinfo=timezone.utc)
        happened: dict[uuid.UUID, datetime] = {}

        def note(booking_id: object, at: datetime | None) -> None:
            if at is None:
                return
            try:
                bid = (
                    booking_id
                    if isinstance(booking_id, uuid.UUID)
                    else uuid.UUID(str(booking_id))
                )
            except ValueError:
                return
            at = at if at.tzinfo is not None else at.replace(tzinfo=timezone.utc)
            if bid not in happened or at > happened[bid]:
                happened[bid] = at

        online = await self.db.execute(
            select(Payment.booking_id, Payment.extra_booking_ids, Payment.paid_at)
            .where(Payment.status == "paid", Payment.paid_at > since)
            .order_by(Payment.paid_at.desc())
            .limit(limit * 3)
        )
        for booking_id, extra_ids, paid_at in online.all():
            for bid in [booking_id, *(extra_ids or [])]:
                note(bid, paid_at)

        # Payment records carry no failure time: a failed booking still uses
        # its own last update, as before.
        failed = await self.db.execute(
            select(Booking.id, Booking.updated_at)
            .where(Booking.payment_status == "failed", Booking.updated_at > since)
            .order_by(Booking.updated_at.desc())
            .limit(limit)
        )
        for bid, updated_at in failed.all():
            note(bid, updated_at)

        since_naive = since.astimezone(timezone.utc).replace(tzinfo=None)
        at_visit = dict(
            (
                await self.db.execute(
                    select(VisitPayment.visit_id, VisitPayment.created_at)
                    # created_at is naive UTC (TimestampMixin).
                    .where(VisitPayment.created_at > since_naive)
                    .order_by(VisitPayment.created_at.desc())
                    .limit(limit * 3)
                )
            ).all()
        )
        if at_visit:
            visit_bookings = await self.db.execute(
                select(Booking.id, Booking.visit_id).where(Booking.visit_id.in_(list(at_visit)))
            )
            for bid, visit_id in visit_bookings.all():
                note(bid, at_visit[visit_id])

        if not happened:
            return []
        rows = (
            await self.db.execute(
                select(Booking)
                .options(selectinload(Booking.assigned_staff))
                .where(
                    Booking.id.in_(list(happened)),
                    Booking.payment_status.in_(["paid", "failed"]),
                )
            )
        ).scalars().all()
        events = sorted(((b, happened[b.id]) for b in rows), key=lambda e: e[1], reverse=True)
        return events[:limit]
    async def list_unpaid_older_than(self, cutoff: datetime, limit: int = 500) -> list[Booking]:
        """Bookings with money outstanding, created before ``cutoff`` — feeds
        the ``payment_reminder`` automation rule. Naive-UTC comparison, same
        caveat as :meth:`list_created_after`."""
        if cutoff.tzinfo is not None:
            cutoff = cutoff.astimezone(timezone.utc).replace(tzinfo=None)
        rows = list(
            (
                await self.db.execute(
                    select(Booking)
                    .where(
                        Booking.payment_status.in_(["unpaid", "pending"]),
                        Booking.amount_paise.isnot(None),
                        Booking.status.notin_(["cancelled", "no_show"]),
                        Booking.created_at <= cutoff,
                    )
                    .order_by(Booking.created_at.asc())
                    .limit(limit)
                )
            ).scalars().all()
        )
        return rows

    async def list_upcoming_active(self, *, from_date: str, limit: int = 1000) -> list[Booking]:
        """Bookings with a scheduled visit on/after ``from_date`` that are
        still pending/confirmed — the audience for the ``booking_reminder``
        automation (resending appointment details to already-booked people)."""
        rows = list(
            (
                await self.db.execute(
                    select(Booking)
                    .where(
                        Booking.preferred_date.isnot(None),
                        Booking.preferred_date >= from_date,
                        Booking.status.in_(["pending", "confirmed"]),
                    )
                    .order_by(Booking.preferred_date.asc())
                    .limit(limit)
                )
            ).scalars().all()
        )
        return rows

    async def list_latest_booking_per_patient(self, limit: int = 2000) -> list[Booking]:
        """One (most recent) booking per distinct patient phone — used as the
        marketing-broadcast audience/contact list."""
        latest_ids_subq = (
            select(func.max(Booking.created_at).label("max_created"), Booking.patient_phone)
            .group_by(Booking.patient_phone)
            .subquery()
        )
        rows = list(
            (
                await self.db.execute(
                    select(Booking)
                    .join(
                        latest_ids_subq,
                        (Booking.patient_phone == latest_ids_subq.c.patient_phone)
                        & (Booking.created_at == latest_ids_subq.c.max_created),
                    )
                    .limit(limit)
                )
            ).scalars().all()
        )
        return rows

    async def list_all(
        self,
        status: str | None = None,
        limit: int = 100,
        offset: int = 0,
        *,
        assigned_to_id: uuid.UUID | None = None,
        collection_type: str | None = None,
        statuses: list[str] | None = None,
        q: str | None = None,
        visit_type: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
    ) -> tuple[list[Booking], int]:
        base = select(Booking).options(selectinload(Booking.assigned_staff))
        count_q = select(func.count()).select_from(Booking)
        if status:
            base = base.where(Booking.status == status)
            count_q = count_q.where(Booking.status == status)
        elif statuses:
            base = base.where(Booking.status.in_(statuses))
            count_q = count_q.where(Booking.status.in_(statuses))
        if assigned_to_id is not None:
            base = base.where(Booking.assigned_to_id == assigned_to_id)
            count_q = count_q.where(Booking.assigned_to_id == assigned_to_id)
        if collection_type:
            base = base.where(Booking.collection_type == collection_type)
            count_q = count_q.where(Booking.collection_type == collection_type)
        if visit_type:
            base = base.where(Booking.visit_type == visit_type)
            count_q = count_q.where(Booking.visit_type == visit_type)
        if date_from:
            base = base.where(Booking.preferred_date >= date_from)
            count_q = count_q.where(Booking.preferred_date >= date_from)
        if date_to:
            base = base.where(Booking.preferred_date <= date_to)
            count_q = count_q.where(Booking.preferred_date <= date_to)
        if q:
            like = f"%{q.strip()}%"
            text_filter = (
                Booking.patient_name.ilike(like)
                | Booking.patient_phone.ilike(like)
                | Booking.patient_email.ilike(like)
                | Booking.test_name.ilike(like)
                | Booking.collection_address.ilike(like)
            )
            base = base.where(text_filter)
            count_q = count_q.where(text_filter)
        count = (await self.db.execute(count_q)).scalar_one()
        rows = list(
            (
                await self.db.execute(
                    base.order_by(Booking.created_at.desc()).limit(limit).offset(offset)
                )
            ).scalars().all()
        )
        return rows, count

    async def status_counts(self) -> dict[str, int]:
        rows = (
            await self.db.execute(select(Booking.status, func.count()).group_by(Booking.status))
        ).all()
        return {str(status): int(n) for status, n in rows}

    async def list_patients(
        self,
        *,
        limit: int = 20,
        offset: int = 0,
        q: str | None = None,
        filter_kind: str | None = None,
    ) -> tuple[list[dict], int]:
        """Aggregate distinct patients (by phone) from bookings, paginated.

        Each row includes visit count + latest booking metadata so the admin
        Patients page doesn't have to pull every booking into the browser.
        """
        # Subquery: one aggregate row per phone.
        agg = (
            select(
                Booking.patient_phone.label("phone"),
                func.count().label("visits"),
                func.max(Booking.created_at).label("last_created"),
            )
            .group_by(Booking.patient_phone)
            .subquery()
        )

        # Join back to the most-recent booking for display fields.
        latest = (
            select(Booking)
            .join(
                agg,
                (Booking.patient_phone == agg.c.phone) & (Booking.created_at == agg.c.last_created),
            )
            .subquery()
        )

        base = (
            select(
                latest.c.patient_name,
                latest.c.patient_phone,
                latest.c.patient_email,
                latest.c.patient_age,
                latest.c.patient_gender,
                agg.c.visits,
                latest.c.preferred_date,
                latest.c.created_at,
            )
            .select_from(agg.join(latest, agg.c.phone == latest.c.patient_phone))
        )
        count_q = select(func.count()).select_from(agg)

        if q:
            like = f"%{q.strip()}%"
            text_filter = (
                (latest.c.patient_name.ilike(like))
                | (latest.c.patient_phone.ilike(like))
                | (latest.c.patient_email.ilike(like))
            )
            base = base.where(text_filter)
            # count needs the same join when filtering by name/email
            count_q = (
                select(func.count())
                .select_from(agg.join(latest, agg.c.phone == latest.c.patient_phone))
                .where(text_filter)
            )

        if filter_kind == "new":
            base = base.where(agg.c.visits == 1)
            if q:
                count_q = count_q.where(agg.c.visits == 1)
            else:
                count_q = select(func.count()).select_from(agg).where(agg.c.visits == 1)
        elif filter_kind == "returning":
            base = base.where(agg.c.visits >= 2)
            if q:
                count_q = count_q.where(agg.c.visits >= 2)
            else:
                count_q = select(func.count()).select_from(agg).where(agg.c.visits >= 2)

        count = (await self.db.execute(count_q)).scalar_one()
        rows = (
            await self.db.execute(
                base.order_by(agg.c.last_created.desc()).limit(limit).offset(offset)
            )
        ).all()

        items: list[dict] = []
        for row in rows:
            items.append(
                {
                    "patient_name": row.patient_name,
                    "patient_phone": row.patient_phone,
                    "patient_email": row.patient_email,
                    "patient_age": row.patient_age,
                    "patient_gender": row.patient_gender,
                    "visits": int(row.visits),
                    "last_date": row.preferred_date or (
                        row.created_at.date().isoformat() if row.created_at else None
                    ),
                    "last_booking_at": row.created_at,
                }
            )
        return items, int(count)

    async def update_status(self, booking: Booking, status: str) -> Booking:
        booking.status = status
        await self.db.flush()
        return booking

    async def update(self, booking: Booking, **kwargs) -> Booking:  # noqa: ANN003
        for k, v in kwargs.items():
            setattr(booking, k, v)
        await self.db.flush()
        return booking

    async def delete(self, booking: Booking) -> None:
        await self.db.delete(booking)
        await self.db.flush()

    async def update_payment_status(
        self, booking: Booking, *, payment_status: str, amount_paise: int | None = None
    ) -> Booking:
        booking.payment_status = payment_status
        if amount_paise is not None:
            booking.amount_paise = amount_paise
        await self.db.flush()
        return booking

    # ── Dashboard / stats helpers ───────────────────────────────────────────

    async def count_where(self, **filters) -> int:  # noqa: ANN003
        stmt = select(func.count()).select_from(Booking)
        for key, value in filters.items():
            stmt = stmt.where(getattr(Booking, key) == value)
        return (await self.db.execute(stmt)).scalar_one()

    async def count_preferred_date(self, date_str: str) -> int:
        return (
            await self.db.execute(
                select(func.count()).select_from(Booking).where(Booking.preferred_date == date_str)
            )
        ).scalar_one()

    async def count_preferred_date_between(self, start: str, end: str) -> int:
        return (
            await self.db.execute(
                select(func.count())
                .select_from(Booking)
                .where(Booking.preferred_date >= start, Booking.preferred_date <= end)
            )
        ).scalar_one()

    async def total_count(self) -> int:
        return (await self.db.execute(select(func.count()).select_from(Booking))).scalar_one()

    async def sum_paid_amount_paise(self) -> int:
        """Total collected revenue across all paid bookings (paise)."""
        result = (
            await self.db.execute(
                select(func.coalesce(func.sum(Booking.amount_paise), 0)).where(
                    Booking.payment_status == "paid",
                    Booking.amount_paise.isnot(None),
                )
            )
        ).scalar_one()
        return int(result or 0)

    async def sum_paid_amount_paise_for_preferred_date(self, date_str: str) -> int:
        result = (
            await self.db.execute(
                select(func.coalesce(func.sum(Booking.amount_paise), 0)).where(
                    Booking.payment_status == "paid",
                    Booking.amount_paise.isnot(None),
                    Booking.preferred_date == date_str,
                )
            )
        ).scalar_one()
        return int(result or 0)

    async def sum_unpaid_amount_paise(self) -> int:
        """Outstanding amount still owed on unpaid/pending bookings."""
        result = (
            await self.db.execute(
                select(func.coalesce(func.sum(Booking.amount_paise), 0)).where(
                    Booking.payment_status.in_(["unpaid", "pending"]),
                    Booking.amount_paise.isnot(None),
                    Booking.status.notin_(["cancelled", "no_show"]),
                )
            )
        ).scalar_one()
        return int(result or 0)

    async def count_paid(self) -> int:
        return (
            await self.db.execute(
                select(func.count()).select_from(Booking).where(Booking.payment_status == "paid")
            )
        ).scalar_one()

    async def distinct_patient_count(self) -> int:
        return (
            await self.db.execute(select(func.count(func.distinct(Booking.patient_phone))))
        ).scalar_one()

    async def distinct_patient_count_for_date(self, date_str: str) -> int:
        return (
            await self.db.execute(
                select(func.count(func.distinct(Booking.patient_phone))).where(
                    Booking.preferred_date == date_str
                )
            )
        ).scalar_one()

    async def bookings_per_patient(self) -> dict[str, int]:
        """Total bookings ever made, keyed by phone — used to derive new vs
        returning patient counts (new == exactly one booking ever)."""
        rows = (
            await self.db.execute(
                select(Booking.patient_phone, func.count()).group_by(Booking.patient_phone)
            )
        ).all()
        return {phone: cnt for phone, cnt in rows}

    async def avg_minutes_between(
        self, start_col: str, end_col: str, *, since: datetime
    ) -> float | None:
        start_c = getattr(Booking, start_col)
        end_c = getattr(Booking, end_col)
        diff_seconds = func.extract("epoch", end_c - start_c)
        result = await self.db.execute(
            select(func.avg(diff_seconds)).where(
                start_c.isnot(None), end_c.isnot(None), end_c >= since
            )
        )
        avg_seconds = result.scalar_one_or_none()
        return round(avg_seconds / 60, 1) if avg_seconds is not None else None

    async def people_by_time(self, date_str: str, center_id: uuid.UUID | None) -> dict[str, set[str]]:
        """Distinct patients (by phone) per ``preferred_time`` on a date at
        one centre — or, with ``center_id=None``, in the general pool of
        bookings that name no centre. Bookings that belong to a home visit
        are excluded (home visits have their own per-zone capacity), as are
        cancelled and no-show bookings."""
        q = (
            select(Booking.preferred_time, Booking.patient_phone)
            .where(
                Booking.preferred_date == date_str,
                Booking.preferred_time.isnot(None),
                Booking.status.notin_(["cancelled", "no_show"]),
                Booking.visit_id.is_(None),
            )
            .distinct()
        )
        q = q.where(Booking.center_id == center_id) if center_id else q.where(Booking.center_id.is_(None))
        result: dict[str, set[str]] = {}
        for label, phone in (await self.db.execute(q)).all():
            if label:
                result.setdefault(label, set()).add(phone or "")
        return result

    async def counts_by_time_for_date(self, date_str: str) -> dict[str, int]:
        """Active (non-cancelled) booking counts per ``preferred_time`` on a
        given ``preferred_date`` — powers slot-capacity checks so a single
        popular 10-minute slot can't be overbooked."""
        rows = (
            await self.db.execute(
                select(Booking.preferred_time, func.count())
                .where(
                    Booking.preferred_date == date_str,
                    Booking.preferred_time.isnot(None),
                    Booking.status.notin_(["cancelled", "no_show"]),
                )
                .group_by(Booking.preferred_time)
            )
        ).all()
        return {time: cnt for time, cnt in rows if time}

    async def upcoming_today_count(self, date_str: str) -> int:
        return (
            await self.db.execute(
                select(func.count())
                .select_from(Booking)
                .where(
                    Booking.preferred_date == date_str,
                    Booking.status.in_(["pending", "confirmed"]),
                )
            )
        ).scalar_one()
