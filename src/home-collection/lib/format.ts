import { SITE } from '../data/site';
import type { LabTest } from '../data/tests';

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');

export function priceText(t: LabTest): string {
  return t.price != null ? inr(t.price) : 'Price shared at booking';
}

export function collectionFeeText(): string {
  const hc = SITE.homeCollection;
  const below =
    hc.collectionFee != null
      ? `Below that, the home collection charge is ${inr(hc.collectionFee)}.`
      : 'Below that, any collection charge is shown before you confirm your booking.';
  return `Home collection is free on orders above ${inr(hc.freeAbove)}. ${below}`;
}

export function tatText(t?: LabTest): string {
  return t?.reportTat ?? SITE.routineReportTat ?? 'Report time is shown when you book';
}

export function reportsByText(): string {
  const r = SITE.reportsBy;
  return r.length > 1 ? `${r.slice(0, -1).join(', ')} and ${r[r.length - 1]}` : r[0];
}

export const absUrl = (path: string) => SITE.baseUrl.replace(/\/$/, '') + path;

/** 'thyroid test' -> 'Thyroid test' (for titles and headings) */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
