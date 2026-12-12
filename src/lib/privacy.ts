/**
 * Privacy guard for third-party analytics / advertising (audit 30 Nov 2026, QXL-010).
 *
 *  - SENSITIVE routes never load or feed third-party tags (auth, reports, prescription upload,
 *    booking/checkout/payment, account areas, sexual-health). Edit the list only after privacy review.
 *  - Consent: analytics and marketing are denied until the visitor chooses (ConsentBanner).
 *  - Ad / analytics payloads may only carry the allow-listed, non-health keys below.
 */

import { isSensitivePath as isSexualHealthPath } from "./qxl/sensitive";

const SENSITIVE_PREFIXES = [
  "/login",
  "/profile",
  "/dashboard",
  "/report",
  "/reports",
  "/my-reports",
  "/my-bookings",
  "/bookings",
  "/appointment",
  "/upload-prescription",
  "/book",
  "/cart",
  "/checkout",
  "/payment",
  "/collect",
  "/admin",
  "/delivery-control-centre",
  "/unsubscribe",
  "/sexual-health",
  "/ai-assistant",
  "/health-tools",
  "/digestive-health",
];

/** True when no third-party tag may run on this path. */
export function isSensitivePath(pathname: string | null | undefined): boolean {
  if (!pathname) return true;
  const p = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  return SENSITIVE_PREFIXES.some((pre) => p === pre || p.startsWith(`${pre}/`)) || isSexualHealthPath(p);
}

export const CONSENT_STORAGE_KEY = "qxl_consent_v1";
export type ConsentChoice = { analytics: boolean; marketing: boolean; at: string };

export function readConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    return typeof c?.analytics === "boolean" && typeof c?.marketing === "boolean" ? c : null;
  } catch {
    return null;
  }
}

/** Non-health keys that may leave the site. Never test names, slugs, booking IDs, names or contact details. */
const AD_SAFE_KEYS = new Set(["value", "currency", "items_count", "item_category", "page_type", "method", "serviceable"]);

export function toAdSafeParams(data: Record<string, unknown> | undefined): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  if (!data) return out;
  for (const [k, v] of Object.entries(data)) {
    if (!AD_SAFE_KEYS.has(k)) continue;
    if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    else if (typeof v === "boolean") out[k] = v;
    else if (typeof v === "string" && k === "currency" && v === "INR") out[k] = v;
    else if (typeof v === "string" && (k === "item_category" || k === "page_type" || k === "method") && /^[a-z_]{1,24}$/.test(v)) out[k] = v;
  }
  return out;
}
