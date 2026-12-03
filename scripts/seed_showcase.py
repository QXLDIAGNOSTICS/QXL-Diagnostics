"""Seed a complete QXL Collect showcase through the real API.

Two modes:

**Local** (default) — on a local copy of the database (the demo kit's reset
script makes one). Refuses unless DATABASE_URL points at localhost and
ENVIRONMENT is not production. Runs ``seed_collect_demo`` (staff logins with
QXL_DEMO_PASSWORD), fills sample details on tests, and seeds the showcase.

    ENVIRONMENT=development QXL_DEMO_PASSWORD='<10+ chars>' LOCAL_STORAGE_DIR=... \\
    DATABASE_URL=postgresql+asyncpg://postgres@127.0.0.1:55432/qxl_demo \\
    python scripts/seed_showcase.py

**Production** (``--production --manifest FILE``) — adds the showcase to a
live database without touching existing data except the one collector
profile named by ``--collector-email`` (its previous values go into the
manifest so ``remove_showcase.py`` can restore them):

- no demo admin; demo dispatcher / lab accounts get random unknown passwords;
- every new account gets an unreachable +91 55555 xxxxx number unless a real
  one is given (``--patient-phone``), so no stranger receives an SMS;
- the catalogue is not modified; names and notes are marked "(Demo)";
- zones are switched off at the end unless ``--keep-zones-on``;
- run it WITHOUT SMS / e-mail / push / payment keys in the environment so
  nothing is sent while seeding.

Showcase content (both modes): zones "North Bengaluru" and "West Bengaluru"
with geofences, 8 PIN codes and slot limits; collectors for each zone and a
courier; three patients (one with two family members); eight home visits
covering every stage — awaiting dispatch, on the way, arrived away from the
pin, collected and in transit, report released, awaiting online payment,
cancelled, and declined after a competency override.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import secrets
import sys
import uuid
from datetime import UTC, datetime, timedelta
from pathlib import Path
from urllib.parse import urlparse

API = "/api/v1"
SLOT = {
    "early": "6:00 AM - 8:00 AM",
    "morning": "8:00 AM - 10:00 AM",
    "late": "10:00 AM - 12:00 PM",
    "evening": "4:00 PM - 6:00 PM",
}
NORTH = [
    [13.000, 77.545],
    [13.000, 77.610],
    [13.060, 77.625],
    [13.125, 77.620],
    [13.125, 77.560],
    [13.060, 77.540],
]
WEST = [
    [12.895, 77.470],
    [12.895, 77.545],
    [12.945, 77.560],
    [12.995, 77.555],
    [12.995, 77.495],
    [12.940, 77.465],
]
PINS = [
    # pincode, locality, zone
    ("560003", "Malleswaram", "north"),
    ("560094", "Sanjaynagar", "north"),
    ("560064", "Yelahanka", "north"),
    ("560097", "Vidyaranyapura", "north"),
    ("560040", "Vijayanagar", "west"),
    ("560072", "Nagarabhavi", "west"),
    ("560039", "Nayandahalli", "west"),
    ("560060", "Kengeri", "west"),
]
# key: (email, phone (local mode), name, role, employee code, zone, home, skills, qualification)
FIELD_STAFF = {
    "ravi": (
        "collector@demo.qxl.test",
        "+919000000001",
        "Ravi Kumar",
        "collector",
        "QXL-C-001",
        "north",
        (13.0365, 77.5735),
        ["routine_venipuncture"],
        "DMLT, 6 years",
    ),
    "arun": (
        "arun@demo.qxl.test",
        "+919000000004",
        "Arun S",
        "collector",
        "QXL-C-003",
        "north",
        (13.0050, 77.5650),
        ["routine_venipuncture", "geriatric"],
        "BSc MLT, 8 years",
    ),
    "priya": (
        "priya@demo.qxl.test",
        "+919000000003",
        "Priya N",
        "collector",
        "QXL-C-002",
        "west",
        (12.9600, 77.5250),
        ["routine_venipuncture", "pediatric"],
        "DMLT, 4 years",
    ),
    "courier": (
        "courier@demo.qxl.test",
        "+919000000002",
        "Suresh Courier",
        "courier",
        "QXL-T-001",
        "north",
        (13.0333, 77.5794),
        [],
        None,
    ),
}
# Production-only back-office actors (nobody can sign in: random password,
# unreachable phone). Local mode uses the seed_collect_demo admin instead.
OPS_STAFF = {
    "dispatch": ("dispatch-bot@demo.qxl.test", "Demo Dispatch", "dispatcher"),
    "labin": ("lab-receiving-bot@demo.qxl.test", "Demo Lab Receiving", "lab_receiving"),
    "labrep": ("lab-reporting-bot@demo.qxl.test", "Demo Lab Reporting", "lab_reporting"),
}
PATIENTS = {
    "asha": ("+919000000101", "Asha Rao", "asha@demo.qxl.test"),
    "vikram": ("+919000000102", "Vikram Shetty", "vikram@demo.qxl.test"),
    "nandini": ("+919000000103", "Nandini Iyer", "nandini@demo.qxl.test"),
}
TESTS = {
    "lipid": ("LIPID PROFILE", "Serum", "SST", True),
    "hba1c": ("HBA1C, GLYCATED HEMOGLOBIN", "Whole blood", "EDTA", False),
    "cbc": ("COMPLETE BLOOD COUNT (CBC)", "Whole blood", "EDTA", False),
    "kft": ("Kidney Function Test (KFT)", "Serum", "SST", False),
    "thyroid": ("Thyroid Profile (T3, T4, TSH)", "Serum", "SST", False),
    "vitd": ("25-Hydroxy Vitamin D", "Serum", "SST", False),
    "lft": ("Liver Function Test (LFT)", "Serum", "SST", False),
}


def _args() -> argparse.Namespace:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("--production", action="store_true", help="seed a live database (see above)")
    ap.add_argument("--manifest", help="where to write the manifest of everything created")
    ap.add_argument(
        "--collector-email", help="existing collector account to use as the North collector"
    )
    ap.add_argument("--patient-email", help="e-mail for the main demo patient account")
    ap.add_argument("--patient-phone", help="mobile number you own for the main demo patient")
    ap.add_argument("--keep-zones-on", action="store_true", help="leave the demo zones bookable")
    return ap.parse_args()


def _guard(args: argparse.Namespace) -> str | None:
    from app.core.config import settings

    host = urlparse(settings.DATABASE_URL.replace("+asyncpg", "")).hostname
    if not args.production:
        if settings.ENVIRONMENT == "production" or os.getenv("ENVIRONMENT") == "production":
            sys.exit("Refusing to seed demo data in production without --production.")
        if host not in ("127.0.0.1", "localhost"):
            sys.exit(
                f"Refusing: DATABASE_URL points at {host!r}; use --production for a live database."
            )
        password = os.getenv("QXL_DEMO_PASSWORD", "")
        if len(password) < 10:
            sys.exit("Set QXL_DEMO_PASSWORD (10+ characters).")
        return password
    if not args.manifest or not args.collector_email or not args.patient_email:
        sys.exit("--production needs --manifest, --collector-email and --patient-email.")
    if Path(args.manifest).exists():
        sys.exit(f"{args.manifest} exists: the showcase is already seeded there. Remove it first.")
    live_keys = [
        k
        for k in (
            "NETTYFISH_API_KEY",
            "SMTP_HOST",
            "FCM_SERVICE_ACCOUNT_JSON",
            "RAZORPAY_KEY_SECRET",
            "EXOTEL_API_TOKEN",
        )
        if getattr(settings, k, "")
    ]
    if live_keys:
        sys.exit(
            f"Unset {', '.join(live_keys)} first: seeding must not send SMS, e-mail, push"
            " or payments."
        )
    return None


def _pdf(lines: list[str]) -> bytes:
    """A one-page PDF with plain text lines (no external libraries)."""
    text = ["BT", "/F1 11 Tf", "50 790 Td", "15 TL"]
    for i, line in enumerate(lines):
        safe = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        size = "/F1 15 Tf " if i == 0 else ("/F1 11 Tf " if i == 1 else "")
        text.append(f"{size}({safe}) Tj T*")
    text.append("ET")
    stream = "\n".join(text).encode()
    objs = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R "
        b"/Resources << /Font << /F1 5 0 R >> >> >>",
        b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for n, body in enumerate(objs, start=1):
        offsets.append(len(out))
        out += f"{n} 0 obj\n".encode() + body + b"\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode()
    for off in offsets:
        out += f"{off:010d} 00000 n \n".encode()
    out += f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    return bytes(out)


class Api:
    """Signed-in API client for one user, through the real ASGI app."""

    def __init__(self, client, label: str) -> None:  # noqa: ANN001
        self.c = client
        self.label = label

    async def call(self, method: str, path: str, expect=(200, 201), **kw):  # noqa: ANN001, ANN003
        r = await self.c.request(method, API + path, **kw)
        if r.status_code not in expect:
            raise SystemExit(f"[{self.label}] {method} {path} -> {r.status_code}: {r.text[:400]}")
        return r.json() if r.content else None

    async def post(self, path: str, body=None, **kw):  # noqa: ANN001, ANN003
        headers = {"Idempotency-Key": str(uuid.uuid4())}
        return await self.call(
            "POST", path, json=body if body is not None else {}, headers=headers, **kw
        )


async def _client(db, user, label: str) -> Api:  # noqa: ANN001
    from httpx import ASGITransport, AsyncClient

    from app.core.config import settings
    from app.main import app
    from app.services import session_service

    token = await session_service.create_session(
        db, user, user_agent="seed_showcase", ip_address="127.0.0.1"
    )
    c = AsyncClient(transport=ASGITransport(app=app), base_url="http://demo.local", timeout=60)
    c.cookies.set(settings.SESSION_COOKIE_NAME, token)
    return Api(c, label)


async def _unreachable_phone(db, used: set[str]) -> str:  # noqa: ANN001
    """+91 55555 xxxxx: Indian mobile numbers never start with 5, so no SMS
    to these can reach a person."""
    from sqlalchemy import select

    from app.models.user import User

    for n in range(1, 99999):
        phone = f"+9155555{n:05d}"
        if phone in used:
            continue
        if (await db.execute(select(User.id).where(User.phone == phone))).first() is None:
            used.add(phone)
            return phone
    raise SystemExit("No free demo phone number.")


async def main() -> None:  # noqa: C901, PLR0912, PLR0915
    args = _args()
    password = _guard(args)
    prod = args.production
    mark = " (Demo)" if prod else ""
    started_at = datetime.now(UTC)

    import importlib

    from sqlalchemy import select

    from app.core.security import hash_password, normalize_phone_number
    from app.db.session import AsyncSessionLocal
    from app.models.catalog import Center, TestCatalog
    from app.models.collect import CollectorProfile, HomeVisit
    from app.models.user import User
    from app.services.collect.common import today_ist

    manifest: dict = {
        "started_at": started_at.isoformat(),
        "created_users": [],
        "created_collector_profiles": [],
        "restore_collector_profile": None,
        "zones": [],
        "service_areas": [],
        "slot_rules": [],
        "visits": [],
        "reports": [],
        "storage_paths": [],
    }

    def save_manifest() -> None:
        if args.manifest:
            path = Path(args.manifest)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(json.dumps(manifest, indent=2, default=str))
            os.chmod(path, 0o600)

    if not prod:
        base = importlib.import_module("scripts.seed_collect_demo")
        await base.main()  # admin, dispatcher, lab, Ravi, courier + sample details

    d1 = today_ist() + timedelta(days=1)
    d2 = today_ist() + timedelta(days=2)
    d3 = today_ist() + timedelta(days=3)
    used_phones: set[str] = set()

    async with AsyncSessionLocal() as db:
        marker = PATIENTS["asha"][2] if not prod else args.patient_email.strip().lower()
        if (await db.execute(select(User).where(User.email == marker))).scalar_one_or_none():
            sys.exit(f"{marker} already exists: the showcase is already seeded. Remove it first.")

        def new_user(**kw) -> User:  # noqa: ANN003
            u = User(**kw)
            db.add(u)
            return u

        async def fresh_password() -> str:
            return password if not prod else secrets.token_urlsafe(24)

        # ── Field staff ──────────────────────────────────────────────────
        staff: dict[str, User] = {}
        for key, (email, phone, name, role, code, zone, home, skills, qual) in FIELD_STAFF.items():
            if prod and key == "ravi":
                user = (
                    await db.execute(
                        select(User).where(User.email == args.collector_email.strip().lower())
                    )
                ).scalar_one_or_none()
                if user is None or user.role != "collector" or not user.is_active:
                    sys.exit(f"{args.collector_email} is not an active collector account.")
                profile = await db.get(CollectorProfile, user.id)
                if profile is None:
                    sys.exit(
                        f"{args.collector_email} has no collector profile;"
                        " create it in the portal first."
                    )
                manifest["restore_collector_profile"] = {
                    "user_id": str(user.id),
                    **{
                        f: getattr(profile, f)
                        for f in (
                            "zone",
                            "shift_start",
                            "shift_end",
                            "working_days",
                            "max_daily_jobs",
                            "is_active",
                            "on_duty",
                            "home_lat",
                            "home_lng",
                            "competencies",
                            "qualification",
                            "updated_at",
                        )
                    },
                }
            else:
                if prod:
                    email = email.replace("@demo.qxl.test", "-showcase@demo.qxl.test")
                    phone = await _unreachable_phone(db, used_phones)
                    name = name + mark
                    code = code.replace("QXL-", "DEMO-")
                user = (
                    await db.execute(select(User).where(User.email == email))
                ).scalar_one_or_none()
                if user is None:
                    user = new_user(email=email, phone=phone, name=name, role=role)
                    await db.flush()
                    manifest["created_users"].append(str(user.id))
                user.role, user.name = role, name
                user.password_hash = hash_password(await fresh_password())
                user.is_email_verified = user.is_phone_verified = user.is_active = True
                user.must_change_password = False
                profile = await db.get(CollectorProfile, user.id)
                if profile is None:
                    profile = CollectorProfile(user_id=user.id, employee_code=code)
                    db.add(profile)
                    manifest["created_collector_profiles"].append(str(user.id))
                profile.display_name, profile.contact_phone = name, phone
                profile.competencies, profile.qualification = skills, qual
            profile.zone = zone
            profile.shift_start, profile.shift_end = "06:00", "21:00"
            profile.working_days = [0, 1, 2, 3, 4, 5, 6]
            profile.max_daily_jobs, profile.is_active, profile.on_duty = 12, True, True
            profile.home_lat, profile.home_lng = home
            if prod and key == "ravi":
                profile.competencies = sorted(
                    set(profile.competencies or []) | {"routine_venipuncture"}
                )
            staff[key] = user

        # ── Back-office actors ───────────────────────────────────────────
        ops: dict[str, User] = {}
        if prod:
            for key, (email, name, role) in OPS_STAFF.items():
                u = new_user(
                    email=email,
                    phone=await _unreachable_phone(db, used_phones),
                    name=name,
                    role=role,
                )
                u.password_hash = hash_password(secrets.token_urlsafe(24))
                u.is_email_verified = u.is_phone_verified = u.is_active = True
                u.must_change_password = False
                await db.flush()
                manifest["created_users"].append(str(u.id))
                ops[key] = u
        else:
            admin = (
                await db.execute(select(User).where(User.email == "admin@demo.qxl.test"))
            ).scalar_one()
            ops = {"dispatch": admin, "labin": admin, "labrep": admin}

        # ── Tests used by the visits ─────────────────────────────────────
        test_ids: dict[str, str] = {}
        for key, (name, sample, container, fasting) in TESTS.items():
            test = (
                (
                    await db.execute(
                        select(TestCatalog).where(
                            TestCatalog.name == name, TestCatalog.is_active.is_(True)
                        )
                    )
                )
                .scalars()
                .first()
            )
            if test is None:
                sys.exit(f"Test {name!r} not found in the catalogue.")
            if not prod:  # never change the live catalogue
                test.home_collection_available = True
                test.sample_type, test.container_type = sample, container
                test.fasting_required = test.fasting_required or fasting
            elif not test.home_collection_available:
                sys.exit(f"{name!r} isn't available for home collection in this catalogue.")
            test_ids[key] = str(test.id)

        centres = {c.name: c for c in (await db.execute(select(Center))).scalars()}
        north_lab = next(c for n, c in centres.items() if n.startswith("Sanjaynagar"))
        west_lab = next(c for n, c in centres.items() if n.startswith("Kengeri"))

        # ── Patients ─────────────────────────────────────────────────────
        patients: dict[str, User] = {}
        for key, (phone, name, email) in PATIENTS.items():
            if prod:
                if key == "asha":
                    email = args.patient_email.strip().lower()
                    phone = (
                        normalize_phone_number(args.patient_phone)
                        if args.patient_phone
                        else await _unreachable_phone(db, used_phones)
                    )
                    if (await db.execute(select(User.id).where(User.phone == phone))).first():
                        sys.exit(f"{phone} already belongs to another account.")
                else:
                    email = email.replace("@demo.qxl.test", "-showcase@demo.qxl.test")
                    phone = await _unreachable_phone(db, used_phones)
                name = name + mark
            u = new_user(phone=phone, name=name, email=email, role="patient")
            u.is_phone_verified = u.is_active = True
            await db.flush()
            if prod:
                manifest["created_users"].append(str(u.id))
            patients[key] = u
        await db.commit()
        save_manifest()

        adm = await _client(db, ops["dispatch"], "dispatch")
        lab_in = await _client(db, ops["labin"], "lab-receiving")
        lab_rep = await _client(db, ops["labrep"], "lab-reporting")
        ravi = await _client(db, staff["ravi"], "ravi")
        arun = await _client(db, staff["arun"], "arun")
        priya = await _client(db, staff["priya"], "priya")
        courier = await _client(db, staff["courier"], "courier")
        pts = {k: await _client(db, u, k) for k, u in patients.items()}
        courier_code = (await db.get(CollectorProfile, staff["courier"].id)).employee_code

    try:
        # ── Zones, PIN codes and slot limits ──────────────────────────────
        existing_pins = {a["pincode"] for a in await adm.call("GET", "/ops/service-areas")}
        z = await adm.post(
            "/ops/zones",
            {
                "code": "north",
                "name": "North Bengaluru" + mark,
                "polygon": NORTH,
                "lab_center_id": str(north_lab.id),
                "notes": "Malleswaram, Sanjaynagar, Yelahanka, Vidyaranyapura. Demo geofence.",
            },
        )
        manifest["zones"].append(z["id"])
        z = await adm.post(
            "/ops/zones",
            {
                "code": "west",
                "name": "West Bengaluru" + mark,
                "polygon": WEST,
                "lab_center_id": str(west_lab.id),
                "collection_fee_paise": 0,
                "notes": "Vijayanagar, Nagarabhavi, Kengeri. Free home collection (demo).",
            },
        )
        manifest["zones"].append(z["id"])
        for pincode, locality, zone in PINS:
            if prod and pincode in existing_pins:
                continue  # never take over a PIN that's already configured
            lab = north_lab if zone == "north" else west_lab
            await adm.call(
                "PUT",
                "/ops/service-areas",
                json={
                    "pincode": pincode,
                    "locality": locality,
                    "zone": zone,
                    "lab_center_id": str(lab.id),
                },
            )
            manifest["service_areas"].append(pincode)
        if not prod:
            for zn in await adm.call("GET", "/ops/zones"):
                if zn["code"] == "demo":  # from seed_collect_demo; its PIN now belongs to "west"
                    await adm.call("PATCH", f"/ops/zones/{zn['id']}", json={"is_active": False})
        for rule in (
            {
                "scope": "home",
                "zone": "north",
                "slot_label": SLOT["early"],
                "capacity": 4,
                "note": "Early slot capped: fasting rush (demo)",
            },
            {
                "scope": "home",
                "zone": "north",
                "weekday": 6,
                "capacity": 2,
                "note": "Sunday skeleton crew (demo)",
            },
            {
                "scope": "home",
                "zone": "north",
                "rule_date": d3.isoformat(),
                "slot_label": SLOT["evening"],
                "capacity": 0,
                "note": "Staff training (demo)",
            },
            {
                "scope": "home",
                "zone": "west",
                "slot_label": SLOT["early"],
                "capacity": 3,
                "note": "West early slot (demo)",
            },
        ):
            r = await adm.call("PUT", "/ops/slot-rules", json=rule)
            manifest["slot_rules"].append(r["id"])
        save_manifest()

        # ── Patients: profiles and pinned addresses ───────────────────────
        async def profile(p: Api, full_name: str, dob: str, gender: str, relation: str) -> dict:
            return await p.post(
                "/me/profiles",
                {
                    "full_name": full_name + mark,
                    "date_of_birth": dob,
                    "gender": gender,
                    "relation": relation,
                },
            )

        async def address(
            p: Api,
            label: str,
            house: str,
            locality: str,
            pincode: str,
            lat: float,
            lng: float,
            landmark: str | None = None,
            instructions: str | None = None,
        ) -> dict:
            return await p.post(
                "/me/addresses",
                {
                    "label": label,
                    "house": house,
                    "locality": locality,
                    "pincode": pincode,
                    "lat": lat,
                    "lng": lng,
                    "landmark": landmark,
                    "instructions": instructions,
                    "is_default": label == "Home",
                },
            )

        asha_self = await profile(pts["asha"], "Asha Rao", "1988-04-12", "female", "self")
        asha_dad = await profile(pts["asha"], "Raghav Rao", "1949-02-01", "male", "parent")
        asha_kid = await profile(pts["asha"], "Meera Rao", "2016-08-20", "female", "child")
        vikram = await profile(pts["vikram"], "Vikram Shetty", "1979-11-02", "male", "self")
        nandini = await profile(pts["nandini"], "Nandini Iyer", "1992-06-15", "female", "self")
        a_home = await address(
            pts["asha"],
            "Home",
            "No. 14, 2nd Cross",
            "Sanjaynagar",
            "560094",
            13.0335,
            77.5775,
            "Near RMV 2nd Stage bus stop",
            "Blue gate, first floor",
        )
        a_parents = await address(
            pts["asha"],
            "Parents",
            "No. 7, 11th Cross",
            "Malleswaram",
            "560003",
            13.0035,
            77.5685,
            "Opposite Malleswaram ground",
        )
        v_home = await address(
            pts["vikram"],
            "Home",
            "No. 220, 6th Main",
            "Vijayanagar",
            "560040",
            12.9716,
            77.5300,
            "Behind Vijayanagar metro",
        )
        n_home = await address(
            pts["nandini"],
            "Home",
            "Flat 3B, Lake View Apartments",
            "Yelahanka",
            "560064",
            13.1000,
            77.5950,
            "Near Yelahanka lake",
            "Call from the gate",
        )

        def addr(a: dict) -> dict:
            keys = (
                "house",
                "street",
                "locality",
                "city",
                "pincode",
                "landmark",
                "instructions",
                "lat",
                "lng",
            )
            return {k: a.get(k) for k in keys}

        async def book(
            p: Api,
            prof: dict,
            address_: dict,
            tests: list[str],
            day,
            slot: str,
            mode: str = "pay_on_visit",
            notes: str | None = None,
        ) -> dict:
            if prod:
                notes = "[DEMO] " + (notes or "Showcase visit")
            v = await p.post(
                "/home-visits",
                {
                    "profile_id": prof["id"],
                    "items": [{"kind": "test", "id": test_ids[t]} for t in tests],
                    "address": addr(address_),
                    "slot_date": day.isoformat(),
                    "slot_label": SLOT[slot],
                    "payment_mode": mode,
                    "consent_accepted": True,
                    "notes": notes,
                },
            )
            manifest["visits"].append(v["id"])
            save_manifest()
            return v

        async def job_of(c: Api, visit: dict) -> str:
            for scope in ("today", "upcoming"):
                for j in await c.call("GET", "/collector/jobs", params={"scope": scope}):
                    if j["visit_reference"] == visit["reference"]:
                        return j["id"]
            raise SystemExit(f"No job for {visit['reference']}")

        async def collect(
            c: Api, visit: dict, dob: str, pin: tuple[float, float], prefix: str, mode: str
        ) -> list[str]:
            job = await job_of(c, visit)
            await c.post(f"/collector/jobs/{job}/acknowledge")
            await c.post(
                f"/collector/jobs/{job}/start", {"lat": pin[0] + 0.012, "lng": pin[1] - 0.004}
            )
            await c.post(
                f"/collector/jobs/{job}/location",
                {
                    "points": [
                        {"lat": pin[0] + 0.006, "lng": pin[1] - 0.002, "accuracy_m": 9},
                        {"lat": pin[0] + 0.0004, "lng": pin[1], "accuracy_m": 6},
                    ]
                },
            )
            await c.post(
                f"/collector/jobs/{job}/arrive", {"lat": pin[0] + 0.0002, "lng": pin[1] + 0.0001}
            )
            await c.post(
                f"/collector/jobs/{job}/verify-identity",
                {"name_confirmed": True, "stated_dob": dob, "visit_code": visit["visit_code"]},
            )
            detail = await c.call("GET", f"/collector/jobs/{job}")
            by_container: dict[str, list[str]] = {}
            for req in detail["requirements"]:
                by_container.setdefault(req.get("container_type") or "EDTA", []).append(
                    req["booking_id"]
                )
            barcodes = []
            for i, (container, ids) in enumerate(sorted(by_container.items()), start=1):
                barcode = f"{prefix}{i:02d}"
                await c.post(
                    f"/collector/jobs/{job}/specimens",
                    {
                        "barcode": barcode,
                        "container_type": container,
                        "booking_ids": ids,
                        "volume_ml": 4,
                    },
                )
                barcodes.append(barcode)
            body = {
                "outcome": "collected",
                "checklist": {k: True for k in detail["checklist_keys"]},
            }
            if detail["amount_due_paise"]:
                body["payment"] = {
                    "mode": mode,
                    "amount_paise": detail["amount_due_paise"],
                    "reference": "UPI-DEMO-" + prefix if mode == "upi" else None,
                }
            await c.post(f"/collector/jobs/{job}/complete", body)
            return barcodes

        run = uuid.uuid4().hex[:4].upper()

        # V1 — awaiting dispatch (live demo: assign it from the admin portal).
        await book(
            pts["asha"],
            asha_self,
            a_home,
            ["lipid", "hba1c"],
            d1,
            "early",
            notes="Fasting since 10 pm. Please ring the bell twice.",
        )

        # V2 — geriatric patient; Arun assigned, on the way.
        v2 = await book(
            pts["asha"],
            asha_dad,
            a_parents,
            ["cbc", "kft"],
            d1,
            "morning",
            notes="Elderly patient, please be gentle.",
        )
        await adm.post(f"/ops/visits/{v2['id']}/assign", {"collector_id": str(staff["arun"].id)})
        j2 = await job_of(arun, v2)
        await arun.post(f"/collector/jobs/{j2}/acknowledge")
        await arun.post(f"/collector/jobs/{j2}/start", {"lat": 13.0180, "lng": 77.5640})
        await arun.post(
            f"/collector/jobs/{j2}/location",
            {"points": [{"lat": 13.0110, "lng": 77.5668, "accuracy_m": 8}]},
        )

        # V3 — West: auto-assigned to Priya, arrived ~300 m from the pin with a reason.
        v3 = await book(pts["vikram"], vikram, v_home, ["thyroid"], d1, "morning")
        await adm.post(f"/ops/visits/{v3['id']}/assign", {"collector_id": str(staff["priya"].id)})
        j3 = await job_of(priya, v3)
        await priya.post(f"/collector/jobs/{j3}/acknowledge")
        await priya.post(f"/collector/jobs/{j3}/start", {"lat": 12.9600, "lng": 77.5250})
        await priya.call(
            "POST",
            f"/collector/jobs/{j3}/arrive",
            expect=(409,),
            json={"lat": 12.9743, "lng": 77.5300},
        )
        await priya.post(
            f"/collector/jobs/{j3}/arrive",
            {"lat": 12.9743, "lng": 77.5300, "reason": "Patient met me at a different spot"},
        )

        # V4 — North collector collects (UPI), hands straight to the Sanjaynagar lab (in transit).
        v4 = await book(pts["nandini"], nandini, n_home, ["vitd"], d1, "late")
        await adm.post(f"/ops/visits/{v4['id']}/assign", {"collector_id": str(staff["ravi"].id)})
        b4 = await collect(ravi, v4, "1992-06-15", (13.1000, 77.5950), f"QXLD{run}A", "upi")
        await ravi.post(
            "/manifests",
            {
                "barcodes": b4,
                "destination_center_id": str(north_lab.id),
                "seal_intact": True,
                "container_ref": f"BAG-{run}-1",
                "temperature_note": "Cool box, 4-8 °C",
            },
        )

        # V5 — collected (cash), courier carries it, lab accepts, report released.
        v5 = await book(pts["asha"], asha_self, a_home, ["lft"], d1, "evening")
        await adm.post(f"/ops/visits/{v5['id']}/assign", {"collector_id": str(staff["ravi"].id)})
        b5 = await collect(ravi, v5, "1988-04-12", (13.0335, 77.5775), f"QXLD{run}B", "cash")
        m5 = await ravi.post(
            "/manifests",
            {
                "barcodes": b5,
                "handover_to_code": courier_code,
                "seal_intact": True,
                "container_ref": f"BAG-{run}-2",
            },
        )
        await courier.post(f"/manifests/{m5['id']}/accept", {"barcodes": b5, "seal_intact": True})
        await courier.post(
            f"/manifests/{m5['id']}/transfer", {"destination_center_id": str(north_lab.id)}
        )
        await lab_in.post(
            f"/lab/manifests/{m5['id']}/receive", {"barcodes": b5, "seal_intact": True}
        )
        for b in b5:
            await lab_in.post(f"/lab/specimens/{b}/decision", {"decision": "accept"})
        v5d = await pts["asha"].call("GET", f"/home-visits/{v5['id']}")
        ids5 = [t["booking_id"] for t in v5d["tests"]]
        for bid in ids5:
            await lab_rep.post(
                f"/lab/bookings/{bid}/status",
                {"lab_status": "under_review", "lis_accession": f"ITD-DEMO-{run}"},
            )
        pdf = _pdf(
            [
                "QXL Diagnostics - SYNTHETIC DEMO REPORT (not a clinical result)",
                "Liver Function Test (LFT)",
                f"Patient: Asha Rao{mark}   DOB: 12-04-1988   Visit: {v5['reference']}",
                f"ITDOSE accession: ITD-DEMO-{run}   Specimen: {', '.join(b5)}",
                "",
                "Test                         Result     Units     Reference range",
                "Total bilirubin              0.8        mg/dL     0.3 - 1.2",
                "Direct bilirubin             0.2        mg/dL     0.0 - 0.3",
                "SGOT (AST)                   24         U/L       5 - 40",
                "SGPT (ALT)                   28         U/L       7 - 56",
                "Alkaline phosphatase         82         U/L       44 - 147",
                "Total protein                7.1        g/dL      6.0 - 8.3",
                "Albumin                      4.3        g/dL      3.5 - 5.0",
                "",
                "Authorised by: Dr Demo Pathologist, MD (Pathology)",
                "This document is generated for software demonstration only.",
            ]
        )
        rep = await lab_rep.call(
            "POST",
            "/lab/reports",
            data={
                "visit_id": v5["id"],
                "booking_ids": json.dumps(ids5),
                "title": "Liver Function Test (LFT)",
                "authorized_by_name": "Dr Demo Pathologist",
                "lis_accession": f"ITD-DEMO-{run}",
                "authorized_at": today_ist().isoformat() + "T08:30:00+05:30",
            },
            files={"file": ("lft-demo.pdf", pdf, "application/pdf")},
        )
        manifest["reports"].append(rep["id"])
        save_manifest()
        await lab_rep.post(f"/lab/reports/{rep['id']}/release")

        # V6 — online payment pending (shows "Pay now" in the app).
        await book(pts["vikram"], vikram, v_home, ["lipid"], d2, "early", mode="online")

        # V7 — booked, then cancelled by the patient.
        v7 = await book(pts["nandini"], nandini, n_home, ["cbc"], d2, "morning")
        await pts["nandini"].post(
            f"/home-visits/{v7['id']}/cancel", {"reason": "Travelling that day"}
        )

        # V8 — child needs a paediatric collector: assigned by override, then declined.
        v8 = await book(
            pts["asha"],
            asha_kid,
            a_home,
            ["cbc"],
            d1,
            "late",
            notes="Child is 10. Numbing cream applied 30 min before.",
        )
        await adm.call(
            "POST",
            f"/ops/visits/{v8['id']}/assign",
            expect=(409,),
            json={"collector_id": str(staff["ravi"].id)},
        )
        await adm.post(
            f"/ops/visits/{v8['id']}/assign",
            {
                "collector_id": str(staff["ravi"].id),
                "override": True,
                "reason": "Only North collector free; parent will be present",
            },
        )
        j8 = await job_of(ravi, v8)
        await ravi.post(f"/collector/jobs/{j8}/decline", {"reason": "Clash with another visit"})

        # Production: the demo PIN codes must not take real bookings.
        if prod and not args.keep_zones_on:
            for zid in manifest["zones"]:
                await adm.call("PATCH", f"/ops/zones/{zid}", json={"is_active": False})
    finally:
        save_manifest()
        for api in (adm, lab_in, lab_rep, ravi, arun, priya, courier, *pts.values()):
            await api.c.aclose()

    async with AsyncSessionLocal() as db:
        from app.models.collect import LabReport

        for rid in manifest["reports"]:
            r = await db.get(LabReport, uuid.UUID(rid))
            if r is not None:
                manifest["storage_paths"].append(r.file_path)
        save_manifest()
        refs = (
            await db.execute(
                select(HomeVisit.reference, HomeVisit.status)
                .where(HomeVisit.id.in_([uuid.UUID(v) for v in manifest["visits"]]))
                .order_by(HomeVisit.created_at)
            )
        ).all()
    print(f"Showcase ready for {d1:%a %d %b} / {d2:%a %d %b}: {len(refs)} home visits")
    for ref, status in refs:
        print(f"  {ref}  {status}")
    if args.manifest:
        print(f"Manifest: {args.manifest}")


if __name__ == "__main__":
    asyncio.run(main())
