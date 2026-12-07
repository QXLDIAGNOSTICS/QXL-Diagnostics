"""User endpoints."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Request, Response
from pydantic import BaseModel, Field

from app.api.deps import CurrentUser, DbSession, require_role
from app.core.config import settings
from app.core.exceptions import NotFoundError, ValidationError
from app.core.rate_limit import limiter
from app.core.security import mask_email, mask_phone
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserRead, UserUpdate
from app.services import account_deletion_service

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserRead)
async def read_me(user: CurrentUser) -> User:
    return user


@router.patch("/me", response_model=UserRead)
async def update_me(payload: UserUpdate, user: CurrentUser, db: DbSession) -> User:
    repo = UserRepository(db)
    updates = payload.model_dump(exclude_unset=True)
    if "email" in updates:
        email = updates["email"]
        if email:
            existing = await repo.get_by_email(email)
            if existing is not None and existing.id != user.id:
                raise ValidationError("An account with this email already exists")
            if user.email != email:
                user.is_email_verified = False
        user.email = email
    if "name" in updates:
        user.name = updates["name"]
    if "date_of_birth" in updates:
        user.date_of_birth = updates["date_of_birth"]
    await db.flush()
    await db.commit()
    await db.refresh(user)
    return user


# ── Deleting your own account (patients) ────────────────────────────────────


class DeletionStartOut(BaseModel):
    challenge_id: uuid.UUID
    expires_in: int
    sent_to: str
    email_sent_to: str | None = None


class DeletionConfirmIn(BaseModel):
    challenge_id: uuid.UUID
    code: str = Field(min_length=4, max_length=8)


@router.get("/me/deletion")
async def deletion_check(user: CurrentUser, db: DbSession) -> dict:
    """Whether the account can be deleted now, and why not."""
    if user.role != account_deletion_service.PATIENT_ROLE:
        return {
            "can_delete": False,
            "staff": True,
            "problems": ["Staff accounts are closed by your QXL administrator."],
        }
    problems = await account_deletion_service.blockers(db, user)
    return {"can_delete": not problems, "staff": False, "problems": problems}


@router.post("/me/deletion/start", response_model=DeletionStartOut)
@limiter.limit("5/hour")
async def deletion_start(request: Request, user: CurrentUser, db: DbSession) -> DeletionStartOut:
    challenge = await account_deletion_service.start(
        db, user, ip_address=request.client.host if request.client else None
    )
    return DeletionStartOut(
        challenge_id=challenge.id,
        expires_in=settings.OTP_TTL_SECONDS,
        sent_to=mask_phone(user.phone),
        email_sent_to=mask_email(user.email) if user.email else None,
    )


@router.post("/me/deletion/confirm", status_code=204)
@limiter.limit("10/hour")
async def deletion_confirm(
    request: Request,
    response: Response,
    payload: DeletionConfirmIn,
    user: CurrentUser,
    db: DbSession,
) -> None:
    await account_deletion_service.confirm(
        db, user, challenge_id=payload.challenge_id, code=payload.code
    )
    response.delete_cookie(settings.SESSION_COOKIE_NAME, path="/")


@router.get("/{user_id}", response_model=UserRead)
async def read_user(
    user_id: uuid.UUID,
    db: DbSession,
    _: User = Depends(require_role("admin")),
) -> User:
    repo = UserRepository(db)
    found = await repo.get_by_id(user_id)
    if found is None:
        raise NotFoundError("User not found")
    return found
