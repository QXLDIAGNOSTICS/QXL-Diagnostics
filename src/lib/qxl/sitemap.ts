/**
 * XML sitemap helpers.
 *
 * Rules the current sitemaps break, fixed here:
 *  - list only canonical URLs (never a URL that redirects, is noindexed or is a private page);
 *  - lastmod is the page's real last content change, or left out; never one fixed date for every URL;
 *  - an empty child sitemap is left out of the index.
 */
import { absoluteUrl } from './facts';
import pageChanges from '../../data/page-changes.json';
import { isRedirectSource, resolveRedirect } from './canonical';
import { normalizePath } from './review';

export interface SitemapEntry {
  path: string;
  /** Real last content change (ISO date or Date). Leave undefined if unknown. */
  lastModified?: string | Date;
  alternates?: Record<string, string>; // hreflang -> absolute URL
}

/** Paths kept out of sitemaps: noindexed, private, transactional or placeholder pages. */
export const SITEMAP_EXCLUDE = new Set<string>(['/ai-assistant', '/book', '/login', '/my-bookings', '/my-reports']);

const xmlEscape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

function isoDate(v: string | Date | undefined): string | undefined {
  if (!v) return undefined;
  const d = typeof v === 'string' ? new Date(v) : v;
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
}

/**
 * Cleans a list from your CMS: maps redirected URLs to their destination, drops noindex
 * pages and removes duplicates (keeping the latest lastModified).
 */
export function cleanSitemapEntries(entries: SitemapEntry[]): SitemapEntry[] {
  const out = new Map<string, SitemapEntry>();
  for (const e of entries) {
    let p = normalizePath(e.path);
    if (isRedirectSource(p)) p = resolveRedirect(p);
    if (SITEMAP_EXCLUDE.has(p)) continue;
    const prev = out.get(p);
    const cur = { ...e, path: p, lastModified: e.lastModified ?? pageChangedOn(p) };
    if (!prev) out.set(p, cur);
    else {
      const a = isoDate(prev.lastModified);
      const b = isoDate(cur.lastModified);
      if (b && (!a || b > a)) out.set(p, { ...prev, lastModified: cur.lastModified });
    }
  }
  return [...out.values()];
}

export function urlsetXml(entries: SitemapEntry[]): string {
  const clean = cleanSitemapEntries(entries);
  const hasAlt = clean.some((e) => e.alternates && Object.keys(e.alternates).length);
  const ns = hasAlt
    ? 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"'
    : 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
  const body = clean
    .map((e) => {
      const lines = [`  <url>`, `    <loc>${xmlEscape(absoluteUrl(e.path))}</loc>`];
      const lm = isoDate(e.lastModified);
      if (lm) lines.push(`    <lastmod>${lm}</lastmod>`);
      for (const [lang, href] of Object.entries(e.alternates ?? {})) {
        lines.push(`    <xhtml:link rel="alternate" hreflang="${xmlEscape(lang)}" href="${xmlEscape(href)}"/>`);
      }
      lines.push(`  </url>`);
      return lines.join('\n');
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ${ns}>\n${body}\n</urlset>\n`;
}

export interface ChildSitemap {
  path: string; // "/sitemap-tests.xml"
  urlCount: number;
  lastModified?: string | Date;
}

export function sitemapIndexXml(children: ChildSitemap[]): string {
  const body = children
    .filter((c) => c.urlCount > 0)
    .map((c) => {
      const lm = isoDate(c.lastModified);
      return [`  <sitemap>`, `    <loc>${xmlEscape(absoluteUrl(c.path))}</loc>`, lm ? `    <lastmod>${lm}</lastmod>` : '', `  </sitemap>`]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

export function xmlResponse(xml: string): Response {
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}


/** Last real content change for a path (src/data/page-changes.json), or undefined. */
export function pageChangedOn(path: string): string | undefined {
  const v = (pageChanges as Record<string, string>)[path];
  return path.startsWith('/') && v ? v : undefined;
}
