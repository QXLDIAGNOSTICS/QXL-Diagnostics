# Razorpay webhook setup (5-minute guide)

The webhook is the **source of truth** for payment status — it confirms a payment
server-to-server even if the patient closes their browser right after paying, so
"payment done" always gets recorded correctly even when the client-side callback
never fires. The endpoint already exists in this codebase at:

```
POST /api/v1/payments/webhook
```

## 1. Get your public backend URL

Whatever domain your FastAPI backend is deployed on, e.g.:

```
https://api.qxldiagnostics.com/api/v1/payments/webhook
```

## 2. Add the webhook in the Razorpay Dashboard

1. Log in to the [Razorpay Dashboard](https://dashboard.razorpay.com/).
2. Go to **Settings → Webhooks → + Add New Webhook**.
3. **Webhook URL**: paste the URL from step 1.
4. **Secret**: click "generate" or type your own strong secret — copy it, you'll need it in step 3.
5. **Active events** — tick at least:
   - `payment.captured`
   - `payment.failed`
   - `order.paid`
   - `refund.processed` (optional, if you plan to issue refunds)
6. Click **Create Webhook**.

Do this once for **Test Mode** (while developing) and again for **Live Mode**
(before going to production) — they have separate secrets.

## 3. Add the secret to the backend

In `qxl-backend/.env` (and in your Vercel/hosting provider's environment
variables for production):

```
RAZORPAY_WEBHOOK_SECRET=<the secret you copied in step 2>
```

Restart the backend after setting it. Until this is set, the webhook endpoint
will safely reject all requests with `401 Unauthorized` and log a warning —
so nothing breaks, it just isn't verifying anything yet.

## 4. Test it

From the Razorpay Dashboard, open your webhook and click **Test Webhook** →
choose `payment.captured` → **Send Test Webhook**. You should see a `200 OK`
response and, in the backend logs:

```
Razorpay webhook processed: event=payment.captured order_id=...
```

For a real end-to-end check: make an actual ₹1 test payment in Test Mode and
confirm the booking's payment status flips to "paid" in the admin Appointments
page, and the "Payment received" toast/bell alert appears there.

## How it fits with the rest of the flow

- The **client-side checkout success callback** (`/payments/verify`) is the
  fast-path — it updates the UI instantly.
- The **webhook** (`/payments/webhook`) is the durable, server-verified
  confirmation — it fires independently and will still mark the booking paid
  even if the browser was closed before the fast-path callback ran.
- Both paths are idempotent: if the webhook and the client callback both
  confirm the same payment (or Razorpay retries the webhook), the patient
  only ever gets **one** "payment received" email/SMS, not a duplicate.
- If a payment is ever stuck (webhook missed for some reason), an admin can
  use **`POST /api/v1/payments/{payment_id}/reconcile`** to force a fresh
  status check directly against the Razorpay API.
- Each delivery's **`x-razorpay-event-id`** is stored (`razorpay_webhook_events`),
  so a retried or duplicated delivery is acknowledged with `{"status": "duplicate"}`
  and not processed twice. Events can arrive out of order; a paid order is never
  downgraded by a later `payment.failed`.
- Webhooks for orders this server never created (another environment sharing
  the same Razorpay account) are acknowledged with 200 and ignored.

## Mobile app flow (and why nobody pays twice)

1. The app asks the server for an order (`POST /payments/orders`, or
   `POST /home-visits/{id}/pay`). The amount always comes from the database.
   Before creating it, the server asks Razorpay about any unsettled order for
   the same bookings from the last 48 hours; if one was paid, it returns
   `409 already_paid` instead of a new order.
2. Checkout opens with the server's public `key_id` and `order_id` only.
3. On success the app sends the **server's** order id with the payment id and
   signature to `/payments/verify` (owner-bound, rate-limited). The server checks
   the HMAC, then fetches the payment from Razorpay and requires `captured`, the
   same order, the full amount and INR. `409 payment_pending` means "not yet".
4. If checkout closes without a success callback (cancelled, network error,
   external wallet, UPI app finishing later), the app calls
   `POST /payments/orders/{order_id}/status`. The server checks the order's
   attempts at Razorpay and records a captured payment; it never records a
   failure there, so the patient can retry the same order. While "being
   confirmed", the app re-checks every 4 seconds for a minute.

## Safety checks that need a person

- **Refund due**: money that lands for a visit or booking that was already
  cancelled (the patient cancelled while checkout was open) is recorded, the
  visit is not re-opened, the patient is told a refund is coming, and dispatch
  sees a high "Refund due" alert until Razorpay reports the full refund.
- **Over capacity**: a visit paid after its 30-minute slot hold lapsed, when the
  slot filled meanwhile, is kept (the patient paid) and dispatch gets an
  "Over capacity" alert. The app also asks for a fresh order when retrying more
  than 10 minutes after the last one, so the hold is re-checked first.
- **Amount mismatch**: a webhook whose amount/currency differs from the order is
  never marked paid; the reason is saved on the payment for staff.
- Razorpay being unreachable returns `503 payment_provider_unavailable`
  (nothing created or charged) instead of a server error. Signatures are refused
  outright if the key secret is missing. Verify, status and order creation are
  rate-limited, and the payment row is locked while it is updated, so a callback
  and a webhook arriving together are applied once.

## UPI on phones

Razorpay offers UPI on mobile by handing off to an installed UPI app (UPI
Intent); typing a UPI ID (collect) is no longer offered. Android needs no setup
(the Razorpay SDK declares the `upi://` lookup). iOS lists the UPI app schemes
under `LSApplicationQueriesSchemes` in `Info.plist`. Emulators and phones
without a UPI app show only cards, netbanking and wallets.

## Testing with live keys

Live keys move real money and test cards don't work. To try the full flow
locally, copy only the `RAZORPAY_*` values into a local-only environment that
points at a local database — never run against production data. Creating
orders costs nothing; completing one charges the payer's own UPI or card, and
can be refunded from the Razorpay Dashboard.
