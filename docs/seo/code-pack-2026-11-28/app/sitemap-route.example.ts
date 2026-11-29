/**
 * Sitemap route handlers using lib/sitemap-builder.ts (D10).
 *
 * Create these two files from this example:
 *   app/sitemap.xml/route.ts          -> export { GET } from the "INDEX" block
 *   app/sitemap-[name].xml/route.ts   -> NOT supported by Next routing as a dynamic segment inside a
 *                                         filename; instead create one folder per child, e.g.
 *                                         app/sitemap-static.xml/route.ts, app/sitemap-b2b.xml/route.ts ...
 *                                         each exporting:  export const GET = childHandler("static")
 *
 * Replace getGroups() with your real data sources. ORDER MATTERS: specific groups first.
 */
import { dedupeGroups, indexXml, newest, urlsetXml, type SitemapEntry } from "@/lib/sitemap-builder";

async function getGroups(): Promise<[string, SitemapEntry[]][]> {
  // TODO: replace each with a DB/CMS query returning { url, lastModified: GREATEST(updated_at, price_updated_at) }
  return [
    ["b2b", [] /* /for-doctors, /hospital-laboratory-management, /franchise, /collect ... */],
    ["tests", []],
    ["packages", []],
    ["specialities", []],
    ["health", []],
    ["locations", []],
    ["doctors", []],
    ["knowledge", []],
    ["blogs", []],
    ["kannada", []],
    ["static", [] /* home, about, centers, careers, privacy, terms ... */],
  ];
}

const xml = (body: string) =>
  new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });

// ---- INDEX: app/sitemap.xml/route.ts ----
export async function GET() {
  const { files, duplicates } = dedupeGroups(await getGroups());
  if (duplicates.length) console.warn("[sitemap] duplicates dropped:", JSON.stringify(duplicates));
  const children = [...files.entries()]
    .filter(([, entries]) => entries.length > 0)
    .map(([name, entries]) => ({ name, lastModified: newest(entries) }));
  return xml(indexXml(children));
}

// ---- CHILD: app/sitemap-<name>.xml/route.ts ----
export function childHandler(name: string) {
  return async function GET_CHILD() {
    const { files } = dedupeGroups(await getGroups());
    return xml(urlsetXml(files.get(name) ?? []));
  };
}
