"""Remove a showcase seeded by ``seed_showcase.py --production``.

Reads the manifest the seed wrote and deletes exactly what it created, plus
the records that hang off it (bookings, jobs, specimens, manifests, reports
and their PDFs, inbox messages, audit events, sessions of demo accounts).
The collector profile the showcase borrowed is restored to its previous
values. Nothing else is touched. Runs in one transaction; ``--dry-run``
prints the counts and rolls back.

    python scripts/remove_showcase.py --manifest FILE [--dry-run]
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
import uuid
from datetime import datetime
from pathlib import Path


def _load() -> tuple[argparse.Namespace, Path, dict]:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    path = Path(args.manifest)
    if not path.exists():
        sys.exit(f"No manifest at {path}.")
    return args, path, json.loads(path.read_text())


async def main(args: argparse.Namespace, m: dict) -> bool:  # noqa: PLR0915
    """Returns True when the removal was committed."""
    from sqlalchemy import text

    from app.db.session import AsyncSessionLocal

    users = [uuid.UUID(u) for u in m["created_users"]]
    started_at = datetime.fromisoformat(m["started_at"])
    restore = m.get("restore_collector_profile")
    borrowed = [uuid.UUID(restore["user_id"])] if restore else []

    async with AsyncSessionLocal() as db:

        async def ids(sql: str, **params) -> list:  # noqa: ANN003
            return [r[0] for r in (await db.execute(text(sql), params)).all()]

        async def run(label: str, sql: str, **params) -> None:  # noqa: ANN003
            n = (await db.execute(text(sql), params)).rowcount
            print(f"  {label:<34} {n}")

        visits = await ids(
            "select id from home_visits where id = any(:v) or account_id = any(:u)",
            v=[uuid.UUID(x) for x in m["visits"]],
            u=users,
        )
        bookings = await ids("select id from bookings where visit_id = any(:v)", v=visits)
        jobs = await ids("select id from collection_jobs where visit_id = any(:v)", v=visits)
        reports = await ids(
            "select id from lab_reports where visit_id = any(:v) or id = any(:r)",
            v=visits,
            r=[uuid.UUID(x) for x in m["reports"]],
        )
        specimens = await ids("select id from specimens where visit_id = any(:v)", v=visits)
        manifests = await ids(
            "select distinct manifest_id from specimens"
            " where visit_id = any(:v) and manifest_id is not null",
            v=visits,
        )
        storage = await ids("select file_path from lab_reports where id = any(:r)", r=reports)
        storage = sorted(set(storage) | set(m.get("storage_paths") or []))
        touched = [str(x) for x in (*visits, *bookings, *jobs, *reports, *specimens, *manifests)]
        touched += [*m["zones"], *m["slot_rules"]]
        print(
            f"Removing showcase: {len(visits)} visits, {len(bookings)} bookings,"
            f" {len(users)} accounts"
        )

        await run(
            "audit events",
            "delete from collect_events"
            " where visit_id = any(:v) or entity_id = any(:t) or actor_id = any(:u)",
            v=visits,
            t=touched,
            u=users,
        )
        await run(
            "LIS sync tasks",
            "delete from lis_sync_tasks where entity_id = any(:t)",
            t=[str(b) for b in (*bookings, *reports)],
        )
        await run(
            "inbox messages (other accounts)",
            "delete from inbox_messages where created_at >= :s and ("
            "data::jsonb->>'visit_id' = any(:t) or data::jsonb->>'job_id' = any(:t) "
            "or data::jsonb->>'manifest_id' = any(:t))",
            s=started_at,
            t=touched,
        )
        await run(
            "idempotency records",
            "delete from idempotency_records where actor_id = any(:u) "
            "or (actor_id = any(:b) and created_at >= :s)",
            u=users,
            b=borrowed,
            s=started_at,
        )
        await run(
            "seed sessions of borrowed account",
            "delete from sessions where user_id = any(:b) and user_agent = 'seed_showcase'",
            b=borrowed,
        )
        await run("lab reports", "delete from lab_reports where id = any(:r)", r=reports)
        await run("specimens", "delete from specimens where visit_id = any(:v)", v=visits)
        await run(
            "transport manifests", "delete from transport_manifests where id = any(:x)", x=manifests
        )
        await run(
            "bookings (+notifications, payments)",
            "delete from bookings where id = any(:b)",
            b=bookings,
        )
        await run(
            "home visits (+jobs, payments)", "delete from home_visits where id = any(:v)", v=visits
        )
        await run(
            "slot rules",
            "delete from slot_capacity_rules where id = any(:r)",
            r=[uuid.UUID(x) for x in m["slot_rules"]],
        )
        await run(
            "service areas",
            "delete from service_areas where pincode = any(:p)",
            p=m["service_areas"],
        )
        await run(
            "zones",
            "delete from service_zones where id = any(:z)",
            z=[uuid.UUID(x) for x in m["zones"]],
        )
        await run(
            "demo accounts (+profiles, sessions)", "delete from users where id = any(:u)", u=users
        )
        if restore:
            fields = {k: v for k, v in restore.items() if k != "user_id"}
            sets = ", ".join(
                f"{k} = cast(:{k} as json)"
                if k in ("working_days", "competencies")
                else f"{k} = :{k}"
                for k in fields
            )
            params = {
                k: (json.dumps(v) if k in ("working_days", "competencies") else v)
                for k, v in fields.items()
            }
            if params.get("updated_at"):
                params["updated_at"] = datetime.fromisoformat(str(params["updated_at"]))
            await run(
                "restored collector profile",
                f"update collector_profiles set {sets} where user_id = :uid",
                uid=uuid.UUID(restore["user_id"]),
                **params,
            )

        if args.dry_run:
            await db.rollback()
            print("Dry run: rolled back.")
            return False
        await db.commit()

    from app.services.storage_service import storage_service

    for p in storage:
        try:
            storage_service.delete(p)
            print(f"  deleted file {p}")
        except Exception as exc:  # noqa: BLE001
            print(f"  could not delete file {p}: {type(exc).__name__}")
    return True


if __name__ == "__main__":
    _args, _path, _manifest = _load()
    if asyncio.run(main(_args, _manifest)):
        done = _path.with_suffix(".removed.json")
        _path.rename(done)
        print(f"Showcase removed. Manifest kept as {done}")
