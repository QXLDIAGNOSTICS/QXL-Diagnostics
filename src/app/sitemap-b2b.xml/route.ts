import { isSitemapEligible } from "@/lib/seo/sitemapExclusions";
import { urlsetXml, xmlResponse, type SitemapEntry } from "@/lib/qxl/sitemap";

const B2B_PAGES = [
  '/super-speciality-reference-lab-bengaluru',
  '/b2b-reference-laboratory-bengaluru',
  '/hospital-laboratory-management',
  '/for-doctors',
  '/for-hospitals',
  '/doctor-partnership',
  '/franchise',
  '/corporate',
  '/corporate-health-packages',
];

// lastmod is left out: there is no reliable per-page change date for these pages, and one date
// stamped on every URL makes search engines ignore the field.
export async function GET() {
  const entries: SitemapEntry[] = B2B_PAGES.filter((p) => isSitemapEligible(p) && p !== "/corporate-health-packages").map((path) => ({ path }));
  return xmlResponse(urlsetXml(entries));
}
