import { urlsetXml, xmlResponse, type SitemapEntry } from "@/lib/qxl/sitemap";

const DOCTOR_PAGES = [
  '/doctors',
  '/team',
  '/dr-shantakumar-muruda',
  '/dr-pritilata-rout',
  '/dr-ajitha-pillai',
  '/dr-naveen-kumar-n',
  '/dr-suhas-b-n',
];

// lastmod is left out: there is no reliable per-page change date for these pages, and one date
// stamped on every URL makes search engines ignore the field.
export async function GET() {
  const entries: SitemapEntry[] = DOCTOR_PAGES.map((path) => ({ path }));
  return xmlResponse(urlsetXml(entries));
}
