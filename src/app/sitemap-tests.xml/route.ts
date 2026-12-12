import { isSitemapEligible } from "@/lib/seo/sitemapExclusions";
import { cms100MasterData } from "@/lib/seoPages/cms100MasterData";
import { advancedDiagnosticTestsData } from "@/lib/seoPages/advancedDiagnosticTestsData";
import { TESTS } from "@/lib/qxl/canonical";
import { urlsetXml, xmlResponse, type SitemapEntry } from "@/lib/qxl/sitemap";

// Aliases resolve to their canonical page and duplicates are removed in urlsetXml().
const TEST_PATHS = [
  "/apob-test",
  "/tests/food-sensitivity-test-bangalore",
  ...TESTS.map((t) => t.canonical),
  ...Object.keys(cms100MasterData).map((slug) => `/${slug}`),
  ...Object.keys(advancedDiagnosticTestsData).map((slug) => `/${slug}`),
];

// lastmod is left out: there is no reliable per-page change date for these pages, and one date
// stamped on every URL makes search engines ignore the field.
export async function GET() {
  const entries: SitemapEntry[] = TEST_PATHS.filter(isSitemapEligible).map((path) => ({ path }));
  return xmlResponse(urlsetXml(entries));
}
