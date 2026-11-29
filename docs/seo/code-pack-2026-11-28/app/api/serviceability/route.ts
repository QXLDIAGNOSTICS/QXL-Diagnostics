/**
 * app/api/serviceability/route.ts   (D12)
 * GET /api/serviceability?pin=560060
 * Reads data/pincodes.json, produced by: node scripts/verify-pincodes.mjs --csv data/pincodes.csv --emit data/pincodes.json
 * This JSON is the ONLY place PIN codes come from: the home-collection page, locality pages and
 * the PinChecker all read it, so the displayed list can never drift from real serviceability.
 */
import pincodes from "@/data/pincodes.json";

type Pin = { pin: string; area: string; served: boolean; hub: string; firstSlot: string; reportHours: number; verifiedOn: string };
const BY_PIN = new Map((pincodes as Pin[]).map((p) => [p.pin, p]));

export async function GET(req: Request) {
  const pin = new URL(req.url).searchParams.get("pin") ?? "";
  const headers = { "Cache-Control": "public, max-age=900", "X-Robots-Tag": "noindex" };
  if (!/^\d{6}$/.test(pin)) {
    return Response.json({ serviceable: false, pin, reason: "Enter a 6-digit PIN code." }, { status: 400, headers });
  }
  const p = BY_PIN.get(pin);
  if (!p || !p.served) {
    return Response.json(
      { serviceable: false, pin, reason: "We don't collect at this PIN yet. Visit our Kengeri or Yelahanka lab, or WhatsApp +91 9964 639 639." },
      { headers },
    );
  }
  return Response.json({ serviceable: true, pin, area: p.area, hub: p.hub, firstSlot: p.firstSlot, reportHours: p.reportHours }, { headers });
}
