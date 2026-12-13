import { isSitemapEligible } from "@/lib/seo/sitemapExclusions";
import { serverApi } from "@/lib/serverApi";
import { isPublishablePackage, packagePath } from "@/lib/qxl/packagePages";
import { getReviewRecord } from "@/lib/qxl/review";
import { urlsetXml, xmlResponse, type SitemapEntry } from "@/lib/qxl/sitemap";

const PACKAGE_PAGES = [
  '/packages',
  '/full-body-checkup-bangalore',
  '/executive-health-checkup',
  '/annual-health-checkup',
  '/comprehensive-health-checkup',
  '/senior-citizen-health-checkup',
  '/diabetes-health-checkup',
  '/heart-health-checkup',
  '/womens-health-checkup',
  '/mens-health-checkup',
  '/corporate-health-packages',
  '/raksha-bandhan-health-checkup-bangalore',
  '/packages/triple-sti-pcr-screen',
  '/packages/essential-sti-screening',
  '/packages/vaginal-infection-profile',
  '/packages/oral-rectal-sti-screening',
  '/packages/diabetes-health-check',
  '/packages/cardiac-risk-profile',
  '/packages/vitamin-deficiency-profile',
  '/packages/thyroid-health-check',
];

// lastmod is left out: there is no reliable per-page change date for these pages, and one date
// stamped on every URL makes search engines ignore the field.
export async function GET() {
  const entries: SitemapEntry[] = PACKAGE_PAGES.filter(isSitemapEligible).map((path) => ({ path }));
  // CMS package pages go live on their sign-off date, so that date is a real lastmod.
  for (const p of (await serverApi.packages.list()).filter(isPublishablePackage)) {
    const path = packagePath(p.slug);
    entries.push({ path, lastModified: getReviewRecord(path)?.reviewedOn });
  }
  return xmlResponse(urlsetXml(entries));
}
