/**
 * lib/sitemap-builder.ts   (D10: residual duplicate /for-doctors sitemap URL)
 *
 * Every URL appears in exactly ONE child sitemap, normalised to https + non-www + no trailing
 * slash + no query/hash. Groups are processed in the order given, so list specific groups
 * (b2b, tests, packages...) before "static": /for-doctors then lands in b2b only.
 * Duplicates are dropped and returned so CI can fail on them.
 */
import { SITE_URL } from "./site-facts";

export type SitemapEntry = { url: string; lastModified: Date };
export type Duplicate = { url: string; keptIn: string; droppedFrom: string };

const CANONICAL = new URL(SITE_URL);

/** Paths that must never be in a sitemap. */
export const EXCLUDE: RegExp[] = [
  /^\/(api|admin|dashboard|account|patient|profile|login|my-bookings|my-reports|report|reports|checkout|cart|book|unsubscribe|delivery-control-centre)(\/|$)/i,
];

export function normalizeUrl(input: string): string {
  const u = new URL(input, SITE_URL);
  u.protocol = CANONICAL.protocol;
  u.hostname = CANONICAL.hostname;
  u.port = CANONICAL.port;
  u.search = "";
  u.hash = "";
  let path = u.pathname.replace(/\/{2,}/g, "/");
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return `${u.origin}${path}`;
}

export function dedupeGroups(groups: [name: string, entries: SitemapEntry[]][]): {
  files: Map<string, SitemapEntry[]>;
  duplicates: Duplicate[];
  excluded: string[];
} {
  const owner = new Map<string, string>();
  const files = new Map<string, SitemapEntry[]>();
  const duplicates: Duplicate[] = [];
  const excluded: string[] = [];
  for (const [name, entries] of groups) {
    const out: SitemapEntry[] = [];
    for (const e of entries) {
      const url = normalizeUrl(e.url);
      const path = new URL(url).pathname;
      if (EXCLUDE.some((re) => re.test(path))) { excluded.push(url); continue; }
      const prev = owner.get(url);
      if (prev) { duplicates.push({ url, keptIn: prev, droppedFrom: name }); continue; }
      owner.set(url, name);
      out.push({ url, lastModified: e.lastModified });
    }
    files.set(name, out);
  }
  return { files, duplicates, excluded };
}

/** W3C datetime in IST, e.g. 2026-11-28T09:30:00+05:30. Use the REAL content/price update time. */
export function toIst(d: Date): string {
  const ist = new Date(d.getTime() + 330 * 60_000);
  return ist.toISOString().replace(/\.\d{3}Z$/, "+05:30");
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export function urlsetXml(entries: SitemapEntry[]): string {
  const rows = entries
    .map((e) => `  <url><loc>${esc(e.url)}</loc><lastmod>${toIst(e.lastModified)}</lastmod></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}

export function indexXml(children: { name: string; lastModified: Date }[]): string {
  const rows = children
    .map((c) => `  <sitemap><loc>${esc(`${SITE_URL}/sitemap-${c.name}.xml`)}</loc><lastmod>${toIst(c.lastModified)}</lastmod></sitemap>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</sitemapindex>\n`;
}

/** Child lastmod = newest entry in it (not "now"). */
export function newest(entries: SitemapEntry[]): Date {
  return entries.reduce((m, e) => (e.lastModified > m ? e.lastModified : m), new Date(0));
}
