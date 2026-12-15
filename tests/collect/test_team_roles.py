"""Users page vs Field Team & Areas: collectors, couriers and dispatchers are
only set up in Field Team & Areas; dispatcher logins are managed there.

Same opt-in as the other collect tests (QXL_COLLECT_DB_TESTS=1).
"""
from __future__ import annotations

import os
import secrets

import pytest

from tests.collect.test_collect_flow import _client, _user

pytestmark = pytest.mark.skipif(os.getenv("QXL_COLLECT_DB_TESTS") != "1", reason="needs a real database")


def _mobile() -> str:
    return "98" + "".join(secrets.choice("0123456789") for _ in range(8))


async def test_team_roles_are_managed_in_field_team():
    from app.db.session import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        admin = await _user(db, "admin", "Ops Admin")
        staff = await _user(db, "staff", "Front Desk")
        collector = await _user(db, "collector", "Field Person")
        a = await _client(db, admin)
        lab_staff = await _client(db, await _user(db, "lab_reporting", "Lab Tech"))
        await db.commit()
    try:
        # Users page: no collector, courier or dispatcher accounts or role changes.
        for role in ("collector", "courier", "dispatcher"):
            r = await a.post("/api/v1/admin/users", json={
                "email": f"t{secrets.token_hex(4)}@example.com", "phone": _mobile(), "name": "X",
                "password": "Str0ng!Passw0rd#", "role": role})
            assert r.status_code == 422 and "Field Team" in r.json()["error"]["message"], r.text
            r = await a.patch(f"/api/v1/admin/users/{staff.id}/role", json={"role": role})
            assert r.status_code == 422 and "Field Team" in r.json()["error"]["message"]
        r = await a.patch(f"/api/v1/admin/users/{collector.id}/role", json={"role": "staff"})
        assert r.status_code == 422
        # Other roles still work as before.
        r = await a.patch(f"/api/v1/admin/users/{staff.id}/role", json={"role": "reception"})
        assert r.status_code == 200, r.text

        # Field Team & Areas: dispatcher logins (admins only).
        assert (await lab_staff.get("/api/v1/ops/dispatchers")).status_code == 403
        r = await a.post("/api/v1/ops/dispatchers", json={"name": "Divya Dispatch", "phone": _mobile(),
                                                          "email": f"d{secrets.token_hex(4)}@example.com"})
        assert r.status_code == 201, r.text
        created = r.json()
        assert created["temporary_password"] and created["member"]["account_active"]
        uid = created["member"]["user_id"]
        assert any(d["user_id"] == uid for d in (await a.get("/api/v1/ops/dispatchers")).json())
        r = await a.post(f"/api/v1/ops/dispatchers/{uid}/reset-password")
        assert r.status_code == 200 and r.json()["temporary_password"] != created["temporary_password"]
        r = await a.post(f"/api/v1/ops/dispatchers/{uid}/status", json={"active": False, "reason": "Left"})
        assert r.status_code == 200 and r.json()["account_active"] is False
        assert (await a.post(f"/api/v1/ops/dispatchers/{uid}/reset-password")).status_code == 422
        r = await a.post(f"/api/v1/ops/dispatchers/{admin.id}/status", json={"active": False, "reason": "x"})
        assert r.status_code in (404, 422)
    finally:
        await a.aclose()
        await lab_staff.aclose()
