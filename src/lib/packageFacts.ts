/**
 * One definition of a package's displayed parameter count, report TAT and price
 * (audit 30 Nov 2026, QXL-013 / QXL-014).
 *
 * Every surface that shows a package card — homepage grid, /packages, cart, Kannada —
 * must read these values through this module so the same SKU never shows two numbers.
 *
 * Rules:
 *  - Parameter count comes ONLY from the structured `details.parameters_count` (or
 *    `parametersCount` on the bundled catalogue). The free-text `parameters` label in the
 *    CMS is not trusted for counts (it held "13+ Parameters" for an 80-parameter package).
 *  - TAT comes ONLY from the structured `details.tat` / `tat`. No name-based guesses and no
 *    hard-coded default: an unknown TAT is shown as unknown, never invented.
 *  - Price/MRP come only from the record; no fallback price or discount is invented.
 */

type AnyPackage = {
  name?: string | null;
  price?: number | string | null;
  old_price?: number | string | null;
  original_price?: number | string | null;
  mrp?: number | string | null;
  parametersCount?: number | null;
  parameters_count?: number | null;
  tat?: string | null;
  details?: { parameters_count?: number | null; tat?: string | null } | null;
};

export const TAT_UNKNOWN_LABEL = "Report time confirmed at booking";

/** Structured parameter count, or null when the record does not define one. */
export function getParameterCount(pkg: AnyPackage): number | null {
  const n = pkg.details?.parameters_count ?? pkg.parametersCount ?? pkg.parameters_count;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : null;
}

/** "80 Parameters", or "" when the count is not defined (never a free-text guess). */
export function getParameterLabel(pkg: AnyPackage): string {
  const n = getParameterCount(pkg);
  return n ? `${n} Parameters` : "";
}

/** Raw structured TAT string, or null. */
export function getTat(pkg: AnyPackage): string | null {
  const t = pkg.details?.tat ?? pkg.tat;
  return typeof t === "string" && t.trim() ? t.trim() : null;
}

/** TAT for display on a card: "6 hours" style text without the "Reports within" prefix. */
export function getTatDisplay(pkg: AnyPackage): string {
  const t = getTat(pkg);
  return t ? t.replace(/^Reports (within|in) /i, "") : TAT_UNKNOWN_LABEL;
}

function num(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v.replace(/[^\d.]/g, "")) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Price and MRP from the record only; discount computed, never defaulted. */
export function getPricing(pkg: AnyPackage): { price: number | null; mrp: number | null; discountPercent: number | null } {
  const price = num(pkg.price);
  const mrp = num(pkg.old_price) ?? num(pkg.original_price) ?? num(pkg.mrp);
  const discountPercent = price && mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : null;
  return { price, mrp, discountPercent };
}
