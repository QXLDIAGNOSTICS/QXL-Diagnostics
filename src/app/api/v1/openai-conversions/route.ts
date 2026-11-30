import { NextResponse } from 'next/server';
import { toAdSafeParams } from '@/lib/privacy';

/**
 * Server-side OpenAI ads conversion relay (audit 30 Nov 2026, QXL-010).
 *
 * Previously forwarded any client-supplied user_data/custom_data (including patient names and
 * test names) to the ad endpoint. Now:
 *  - only the `lead_created` event is accepted;
 *  - user_data is never forwarded;
 *  - custom_data is reduced to allow-listed non-health keys (value, currency, items_count…);
 *  - only same-origin browser requests are accepted, so the API key cannot be used as an open relay;
 *  - the upstream response body is not echoed back.
 */
const ALLOWED_ORIGINS = new Set(
  [process.env.NEXT_PUBLIC_SITE_URL || 'https://qxldiagnostics.com', 'https://qxldiagnostics.com', process.env.QXL_STAGING_ORIGIN]
    .filter(Boolean)
    .map((o) => new URL(o as string).origin),
);

export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  if (process.env.NODE_ENV === 'production' && (!origin || !ALLOWED_ORIGINS.has(origin))) {
    return NextResponse.json({ success: false }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as { event_name?: unknown; custom_data?: Record<string, unknown> };
  if (body.event_name !== 'lead_created') {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  const apiKey = process.env.OPENAI_CONVERSIONS_API_KEY;
  const pixelId = process.env.NEXT_PUBLIC_OPENAI_PIXEL_ID || '4zM4txkAYrYXzAtH8bTNp7';
  if (!apiKey || !pixelId) {
    return NextResponse.json({ success: true, dispatched: false }, { status: 200 });
  }

  const payload = {
    event_name: 'lead_created',
    event_type: 'customer_action',
    event_id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    timestamp: Math.floor(Date.now() / 1000),
    custom_data: toAdSafeParams(body.custom_data),
  };

  try {
    const res = await fetch(`https://bzr.openai.com/v1/events?pid=${encodeURIComponent(pixelId)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return NextResponse.json({ success: res.ok, dispatched: true }, { status: 200 });
  } catch {
    return NextResponse.json({ success: false, dispatched: false }, { status: 502 });
  }
}
