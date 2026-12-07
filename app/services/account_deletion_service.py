"""Patients deleting their own account from the app.

Two steps: ``start`` sends a one-time code to the account's phone (and email
when there is one); ``confirm`` checks it and deletes the account.

What goes: the login, sessions, devices, saved addresses, family profiles,
uploaded prescriptions and files (also from storage), chat history and inbox.
What stays, no longer linked to any login: bookings, home visits, lab reports
and payments, which a diagnostic lab must keep for its records. The schema's
foreign keys already encode this (CASCADE vs SET NULL).

Staff accounts are closed by an administrator, not from the app. A patient
with a home collection booked or in progress must cancel or finish it first,
so no collector is sent to someone who no longer has an account.
"""

from __future__ import annotations

import logging
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.exceptions import PermissionDeniedError, UnauthorizedError, ValidationError
from app.core.security import (
    constant_time_equals,
    generate_opaque_token,
    generate_otp,
    hash_opaque_value,
)
from app.models.collect import JOB_TERMINAL_STATUSES, HomeVisit
from app.models.file import FileRecord
from app.models.login_challenge import LoginChallenge
from app.models.user import User
from app.services import notification_service

logger = logging.getLogger(__name__)

PATIENT_ROLE = "patient"
# A deletion code is a LoginChallenge row tagged with this user agent, so it
# can never complete a sign-in and a login code can never delete an account.
CHALLENGE_TAG = "account-deletion"
STARTS_PER_HOUR = 5


class AccountDeletionBlocked(ValidationError):
    code = "account_deletion_blocked"


def _now() -> datetime:
    return datetime.now(UTC)


def _aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=UTC)


async def blockers(db: AsyncSession, user: User) -> list[str]:
    """Reasons the account can't be deleted yet (empty when it can): a home
    collection still to happen, or an online payment started in the last
    half hour (so a charge isn't left without an account)."""
    rows = (
        (
            await db.execute(
                select(HomeVisit)
                .where(
                    HomeVisit.account_id == user.id,
                    HomeVisit.status.in_(("pending_payment", "confirmed")),
                )
                .options(selectinload(HomeVisit.jobs))
            )
        )
        .scalars()
        .all()
    )
    problems = []
    for v in rows:
        if v.status == "pending_payment":
            if _aware(v.created_at) > _now() - timedelta(minutes=30):
                problems.append(
                    f"A payment for home collection {v.reference} is in progress."
                    " Try again in 30 minutes."
                )
            continue
        if v.jobs and all(j.status in JOB_TERMINAL_STATUSES for j in v.jobs):
            continue
        problems.append(
            f"Home collection {v.reference} on {v.slot_date:%d %b} ({v.slot_label}) is still"
            " booked. Cancel it or wait until the sample is collected."
        )
    return problems


def _ensure_patient(user: User) -> None:
    if user.role != PATIENT_ROLE:
        raise PermissionDeniedError(
            "Staff accounts are closed by your QXL administrator, not from the app."
        )


async def start(db: AsyncSession, user: User, *, ip_address: str | None) -> LoginChallenge:
    _ensure_patient(user)
    problems = await blockers(db, user)
    if problems:
        raise AccountDeletionBlocked(" ".join(problems), detail={"problems": problems})
    recent = (
        await db.execute(
            select(LoginChallenge.id).where(
                LoginChallenge.user_id == user.id,
                LoginChallenge.user_agent == CHALLENGE_TAG,
                # created_at has no time zone: compare in the database.
                LoginChallenge.created_at > func.now() - timedelta(hours=1),
            )
        )
    ).all()
    if len(recent) >= STARTS_PER_HOUR:
        raise ValidationError("Too many requests. Try again in an hour.")
    code = generate_otp()
    now = _now()
    challenge = LoginChallenge(
        user_id=user.id,
        otp_hash=hash_opaque_value(code),
        otp_expires_at=now + timedelta(seconds=settings.OTP_TTL_SECONDS),
        otp_attempts=0,
        link_token_hash=hash_opaque_value(generate_opaque_token()),
        link_expires_at=now + timedelta(seconds=settings.OTP_TTL_SECONDS),
        ip_address=ip_address,
        user_agent=CHALLENGE_TAG,
        # Never usable for sign-in: _maybe_complete_login skips consumed rows.
        consumed_at=now,
    )
    db.add(challenge)
    await db.commit()
    await db.refresh(challenge)
    if not settings.is_production:
        logger.info("[DEV] Account deletion code for %s: %s", user.phone, code)
    # Same wording as the login SMS so it matches the approved DLT template.
    await notification_service.send_sms(
        user.phone,
        "Dear Customer, your verification code for QXL Diagnostics is "
        f"{code}. This OTP is valid for 5 minutes. Please do not share it with anyone. "
        "QUALITIFY - QXL Diagnostics.",
    )
    if user.email:
        await notification_service.send_email(
            user.email,
            "Confirm deleting your QXL account",
            f"Your code to confirm deleting your QXL account is {code}. It expires in "
            f"{settings.OTP_TTL_SECONDS // 60} minutes.\n\n"
            "If you didn't ask to delete your account, don't share this code with anyone. "
            "Your account stays as it is unless the code is entered in the app.",
        )
    return challenge


async def confirm(db: AsyncSession, user: User, *, challenge_id: uuid.UUID, code: str) -> None:
    _ensure_patient(user)
    challenge = await db.get(LoginChallenge, challenge_id)
    generic = UnauthorizedError("Incorrect or expired code")
    if (
        challenge is None
        or challenge.user_id != user.id
        or challenge.user_agent != CHALLENGE_TAG
        or challenge.invalidated
        or challenge.otp_verified_at is not None
    ):
        raise generic
    if challenge.otp_attempts >= settings.OTP_MAX_ATTEMPTS:
        raise UnauthorizedError("Too many incorrect attempts. Request a new code.")
    if _now() > _aware(challenge.otp_expires_at):
        raise UnauthorizedError("The code has expired. Request a new one.")
    code = (code or "").strip()
    if not code.isdigit() or not constant_time_equals(hash_opaque_value(code), challenge.otp_hash):
        challenge.otp_attempts += 1
        await db.commit()
        raise generic
    problems = await blockers(db, user)
    if problems:
        raise AccountDeletionBlocked(" ".join(problems), detail={"problems": problems})

    email = user.email
    paths = [
        p
        for (p,) in (
            await db.execute(select(FileRecord.object_path).where(FileRecord.owner_id == user.id))
        ).all()
    ]
    user_id = user.id
    await db.delete(user)
    await db.commit()
    logger.info("Account %s deleted by its owner (%d stored files)", user_id, len(paths))

    from app.services.storage_service import storage_service

    for path in paths:
        try:
            storage_service.delete(path)
        except Exception:  # noqa: BLE001 - the account is gone; log and carry on
            logger.warning("Could not delete stored file for deleted account %s", user_id)
    if email:
        await notification_service.send_email(
            email,
            "Your QXL account was deleted",
            "Your QXL Diagnostics account has been deleted as you asked. You've been signed out "
            "on every device.\n\nAs a diagnostic lab we keep test records, reports and payment "
            "records for the period the law requires; they are no longer linked to a login. "
            "You can create a new account with the same number at any time.",
        )
