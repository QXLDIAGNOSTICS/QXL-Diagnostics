import { urlsetXml, xmlResponse, type SitemapEntry } from "@/lib/qxl/sitemap";

// lastmod is left out: there is no reliable per-page change date for these pages, and one date
// stamped on every URL makes search engines ignore the field.
export async function GET() {
  const entries: SitemapEntry[] = [{ path: "/knowledge-centre" }, { path: "/insights" }];
  return xmlResponse(urlsetXml(entries));
}
