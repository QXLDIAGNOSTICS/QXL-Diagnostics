/**
 * QXL Diagnostics — Content Date Utility
 * Publication / last-updated dates for content, schema.org and feeds.
 * Medical REVIEW dates do not come from here: they come only from genuine sign-offs in
 * src/lib/medicalReviews.ts.
 */

import blogDates from "../data/blog-dates.json";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

/**
 * Site-wide content publication / last-updated date used in visible labels, Schema.org,
 * and Open Graph. It is NOT a medical review date, and it is not used for blog posts, feeds or
 * sitemaps: those carry each page's own real date, or none.
 */
export const SITE_CONTENT_DATE = "2026-12-11";
export const SITE_CONTENT_DATE_DISPLAY = "December 11, 2026";
export const SITE_CONTENT_DATETIME = "2026-12-11T08:00:00+05:30";

/**
 * Formats a date-only string ("YYYY-MM-DD") as "23 November 2026" without going through
 * local-time Date parsing, so the output never shifts by a day on UTC servers (audit QXL-001).
 * Use this for certificate issue/expiry dates and any other calendar date.
 */
export function formatDateOnly(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`formatDateOnly expects YYYY-MM-DD, got "${iso}"`);
  const [, y, mo, d] = m;
  return `${Number(d)} ${MONTH_NAMES[Number(mo) - 1]} ${y}`;
}

function anchorDate(daysOffset = 0): Date {
  const [y, m, d] = SITE_CONTENT_DATE.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  if (daysOffset) date.setUTCDate(date.getUTCDate() - daysOffset);
  return date;
}

/**
 * Returns the current date in "Month DD, YYYY" format (e.g., "October 24, 2026").
 * Deterministic and consistent across SSR and client.
 */
export function getCurrentDateFormatted(daysOffset = 0): string {
  const d = anchorDate(daysOffset);
  return `${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/**
 * Returns current date in ISO format YYYY-MM-DD (e.g., "2026-10-24")
 */
export function getCurrentDateIso(daysOffset = 0): string {
  return anchorDate(daysOffset).toISOString().slice(0, 10);
}

/**
 * Returns full ISO timestamp for Schema.org (e.g., "2026-10-24T12:00:00+05:30")
 */
export function getCurrentDateTimeIso(daysOffset = 0, hour = 12, minute = 0): string {
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return `${getCurrentDateIso(daysOffset)}T${hh}:${mm}:00+05:30`;
}

type DatedPost = { slug?: string; date?: string; created_at?: string };

/**
 * The day a post was really first published (YYYY-MM-DD), from src/data/blog-dates.json, which is
 * recovered from git history (scripts/blog-dates-from-git.mjs). The created_at values in the post
 * data were bulk-updated and are used only for posts not in that file yet.
 */
export function getBlogPublishedIso(blog?: DatedPost | null): string | undefined {
  if (!blog) return undefined;
  const known = blog.slug ? (blogDates as Record<string, string>)[blog.slug] : undefined;
  return known ?? blog.created_at?.slice(0, 10);
}

/** Visible publish date, e.g. "October 16, 2026". Never refreshed to make a post look newer. */
export function getAutoBlogDate(blog?: DatedPost | null): string {
  const iso = getBlogPublishedIso(blog);
  if (!iso) return blog?.date ?? "";
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${d}, ${y}`;
}
