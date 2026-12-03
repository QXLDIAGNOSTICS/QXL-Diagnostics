/**
 * Sitemaps with real dates.
 * Project path: lib/seo/sitemap-lastmod.ts
 *
 * Today every URL in all 12 sitemaps says lastmod 2026-10-20T03:30:00Z, so Google and Bing
 * ignore the field and recrawl blind. Feed each URL the date its content or price last changed:
 * the database updatedAt for tests and packages, the last edit date for static pages.
 * Never the build time.
 *
 * Example route, app/sitemap-tests.xml/route.ts:
 *
 *   import { urlset, xmlResponse } from '@/lib/seo/sitemap-lastmod';
 *   import { REDIRECTED } from '@/redirects.mjs';
 *   export async function GET() {
 *     const tests = await getAllTests();  // your data layer: { slug, updatedAt }
 *     return xmlResponse(urlset(tests.map((t) => ({ path: `/${t.slug}`, updatedAt: t.updatedAt })), REDIRECTED));
 *   }
 */
const SITE = 'https://qxldiagnostics.com';

export type SitemapEntry = { path: string; updatedAt: Date | string };

const iso = (d: Date | string): string => new Date(d).toISOString();

const escapeXml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const loc = (path: string): string => escapeXml(path === '/' ? `${SITE}/` : `${SITE}${path}`);

/** Newest date among the entries, for the sitemap index. */
export function latest(entries: SitemapEntry[]): string | undefined {
  const times = entries.map((e) => new Date(e.updatedAt).getTime()).filter((n) => !Number.isNaN(n));
  return times.length ? new Date(Math.max(...times)).toISOString() : undefined;
}

/** One child sitemap. Paths in `exclude` (redirected duplicates) are left out. */
export function urlset(entries: SitemapEntry[], exclude: ReadonlySet<string> = new Set()): string {
  const rows = entries
    .filter((e) => !exclude.has(e.path))
    .map((e) => `  <url><loc>${loc(e.path)}</loc><lastmod>${iso(e.updatedAt)}</lastmod></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`;
}

/** sitemap.xml: each child's lastmod is the newest date inside it. */
export function sitemapIndex(children: Array<{ file: string; entries: SitemapEntry[] }>): string {
  const rows = children.map(({ file, entries }) => {
    const last = latest(entries);
    return `  <sitemap><loc>${loc(`/${file}`)}</loc>${last ? `<lastmod>${last}</lastmod>` : ''}</sitemap>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</sitemapindex>\n`;
}

export function xmlResponse(xml: string): Response {
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
