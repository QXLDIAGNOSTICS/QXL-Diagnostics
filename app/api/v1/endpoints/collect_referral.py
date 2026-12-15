"""Referral (partner) labs.

* ``/referral/...``         — the QXL app, for accounts connected to a lab.
* ``/ops/referral-labs/...`` — Admin Centre: onboarding, codes, billing.
* ``/lab/referral-dropoffs`` — Lab Receiving: tubes a lab sent in itself.
"""

from __future__ import annotations

import uuid
from datetime import date

from fastapi import APIRouter, Depends, Header, Query, Request

from app.api.deps import CurrentUser, DbSession, require_permission
from app.core.rate_limit import limiter
from app.models.user import User
from app.schemas.collect import (
    DropoffTubesIn,
    ReasonIn,
    ReferralConnectIn,
    ReferralLabIn,
    ReferralLabPatch,
    ReferralOrderIn,
    ReferralQuoteIn,
)
from app.services.collect import referrals

router = APIRouter(tags=["collect-referral"])

ReferralAdmin = Depends(require_permission("referral_labs.manage"))
LabReceiver = Depends(require_permission("lab.receive"))


# ── App ─────────────────────────────────────────────────────────────────────


@router.get("/referral/labs/search")
@limiter.limit("60/minute")
async def search_labs(
    request: Request, user: CurrentUser, db: DbSession, q: str = Query("", max_length=80)
) -> list[dict]:
    return await referrals.search_labs(db, q)


@router.get("/referral/me")
async def my_lab(user: CurrentUser, db: DbSession) -> dict:
    return await referrals.my_connection(db, user)


@router.post("/referral/connect")
@limiter.limit("20/hour")
async def connect(
    request: Request, body: ReferralConnectIn, user: CurrentUser, db: DbSession
) -> dict:
    return await referrals.connect(db, user, body.lab_id, body.code)


@router.delete("/referral/me", status_code=204)
async def disconnect(user: CurrentUser, db: DbSession) -> None:
    await referrals.disconnect(db, user)


@router.post("/referral/quote")
async def quote(body: ReferralQuoteIn, user: CurrentUser, db: DbSession) -> dict:
    items = [{"kind": i.kind, "id": str(i.id)} for i in body.items]
    return await referrals.quote(db, user, items)


@router.get("/referral/slots")
async def pickup_slots(
    user: CurrentUser, db: DbSession, day: date = Query(alias="date")
) -> dict:
    return await referrals.pickup_slots(db, user, day)


@router.post("/referral/orders", status_code=201)
async def create_order(
    body: ReferralOrderIn,
    user: CurrentUser,
    db: DbSession,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
) -> dict:
    data = body.model_dump()
    data["items"] = [{"kind": i["kind"], "id": str(i["id"])} for i in data["items"]]
    visit = await referrals.create_order(db, user, data, idempotency_key)
    return await referrals.order_detail(db, user, visit.id)


@router.get("/referral/orders")
async def list_orders(
    user: CurrentUser,
    db: DbSession,
    q: str | None = Query(default=None, max_length=80),
    limit: int = 30,
    offset: int = 0,
) -> dict:
    return await referrals.list_orders(db, user, q=q, limit=limit, offset=offset)


@router.get("/referral/orders/{visit_id}")
async def get_order(visit_id: uuid.UUID, user: CurrentUser, db: DbSession) -> dict:
    return await referrals.order_detail(db, user, visit_id)


@router.post("/referral/orders/{visit_id}/cancel")
async def cancel_order(
    visit_id: uuid.UUID, body: ReasonIn, user: CurrentUser, db: DbSession
) -> dict:
    await referrals.cancel_order(db, user, visit_id, body.reason)
    return await referrals.order_detail(db, user, visit_id)


@router.get("/referral/reports")
async def reports(user: CurrentUser, db: DbSession) -> list[dict]:
    return await referrals.lab_reports(db, user)


@router.post("/referral/reports/{report_id}/access")
async def report_access(
    report_id: uuid.UUID, request: Request, user: CurrentUser, db: DbSession
) -> dict:
    ip = request.client.host if request.client else None
    return await referrals.report_access(db, user, report_id, ip)


# ── Admin Centre ────────────────────────────────────────────────────────────


@router.get("/ops/referral-labs")
async def admin_list(
    db: DbSession, q: str | None = Query(default=None, max_length=80), user: User = ReferralAdmin
) -> list[dict]:
    return await referrals.list_labs(db, q)


@router.post("/ops/referral-labs", status_code=201)
async def admin_create(body: ReferralLabIn, db: DbSession, user: User = ReferralAdmin) -> dict:
    lab = await referrals.create_lab(db, user, body.model_dump())
    return referrals.lab_row(lab)


@router.patch("/ops/referral-labs/{lab_id}")
async def admin_update(
    lab_id: uuid.UUID, body: ReferralLabPatch, db: DbSession, user: User = ReferralAdmin
) -> dict:
    lab = await referrals.update_lab(db, user, lab_id, body.model_dump(exclude_unset=True))
    return referrals.lab_row(lab)


@router.post("/ops/referral-labs/{lab_id}/regenerate-code")
async def admin_regenerate(lab_id: uuid.UUID, db: DbSession, user: User = ReferralAdmin) -> dict:
    lab = await referrals.regenerate_code(db, user, lab_id)
    return referrals.lab_row(lab)


@router.get("/ops/referral-labs/{lab_id}/members")
async def admin_members(
    lab_id: uuid.UUID, db: DbSession, user: User = ReferralAdmin
) -> list[dict]:
    return await referrals.list_members(db, lab_id)


@router.delete("/ops/referral-labs/{lab_id}/members/{member_user_id}", status_code=204)
async def admin_remove_member(
    lab_id: uuid.UUID, member_user_id: uuid.UUID, db: DbSession, user: User = ReferralAdmin
) -> None:
    await referrals.remove_member(db, user, lab_id, member_user_id)


@router.get("/ops/referral-labs/{lab_id}/orders")
async def admin_orders(
    lab_id: uuid.UUID,
    db: DbSession,
    month: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}$"),
    user: User = ReferralAdmin,
) -> dict:
    return await referrals.lab_orders(db, lab_id, month)


@router.get("/ops/referral-billing")
async def admin_billing(
    db: DbSession,
    month: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}$"),
    user: User = ReferralAdmin,
) -> dict:
    return await referrals.billing_summary(db, month)


# ── Lab Receiving ───────────────────────────────────────────────────────────


@router.get("/lab/referral-dropoffs")
async def dropoffs(
    db: DbSession, q: str | None = Query(default=None, max_length=80), user: User = LabReceiver
) -> list[dict]:
    return await referrals.pending_dropoffs(db, q)


@router.post("/lab/referral-dropoffs/{visit_id}/tubes")
async def register_tubes(
    visit_id: uuid.UUID, body: DropoffTubesIn, db: DbSession, user: User = LabReceiver
) -> dict:
    tubes = [
        {**t.model_dump(), "booking_ids": [str(b) for b in t.booking_ids]} for t in body.tubes
    ]
    return await referrals.register_dropoff_tubes(db, user, visit_id, tubes)
