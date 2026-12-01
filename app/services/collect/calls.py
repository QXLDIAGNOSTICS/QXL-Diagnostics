"""Calls between a collector and the patient during a visit.

With Exotel configured (EXOTEL_* settings) a call is a click-to-call bridge:
Exotel rings the caller first, then connects them to the other side from the
QXL virtual number, so neither side ever sees the other's phone number. The
app gets ``{"mode": "bridge"}`` and tells the user to expect a call.

Without Exotel the API returns ``{"mode": "direct", "phone": ...}`` and the
app opens the dialer, which is how the apps behaved before.

Calls are only allowed while the job is open (assigned → arrived); once the
sample is collected or the job is closed, the call window ends. Every request
is written to the visit's event log without phone numbers.
"""

from __future__ import annotations

import logging

import httpx

from app.core.config import settings
from app.core.exceptions import AppError, ValidationError
from app.models.collect import CollectionJob, HomeVisit
from app.models.user import User
from app.services.collect.common import record_event

log = logging.getLogger(__name__)

CALLABLE_JOB_STATUSES = frozenset({"assigned", "acknowledged", "en_route", "arrived"})


class CallFailedError(AppError):
    status_code = 502
    code = "call_failed"


class CallWindowClosedError(AppError):
    status_code = 409
    code = "call_window_closed"


def bridge_enabled() -> bool:
    return all(
        (
            settings.EXOTEL_ACCOUNT_SID,
            settings.EXOTEL_API_KEY,
            settings.EXOTEL_API_TOKEN,
            settings.EXOTEL_CALLER_ID,
        )
    )


def to_e164(phone: str | None) -> str | None:
    """Indian numbers in any common shape → +91XXXXXXXXXX."""
    digits = "".join(ch for ch in (phone or "") if ch.isdigit())
    if len(digits) == 10:
        return f"+91{digits}"
    if len(digits) == 12 and digits.startswith("91"):
        return f"+{digits}"
    if len(digits) == 11 and digits.startswith("0"):
        return f"+91{digits[1:]}"
    return None


async def _exotel_connect(caller: str, callee: str) -> str | None:
    """Exotel 'connect two numbers' API. Returns the call SID."""
    url = (
        f"https://{settings.EXOTEL_SUBDOMAIN}/v1/Accounts/"
        f"{settings.EXOTEL_ACCOUNT_SID}/Calls/connect.json"
    )
    data = {
        "From": caller,
        "To": callee,
        "CallerId": settings.EXOTEL_CALLER_ID,
        "Record": "true" if settings.EXOTEL_RECORD_CALLS else "false",
        "TimeLimit": str(settings.EXOTEL_TIME_LIMIT_SECONDS),
    }
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                url, data=data, auth=(settings.EXOTEL_API_KEY, settings.EXOTEL_API_TOKEN)
            )
    except httpx.HTTPError as exc:
        log.warning("Exotel connect failed: %s", type(exc).__name__)
        raise CallFailedError("We couldn't place the call right now. Please try again.") from exc
    if resp.status_code >= 400:
        # Never log the body: it echoes both phone numbers.
        log.warning("Exotel connect returned HTTP %s", resp.status_code)
        raise CallFailedError("We couldn't place the call right now. Please try again.")
    try:
        return (resp.json().get("Call") or {}).get("Sid")
    except ValueError:
        return None


async def connect(
    db,
    *,
    visit: HomeVisit,
    job: CollectionJob | None,
    actor: User,
    caller_phone: str | None,
    callee_phone: str | None,
    direction: str,
) -> dict:
    """``direction`` is ``collector_to_patient`` or ``patient_to_collector``."""
    if job is None or job.status not in CALLABLE_JOB_STATUSES or visit.status == "cancelled":
        raise CallWindowClosedError("Calling is only available while the visit is in progress.")
    callee = to_e164(callee_phone)
    if callee is None:
        raise ValidationError("There's no phone number on file to call.")

    if bridge_enabled():
        caller = to_e164(caller_phone)
        if caller is None:
            raise ValidationError(
                "Add your mobile number to your profile so we can connect the call."
            )
        sid = await _exotel_connect(caller, callee)
        result = {"mode": "bridge", "phone": None}
        details = {"direction": direction, "mode": "bridge", "provider_ref": sid}
    else:
        result = {"mode": "direct", "phone": callee}
        details = {"direction": direction, "mode": "direct"}

    await record_event(
        db,
        entity_type="job",
        entity_id=job.id,
        visit_id=visit.id,
        event="call_requested",
        actor=actor,
        details=details,
    )
    await db.commit()
    return result
