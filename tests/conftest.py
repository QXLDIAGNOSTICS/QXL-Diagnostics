"""Test fixtures: in-process ASGI client with auth & DB dependencies overridden."""
from __future__ import annotations

import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from httpx import ASGITransport, AsyncClient

from app.api.deps import (
    get_current_user,
    get_current_user_optional,
    get_db,
    get_session_user,
    get_session_user_optional,
)
from app.main import app


@pytest.fixture
def fake_user() -> SimpleNamespace:
    return SimpleNamespace(
        id=uuid.uuid4(),
        email="test@example.com",
        phone="+919876543210",
        name="Test User",
        role="patient",
        is_email_verified=True,
        is_phone_verified=True,
    )


@pytest.fixture
def fake_db() -> AsyncMock:
    return AsyncMock()


@pytest.fixture
async def client(fake_user, fake_db):
    async def _override_db():
        yield fake_db

    async def _override_user():
        return fake_user

    app.dependency_overrides[get_db] = _override_db
    app.dependency_overrides[get_current_user] = _override_user
    # Optional/session lookups call the session code directly, so override them too.
    app.dependency_overrides[get_current_user_optional] = _override_user
    app.dependency_overrides[get_session_user] = _override_user
    app.dependency_overrides[get_session_user_optional] = _override_user

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c

    app.dependency_overrides.clear()
