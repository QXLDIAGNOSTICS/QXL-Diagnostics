# Showcase data (demos)

`scripts/seed_showcase.py` builds a complete QXL Collect showcase through the real
API, so every timeline, inbox message, alert and audit event is genuine.
`scripts/remove_showcase.py` takes a production showcase out again.

## What it creates

- Zones **North Bengaluru** and **West Bengaluru** with geofences, 8 PIN codes routed
  to the Sanjaynagar and Kengeri labs, and slot limits (capped early slot, Sunday
  limit, a closed training slot).
- Collectors for each zone (one geriatric, one paediatric) and a courier, rostered
  06:00–21:00 with home locations.
- Three patients (one with a parent and a child) with map-pinned addresses.
- Eight home visits covering every stage: awaiting dispatch, on the way, arrived away
  from the pin, collected and in transit to the lab, report released (synthetic PDF),
  awaiting online payment, cancelled, and declined after a competency override.

## Local database

```bash
ENVIRONMENT=development QXL_DEMO_PASSWORD='<10+ chars>' LOCAL_STORAGE_DIR=/path/files \
DATABASE_URL=postgresql+asyncpg://postgres@127.0.0.1:55432/qxl_demo \
python scripts/seed_showcase.py
```

Refuses to run unless the database is on localhost. Creates staff logins (via
`seed_collect_demo.py`) with `QXL_DEMO_PASSWORD` and fills sample details on tests.

## Production

```bash
ENVIRONMENT=production NETTYFISH_API_KEY= SMTP_HOST= FCM_SERVICE_ACCOUNT_JSON= \
RAZORPAY_KEY_SECRET= EXOTEL_API_TOKEN= BOOKING_SLOTS="<the live slot list>" \
python scripts/seed_showcase.py --production --manifest showcase.json \
  --collector-email <existing collector> --patient-email <demo patient e-mail> \
  [--patient-phone <a number you own>] [--keep-zones-on]
```

- Take a database backup first.
- It refuses while SMS, e-mail, push, payment or calling keys are set, so nothing is
  sent while seeding. Later visit updates are sent normally by the live server.
- New accounts get `+91 55555 xxxxx` numbers (Indian mobiles never start with 5) and
  random passwords, so they can't be signed into and no stranger receives their SMS.
  Only `--patient-phone` and the existing collector can sign in to the apps.
- No demo admin is created and the catalogue is not changed. Names and notes are
  marked "(Demo)". Zones are switched off at the end unless `--keep-zones-on`.
- The existing collector's profile is moved to the North zone; its previous values
  go into the manifest. Seeding signs that collector out of the Collector app once.

Remove it:

```bash
python scripts/remove_showcase.py --manifest showcase.json --dry-run
python scripts/remove_showcase.py --manifest showcase.json
```

It deletes exactly what the manifest lists plus everything hanging off it (bookings,
jobs, specimens, manifests, reports and their PDFs, inbox messages, audit events,
idempotency records) in one transaction, and restores the borrowed collector profile.
Rehearsed on a copy of production: afterwards every table matched the backup except
the collector's revoked session.
