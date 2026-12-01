# QXL Collect — home collection, dispatch, custody and report release

Additive extension of the FastAPI backend. Existing website contracts are unchanged:
a website booking is still one `bookings` row per test/package. The mobile apps and the
ops portal group those rows under a **home visit**.

## Identifiers

| Thing | Table | Human reference |
|---|---|---|
| Account | `users` | — |
| Patient (family member) | `patient_profiles` | `QXL-PAT-XXXXXX` |
| Home visit (order) | `home_visits` | `QXL-HC-YYMMDD-XXXX` |
| Test order line | `bookings` (`visit_id` set) | booking UUID |
| Field job (one per attempt) | `collection_jobs` | `QXL-JOB-XXXXXX` |
| Physical specimen | `specimens` | the scanned pre-printed barcode |
| Transport manifest | `transport_manifests` | `QXL-MFT-YYMMDD-XXXX` |
| Online payment | `payments` (Razorpay) | Razorpay order/payment ids |
| Offline payment | `visit_payments` | cash / UPI reference |
| LIS accession | `bookings.lis_accession` | ITDOSE number |
| Report | `lab_reports` (versioned) | `QXL-RPT-XXXXXX` |

## Separate status machines

- **Visit** (`home_visits.status`): `pending_payment` → `confirmed` → `completed`; `cancelled`.
  Pay-at-collection visits are `confirmed` immediately.
- **Payment** (`bookings.payment_status`): `unpaid | pending | paid | failed | refunded | pay_on_visit`.
  Only a verified Razorpay signature/webhook or a collector-recorded offline payment sets `paid`.
- **Field job** (`collection_jobs.status`): `unassigned → assigned → acknowledged → en_route →
  arrived → collected | partially_collected | unsuccessful`; `cancelled` (reassigned, visit
  cancelled). A recollection is a new job with `kind = recollection`.
- **Specimen** (`specimens.status`): `collected → handed_over → in_transit → received →
  accepted | rejected | on_hold`; `missing`, `damaged`.
- **Lab, per test** (`bookings.lab_status`): `not_received | received | in_progress | under_review |
  partial | delayed | on_hold | authorized`.
- **Report** (`lab_reports.status`): `draft → released`; `superseded` (amended), `revoked`.
  Patients only ever see `released` reports whose authorization was recorded.

Every transition is written to `collect_events` (entity, from → to, actor user + role, time,
location when relevant, JSON details). That table is the audit trail and the patient timeline.

## Roles

New built-in staff roles (strings on `users.role`, like the existing ones):
`collector` (phlebotomist), `courier`, `dispatcher`, `lab_receiving`, `lab_reporting`.
Admin/super-admin pass every check. Ops portal permissions: `dispatch.manage`,
`lab.receive`, `lab.report`, `collect.metrics`.

## Rules enforced server-side

- Home visits require sign-in, a profile with **date of birth**, a serviceable PIN code
  (`service_areas`), home-collection-eligible active items, and a slot with capacity.
- `POST /home-visits` and every collector mutation accept an `Idempotency-Key`; replays return
  the first result (no duplicate visits, specimens, payments or status jumps).
- Slot capacity counts **visits**, not tests: `collectors on shift in the zone ×
  VISITS_PER_COLLECTOR_PER_SLOT`, falling back to `HOME_VISIT_DEFAULT_SLOT_CAPACITY` when a
  zone has no collector rosters yet.
- Collection cannot complete unless identity was verified (full name + DOB; optional 4-digit
  visit code) on that job. Failed checks are recorded and block completion.
- A barcode can be bound to exactly one specimen, ever. A recollection gets a new barcode and
  `recollect_of_id` points to the rejected specimen.
- Live location is accepted only from the assigned collector while the job is `en_route` or
  `arrived`; patients can read it only for their own visit in those states; points older than
  10 minutes are not shown.
- **Dispatch never double-books.** A manual assignment is refused (409 `assignment_conflict`, with
  the reasons in `detail.problems`) when the collector works another zone, isn't rostered for the
  slot, already has `VISITS_PER_COLLECTOR_PER_SLOT` visits in it, has reached their day limit or
  lacks a needed competency. The dispatcher can still assign with `override: true` and a reason;
  both are kept in the visit history. Auto-assign only picks collectors with no problems.
- **Collectors accept or decline.** An assigned job is accepted (`acknowledge`) or declined with a
  reason (`decline`); a declined job goes back to the unassigned queue and dispatch gets a high
  `declined` alert with the reason.
- **Arrival is geofenced.** When the address has a map pin, `arrive` needs the collector's GPS
  within `ARRIVAL_RADIUS_METRES` (default 100 m). Outside it, or with no GPS, the API returns 409
  `arrival_outside_fence` with `detail.distance_m`; the app asks why and resends with `reason`.
  The distance and reason are stored on the job and raise an `arrived_away_from_pin` alert.
- **Calls are masked when Exotel is set up.** `POST /collector/jobs/{id}/call` and
  `POST /home-visits/{id}/call-collector` place an Exotel click-to-call from the QXL virtual number
  (`EXOTEL_*` settings): the caller's phone rings first, then the other side is connected, and
  neither sees the other's number (the APIs stop returning them). Without Exotel the API returns
  the number to dial. Calls are only possible while the job is open (assigned → arrived) and are
  logged as `call_requested` events without numbers.
- Patients can cancel/reschedule their own visit until the job is `en_route`; afterwards the API
  returns 409 and the app routes them to support. Refunds stay a staff action.
- Report access: owner only, `released` only, returns a 5-minute signed URL and logs the access.

## Service zones, slots and capacity

**Where we collect (geofences).** A zone (`service_zones`, code = the `zone` used by PIN rows and
collector profiles) may carry a polygon and/or a radius. Serviceability (`/service-areas/check`,
`/home-collection/slots`, visit creation) is decided in this order:

1. The address has a map pin and it falls inside an active zone's fence → that zone.
2. Otherwise the PIN code's zone — unless that zone has a fence and the pin is outside it, or the
   zone is switched off.

Fees: PIN-level fee, then zone fee, then the site rule. Admin: **Zones & Geofences**
(`/ops/zones`), with a map to draw fences and test an address.

**How many per slot.** Slot windows still come from `BOOKING_SLOTS`. Admins set limits in
`slot_capacity_rules` (**Slots & Limits**, `/ops/slot-rules`, `/ops/slot-board`): per home zone
or per centre, for every day, a weekday or a date, for all slots or one slot. The most specific
rule wins (date > weekday > every day; one slot > all slots). Capacity 0 closes the slot.

- Home visits without a rule: collectors on shift × `VISITS_PER_COLLECTOR_PER_SLOT`, else
  `HOME_VISIT_DEFAULT_SLOT_CAPACITY`. Unpaid online visits hold their slot for
  `VISIT_PAYMENT_HOLD_MINUTES` (default 30); paying after the hold re-checks room.
- Centre visits count **people** per centre and slot (several tests for one phone number in the
  same slot are one appointment); default `MAX_BOOKINGS_PER_SLOT`. Bookings with no centre keep
  the old shared pool. Tests inside a home visit never use centre capacity.
- Both paths take a Postgres advisory lock per zone/centre + date + slot, so the last place
  can't be sold twice.

## Endpoints (prefix `/api/v1`)

Patient: `GET|POST /me/profiles`, `PATCH|DELETE /me/profiles/{id}`, `GET|POST /me/addresses`,
`PATCH|DELETE /me/addresses/{id}`, `GET /service-areas/check?pincode=`,
`GET /home-collection/slots?date=&pincode=`, `POST|GET /home-visits`, `GET /home-visits/{id}`,
`GET /home-visits/{id}/tracking`, `POST /home-visits/{id}/call-collector`,
`POST /home-visits/{id}/cancel`,
`POST /home-visits/{id}/reschedule`, `GET /me/reports`, `POST /me/reports/{id}/access`,
`POST|DELETE /me/devices`, `GET /me/inbox`, `POST /me/inbox/read`.

Collector / courier: `GET /collector/me`, `POST /collector/me/duty`, `GET /collector/jobs`,
`GET /collector/jobs/{id}`, `POST /collector/jobs/{id}/{acknowledge|decline|start|arrive|
verify-identity|specimens|complete|exception|location|call}`, `GET /collector/specimens`, `POST /manifests`,
`GET /courier/manifests`, `POST /manifests/{id}/{accept|transfer}`,
`POST /specimens/{barcode}/issue`. Every job action takes an `Idempotency-Key` and returns
the updated job (same shape as `GET /collector/jobs/{id}`); `location` returns `{accepted}`.

Ops / lab (qxl-admin): `/ops/visits…`, `/ops/collectors…`, `/ops/service-areas…`, `/ops/live`,
`/ops/alerts`, `/ops/metrics`, `/lab/specimens/{barcode}…`, `/lab/manifests/{id}/receive`,
`/lab/bookings/{id}/status`, `/lab/reports…`, `/lab/lis/tasks…`.

## ITDOSE

`app/services/lis/` defines `LisAdapter` (`register_order`, `fetch_status`, `fetch_report`).
The shipped `ManualLisAdapter` does nothing remotely; lab staff enter accession numbers, test
status and the authorized PDF in the portal. `lis_sync_tasks` is an outbox with retries and a
dead-letter state so a vendor adapter can be dropped in without changing callers. Do not invent
ITDOSE endpoints — implement the adapter only from the vendor-approved specification.
