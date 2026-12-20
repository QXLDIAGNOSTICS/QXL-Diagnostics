import { isSitemapEligible } from "@/lib/seo/sitemapExclusions";
import { resultSitemapEntries } from "@/lib/qxl-health/sitemap";
import { pageChangedOn, urlsetXml, xmlResponse, type SitemapEntry } from "@/lib/qxl/sitemap";

// Paths owned by a more specific sitemap (blogs, knowledge, locations, packages, b2b,
// tests, health). Listed once there to keep each URL in exactly one sitemap.
const OWNED_BY_SPECIFIC_SITEMAP = new Set([
  '/blog', '/insights', '/knowledge-centre', '/for-doctors', '/for-hospitals',
  '/hospital-laboratory-management', '/corporate-health-packages', '/full-body-checkup-bangalore',
  '/diagnostic-lab-kengeri', '/diagnostic-lab-nagarabhavi', '/diagnostic-lab-vijayanagar',
  '/diagnostic-lab-yelahanka', '/kidney-function-test', '/lipid-profile-test', '/liver-function-test',
  '/thyroid-test', '/vitamin-b12-test', '/vitamin-d-test', '/sexual-health', '/sexual-health/packages',
]);

const STATIC_URLS = [
  '/',
  '/collect',
  '/sexual-health',
  '/sexual-health/packages',
  '/about',
  '/about/facts',
  '/contact',
  '/upload-prescription',
  '/quality-accreditation',
  '/home-blood-collection-bangalore',
  '/home-collection',
  '/home-sample-collection',
  '/diagnostic-lab-bangalore',
  '/pathology-lab-bangalore',
  '/blood-test-bangalore',
  '/doctor-led-diagnostics',
  '/doctor-led-diagnostic-lab-bengaluru',
  '/hospital-laboratory-management',
  '/for-hospitals',
  '/for-doctors',
  '/b2b-reference-lab',
  '/full-body-checkup-bangalore',
  '/health-checkup-packages-bangalore',
  '/nabl-accredited-lab-bangalore',
  '/corporate-health-packages',
  '/precision-medicine',
  '/24x7-lab-testing-bangalore',
  '/locations/kengeri/hba1c-test',
  '/locations/yelahanka/hba1c-test',
  '/qxl',
  '/qxl/northhub',
  '/qxl/yelahanka',
  '/diagnostic-lab-kengeri',
  '/diagnostic-lab-yelahanka',
  '/diagnostic-lab-nagarabhavi',
  '/diagnostic-lab-vijayanagar',
  '/careers',
  '/test-directory',
  '/knowledge-centre',
  '/blog',
  '/insights',
  '/news',
  '/news/qxl-diagnostics-60-hospital-laboratory-partnerships-2028',
  '/privacy-policy',
  '/terms',
  '/faq',
  '/payment-terms',
  '/refund-and-cancellation-policy',
  '/editorial-policy',
];

// lastmod only where src/data/page-changes.json records a real content change; one date stamped
// on every URL makes search engines ignore the field.
export async function GET() {
  const entries: SitemapEntry[] = [
    ...STATIC_URLS.filter((path) => isSitemapEligible(path) && !OWNED_BY_SPECIFIC_SITEMAP.has(path)).map((path) => ({ path, lastModified: pageChangedOn(path) })),
    ...resultSitemapEntries().map((e) => ({ path: e.url, lastModified: e.lastModified })),
  ];
  return xmlResponse(urlsetXml(entries));
}
