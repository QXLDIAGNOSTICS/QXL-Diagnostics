import { LOCATIONS } from "@/lib/businessInfo";
import { homeCollectionAreas } from "@/lib/locationsData";
import { isIndexableArea } from "@/lib/seo/areaTiers";
import { pageChangedOn, urlsetXml, xmlResponse, type SitemapEntry } from "@/lib/qxl/sitemap";

// lastmod only where src/data/page-changes.json records a real content change; one date stamped
// on every URL makes search engines ignore the field.
export async function GET() {
  const entries: SitemapEntry[] = [
    "/locations",
    "/centers",
    ...LOCATIONS.map((l) => `/locations/${l.slug}`),
    ...homeCollectionAreas.filter((a) => isIndexableArea(a.slug)).map((a) => `/locations/${a.slug}`),
  ].map((path) => ({ path, lastModified: pageChangedOn(path) }));
  return xmlResponse(urlsetXml(entries));
}
