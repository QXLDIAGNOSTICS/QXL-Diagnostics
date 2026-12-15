"""Referral (partner) labs against a real database: onboarding and codes,
connecting an app account, lab-billed orders by QXL pickup and by lab
drop-off, reports for the referring lab, billing, and access control.

Same opt-in as the other collect tests (QXL_COLLECT_DB_TESTS=1).
"""
from __future__ import annotations

import os
import secrets
import uuid

import pytest

from tests.collect.test_collect_flow import SLOT, _assign_and_arrive, _client, _user, world  # noqa: F401

pytestmark = pytest.mark.skipif(os.getenv("QXL_COLLECT_DB_TESTS") != "1", reason="needs a real database")

PDF = b"%PDF-1.4\n% referral report\n"


@pytest.fixture
async def ref(world):  # noqa: F811
    from app.db.session import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        admin = await _user(db, "admin", "Ops Admin")
        member = await _user(db, "patient", "Partner Lab Desk")
        brute = await _user(db, "patient", "Code Guesser")
        clients = {
            "admin": await _client(db, admin),
            "member": await _client(db, member),
            "brute": await _client(db, brute),
        }
        await db.commit()
    w = {**world, **clients}
    a = w["admin"]
    r = await a.post("/api/v1/ops/referral-labs", json={
        "name": f"Sunrise Diagnostics {w['zone']}", "contact_name": "Meena", "phone": "9876500011",
        "house": "44, 2nd Main", "locality": "Vijayanagar", "pincode": w["pincode"],
        "lat": 12.9716, "lng": 77.53, "discount_percent": 20,
    })
    assert r.status_code == 201, r.text
    w["rlab"] = r.json()
    yield w
    for c in clients.values():
        await c.aclose()


async def _connect(w) -> dict:  # noqa: ANN001
    r = await w["member"].post("/api/v1/referral/connect", json={"lab_id": w["rlab"]["id"], "code": w["rlab"]["code"]})
    assert r.status_code == 200, r.text
    return r.json()


async def _order(w, *, mode: str, items=("cbc", "lipid"), key: str | None = None, **extra) -> dict:  # noqa: ANN001
    body = {
        "patient": {"name": "Kiran Shetty", "phone": "+91 98450 12345", "date_of_birth": "1985-02-11",
                    "gender": "male", "lab_patient_ref": "SUN-1001"},
        "items": [{"kind": "test", "id": w["tests"][i]} for i in items],
        "mode": mode,
        "slot_date": w["day"].isoformat(),
        "slot_label": SLOT if mode == "pickup" else None,
        "consent_accepted": True,
        **extra,
    }
    r = await w["member"].post("/api/v1/referral/orders", json=body,
                               headers={"Idempotency-Key": key or str(uuid.uuid4())})
    assert r.status_code == 201, r.text
    return r.json()


async def _release_report(w, visit_id: str, booking_ids: list[str]) -> dict:  # noqa: ANN001
    lab = w["lab"]
    r = await lab.post("/api/v1/lab/reports", data={
        "visit_id": visit_id, "booking_ids": str(booking_ids).replace("'", '"'), "title": "Referral panel",
        "authorized_by_name": "Dr. Path", "authorized_at": "2026-01-01T10:00:00+05:30",
    }, files={"file": ("r.pdf", PDF, "application/pdf")})
    assert r.status_code == 201, r.text
    report = r.json()
    r = await lab.post(f"/api/v1/lab/reports/{report['id']}/release")
    assert r.status_code == 200, r.text
    return report


async def test_onboarding_codes_and_connecting(ref):
    w = ref
    a, m = w["admin"], w["member"]
    lab = w["rlab"]
    assert lab["code"].startswith("RL-") and len(lab["code"]) == 9
    assert lab["discount_percent"] == 20 and lab["is_active"]

    # Codes are unique (case-insensitive); admins only.
    r = await a.post("/api/v1/ops/referral-labs", json={
        "name": "Copycat Lab", "code": lab["code"].lower(), "house": "1", "locality": "Hebbal", "pincode": "560024"})
    assert r.status_code == 409
    r = await a.post("/api/v1/ops/referral-labs", json={
        "name": "Bad Code Lab", "code": "a b!", "house": "1", "locality": "Hebbal", "pincode": "560024"})
    assert r.status_code == 422
    assert (await m.get("/api/v1/ops/referral-labs")).status_code == 403
    assert (await w["dispatcher"].post("/api/v1/ops/referral-labs", json={})).status_code in (403, 422)
    listed = (await a.get("/api/v1/ops/referral-labs", params={"q": w["zone"]})).json()
    assert [x["id"] for x in listed] == [lab["id"]]

    # Search by name: no codes or contacts leak; short terms return nothing.
    found = (await m.get("/api/v1/referral/labs/search", params={"q": f"sunrise diagnostics {w['zone']}"})).json()
    assert [x["id"] for x in found] == [lab["id"]]
    mine = found[0]
    assert set(mine) == {"id", "name", "locality", "city"}
    assert (await m.get("/api/v1/referral/labs/search", params={"q": "s"})).json() == []

    # Not connected yet: nothing to order.
    assert (await m.get("/api/v1/referral/me")).json() == {"connected": False}
    r = await m.post("/api/v1/referral/quote", json={"items": [{"kind": "test", "id": w["tests"]["cbc"]}]})
    assert r.status_code == 409

    # Wrong codes are refused and limited per account.
    b = w["brute"]
    for _ in range(5):
        r = await b.post("/api/v1/referral/connect", json={"lab_id": lab["id"], "code": "RL-WRONG1"})
        assert r.status_code == 422
    r = await b.post("/api/v1/referral/connect", json={"lab_id": lab["id"], "code": lab["code"]})
    assert r.status_code == 409 and "Too many" in r.json()["error"]["message"]

    # Staff accounts can't connect; the right code connects a user account.
    r = await w["collector"].post("/api/v1/referral/connect", json={"lab_id": lab["id"], "code": lab["code"]})
    assert r.status_code == 422
    conn = await _connect(w)
    assert conn["connected"] and conn["lab"]["name"] == lab["name"]
    assert (await _connect(w))["connected"]  # repeat is harmless
    inbox = (await m.get("/api/v1/me/inbox")).json()["items"]
    assert any(i["title"] == "Connected to Partner Lab" for i in inbox)

    # Lab-rate quote.
    q = (await m.post("/api/v1/referral/quote", json={"items": [
        {"kind": "test", "id": w["tests"]["cbc"]}, {"kind": "test", "id": w["tests"]["lipid"]}]})).json()
    assert q["catalogue_paise"] == 100_000 and q["total_paise"] == 80_000

    # A new code keeps existing members connected; the old code stops working.
    old = lab["code"]
    new = (await a.post(f"/api/v1/ops/referral-labs/{lab['id']}/regenerate-code")).json()["code"]
    assert new != old
    assert (await m.get("/api/v1/referral/me")).json()["connected"]
    members = (await a.get(f"/api/v1/ops/referral-labs/{lab['id']}/members")).json()
    assert [x["name"] for x in members] == ["Partner Lab Desk"]

    # Paused lab: members can't order; reactivating restores it.
    assert (await a.patch(f"/api/v1/ops/referral-labs/{lab['id']}", json={"is_active": False})).json()["is_active"] is False
    assert (await m.post("/api/v1/referral/quote", json={"items": [{"kind": "test", "id": w["tests"]["cbc"]}]})).status_code == 409
    assert all(x["id"] != lab["id"] for x in (await m.get("/api/v1/referral/labs/search", params={"q": "sunrise"})).json())
    await a.patch(f"/api/v1/ops/referral-labs/{lab['id']}", json={"is_active": True})

    # Removing a member disconnects them.
    assert (await a.delete(f"/api/v1/ops/referral-labs/{lab['id']}/members/{members[0]['user_id']}")).status_code == 204
    assert (await m.get("/api/v1/referral/me")).json() == {"connected": False}


async def test_pickup_referral_runs_through_dispatch_collection_and_reports(ref):
    w = ref
    m, c = w["member"], w["collector"]
    await _connect(w)

    key = str(uuid.uuid4())
    order = await _order(w, mode="pickup", key=key)
    again = await _order(w, mode="pickup", key=key)
    assert again["id"] == order["id"]
    assert order["status"] == "confirmed" and order["stage"] == "awaiting_assignment"
    assert order["payment_status"] == "lab_billed" and order["total_paise"] == 80_000
    assert order["collection_fee_paise"] == 0 and order["visit_code"] is None
    assert order["referral"]["mode"] == "pickup" and order["referral"]["lab_patient_ref"] == "SUN-1001"
    assert order["address"]["house"] == "44, 2nd Main"

    # Order list and detail are the lab's only.
    listed = (await m.get("/api/v1/referral/orders")).json()
    assert listed["count"] == 1 and listed["items"][0]["patient_name"] == "Kiran Shetty"
    assert (await w["patient"].get(f"/api/v1/referral/orders/{order['id']}")).status_code == 409
    assert (await w["patient"].get(f"/api/v1/home-visits/{order['id']}")).status_code == 404

    # Dispatch sees it, tagged with the lab.
    queue = (await w["dispatcher"].get("/api/v1/ops/visits", params={"date": w["day"].isoformat(), "zone": w["zone"]})).json()
    row = next(x for x in queue["items"] if x["id"] == order["id"])
    assert row["source"] == "referral" and row["referral_lab_name"] == w["rlab"]["name"]
    ops = (await w["dispatcher"].get(f"/api/v1/ops/visits/{order['id']}")).json()
    assert ops["referral"]["lab_name"] == w["rlab"]["name"]

    # Collector at the lab: no patient identity, aftercare or payment.
    job_id = await _assign_and_arrive(w, order["id"])
    job = (await c.get(f"/api/v1/collector/jobs/{job_id}")).json()
    assert job["referral"]["lab_name"] == w["rlab"]["name"] and job["checklist_keys"] == []
    assert job["amount_due_paise"] == 0
    jobs = (await c.get("/api/v1/collector/jobs", params={"scope": "upcoming"})).json()
    assert next(j for j in jobs if j["id"] == job_id)["is_referral"] is True
    b1, b2 = (f"QXL{secrets.token_hex(4).upper()}" for _ in range(2))
    for barcode, test in ((b1, 0), (b2, 1)):
        r = await c.post(f"/api/v1/collector/jobs/{job_id}/specimens",
                         json={"barcode": barcode, "container_type": "EDTA", "booking_ids": [order["tests"][test]["booking_id"]]})
        assert r.status_code == 201, r.text
    r = await c.post(f"/api/v1/collector/jobs/{job_id}/complete", json={"outcome": "collected"})
    assert r.status_code == 200 and r.json()["status"] == "collected"

    # Normal custody into the lab.
    r = await c.post("/api/v1/manifests", json={"barcodes": [b1, b2], "destination_center_id": w["lab_center"]})
    assert r.status_code == 201, r.text
    lab = w["lab"]
    r = await lab.post(f"/api/v1/lab/manifests/{r.json()['id']}/receive", json={"barcodes": [b1, b2]})
    assert r.status_code == 200 and r.json()["missing"] == []
    assert (await lab.get(f"/api/v1/lab/specimens/{b1}")).json()["referral"]["mode"] == "pickup"
    for b in (b1, b2):
        assert (await lab.post(f"/api/v1/lab/specimens/{b}/decision", json={"decision": "accept"})).status_code == 200
    assert (await m.get(f"/api/v1/referral/orders/{order['id']}")).json()["stage"] == "at_lab"

    # Released report: the referring lab sees and opens it; nobody else does.
    report = await _release_report(w, order["id"], [t["booking_id"] for t in order["tests"]])
    reports = (await m.get("/api/v1/referral/reports")).json()
    assert [x["id"] for x in reports] == [report["id"]] and reports[0]["lab_patient_ref"] == "SUN-1001"
    assert (await m.get(f"/api/v1/referral/orders/{order['id']}")).json()["stage"] == "report_ready"
    access = (await m.post(f"/api/v1/referral/reports/{report['id']}/access")).json()
    assert access["expires_in"] > 0
    assert (await w["patient"].post(f"/api/v1/referral/reports/{report['id']}/access")).status_code == 409
    assert (await m.post(f"/api/v1/me/reports/{report['id']}/access")).status_code == 404
    assert (await m.get("/api/v1/me/reports")).json() == []
    inbox = (await m.get("/api/v1/me/inbox")).json()["items"]
    assert any(i["kind"] == "referral_report_ready" for i in inbox)

    # Can't cancel once collected.
    assert (await m.post(f"/api/v1/referral/orders/{order['id']}/cancel", json={})).status_code == 409


async def test_dropoff_referral_received_at_lab_and_billed(ref):
    w = ref
    m, lab = w["member"], w["lab"]
    await _connect(w)

    order = await _order(w, mode="dropoff")
    assert order["stage"] == "awaiting_dropoff" and order["job"] is None
    assert order["slot_label"] == "Lab drop-off"
    queue = (await w["dispatcher"].get("/api/v1/ops/visits", params={"q": order["reference"]})).json()
    assert queue["items"] == []

    pending = (await lab.get("/api/v1/lab/referral-dropoffs", params={"q": order["reference"]})).json()
    assert [x["id"] for x in pending] == [order["id"]]
    bookings = [b["booking_id"] for b in pending[0]["bookings"]]
    b1, b2 = (f"SUN{secrets.token_hex(4).upper()}" for _ in range(2))

    # Guards: unknown test, bad label, then a partial registration.
    r = await lab.post(f"/api/v1/lab/referral-dropoffs/{order['id']}/tubes",
                       json={"tubes": [{"barcode": b1, "container_type": "EDTA", "booking_ids": [str(uuid.uuid4())]}]})
    assert r.status_code == 422
    r = await lab.post(f"/api/v1/lab/referral-dropoffs/{order['id']}/tubes",
                       json={"tubes": [{"barcode": "x!", "container_type": "EDTA", "booking_ids": [bookings[0]]}]})
    assert r.status_code == 422
    r = await lab.post(f"/api/v1/lab/referral-dropoffs/{order['id']}/tubes",
                       json={"tubes": [{"barcode": b1, "container_type": "EDTA", "booking_ids": [bookings[0]]}]})
    assert r.status_code == 200 and r.json() == {"registered": [b1], "complete": False, "missing_tests": [pending[0]["bookings"][1]["name"]]}
    assert (await m.post(f"/api/v1/referral/orders/{order['id']}/cancel", json={})).status_code == 409
    r = await lab.post(f"/api/v1/lab/referral-dropoffs/{order['id']}/tubes",
                       json={"tubes": [{"barcode": b1, "container_type": "SST", "booking_ids": [bookings[1]]}]})
    assert r.status_code == 409  # label already used
    r = await lab.post(f"/api/v1/lab/referral-dropoffs/{order['id']}/tubes",
                       json={"tubes": [{"barcode": b2, "container_type": "SST", "booking_ids": [bookings[1]]}]})
    assert r.json()["complete"] is True
    detail = (await m.get(f"/api/v1/referral/orders/{order['id']}")).json()
    assert detail["status"] == "completed" and detail["stage"] == "at_lab"
    assert {s["barcode"] for s in detail["specimens"]} == {b1, b2}
    assert (await lab.get("/api/v1/lab/referral-dropoffs", params={"q": order["reference"]})).json() == []

    # A rejected drop-off tube asks the lab for a fresh one; no collector job.
    r = await lab.post(f"/api/v1/lab/specimens/{b2}/decision", json={"decision": "reject", "reason": "hemolyzed"})
    assert r.status_code == 200
    detail = (await m.get(f"/api/v1/referral/orders/{order['id']}")).json()
    assert detail["status"] == "confirmed" and detail["job"] is None
    assert any(i["kind"] == "referral_resample" for i in (await m.get("/api/v1/me/inbox")).json()["items"])
    assert [x["id"] for x in (await lab.get("/api/v1/lab/referral-dropoffs", params={"q": order["reference"]})).json()] == [order["id"]]
    assert (await lab.post(f"/api/v1/lab/specimens/{b1}/decision", json={"decision": "accept"})).status_code == 200

    # Only lab receiving can register tubes.
    r = await m.post(f"/api/v1/lab/referral-dropoffs/{order['id']}/tubes",
                     json={"tubes": [{"barcode": f"SUN{secrets.token_hex(4).upper()}", "container_type": "SST", "booking_ids": [bookings[1]]}]})
    assert r.status_code == 403

    # A fresh drop-off can be cancelled before any tube arrives.
    spare = await _order(w, mode="dropoff", items=("cbc",))
    r = await m.post(f"/api/v1/referral/orders/{spare['id']}/cancel", json={"reason": "Patient changed mind"})
    assert r.status_code == 200 and r.json()["status"] == "cancelled"

    # Monthly bill: live orders at the lab rate.
    ym = {"month": w["day"].strftime("%Y-%m")}
    month = (await w["admin"].get(f"/api/v1/ops/referral-labs/{w['rlab']['id']}/orders", params=ym)).json()
    assert month["summary"] == {"orders": 1, "tests": 2, "catalogue_paise": 100_000,
                                "billed_paise": 80_000, "discount_paise": 20_000}
    assert {o["status"] for o in month["orders"]} == {"confirmed", "cancelled"}
    billing = (await w["admin"].get("/api/v1/ops/referral-billing", params=ym)).json()
    row = next(x for x in billing["labs"] if x["lab_id"] == w["rlab"]["id"])
    assert row["orders"] == 1 and row["billed_paise"] == 80_000
    labs = (await w["admin"].get("/api/v1/ops/referral-labs", params={"q": w["zone"]})).json()
    assert labs[0]["members"] == 1


async def test_pickup_needs_a_served_area(ref):
    w = ref
    a = w["admin"]
    r = await a.post("/api/v1/ops/referral-labs", json={
        "name": f"Far Away Lab {w['zone']}", "house": "9", "locality": "Nowhere", "pincode": "999999"})
    far = r.json()
    r = await w["member"].post("/api/v1/referral/connect", json={"lab_id": far["id"], "code": far["code"]})
    assert r.status_code == 200
    body = {
        "patient": {"name": "Test Person", "phone": "9845012345"},
        "items": [{"kind": "test", "id": w["tests"]["cbc"]}],
        "mode": "pickup", "slot_date": w["day"].isoformat(), "slot_label": SLOT, "consent_accepted": True,
    }
    r = await w["member"].post("/api/v1/referral/orders", json=body)
    assert r.status_code == 422 and "drop-off" in r.json()["error"]["message"]
    body["mode"] = "dropoff"
    assert (await w["member"].post("/api/v1/referral/orders", json=body)).status_code == 201
    # Centre-only tests can't be referred, and consent is required.
    body["items"] = [{"kind": "test", "id": w["tests"]["centre_only"]}]
    assert (await w["member"].post("/api/v1/referral/orders", json=body)).status_code == 422
    body["items"] = [{"kind": "test", "id": w["tests"]["cbc"]}]
    body["consent_accepted"] = False
    assert (await w["member"].post("/api/v1/referral/orders", json=body)).status_code == 422
