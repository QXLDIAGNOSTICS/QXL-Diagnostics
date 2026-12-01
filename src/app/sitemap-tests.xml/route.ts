import { SITE_CONTENT_DATETIME } from "@/lib/dateUtils";
import { NextResponse } from 'next/server';
import { isSitemapEligible } from '@/lib/seo/sitemapExclusions';
import { cms100MasterData } from '@/lib/seoPages/cms100MasterData';
import { advancedDiagnosticTestsData } from '@/lib/seoPages/advancedDiagnosticTestsData';

const BASE_URL = 'https://qxldiagnostics.com';

const CORE_TEST_PAGES = [
  '/cbc-test-bangalore',
  '/apob-test',
  '/hba1c-test-bangalore',
  '/hba1c-test',
  '/thyroid-test-bangalore',
  '/thyroid-test',
  '/vitamin-d-test-bangalore',
  '/vitamin-d-test',
  '/vitamin-b12-test-bangalore',
  '/vitamin-b12-test',
  '/lipid-profile-test-bangalore',
  '/lipid-profile-test',
  '/liver-function-test-bangalore',
  '/liver-function-test',
  '/kidney-function-test-bangalore',
  '/kidney-function-test',
  '/fasting-blood-sugar-test-bangalore',
  '/tests/hiv-test-bangalore',
  '/tests/hiv-4th-generation-test',
  '/tests/vdrl-rpr-test',
  '/tests/std-sti-panel',
  '/tests/food-sensitivity-test-bangalore',
  '/tests/chlamydia-gonorrhea-pcr',
  '/tests/syphilis-test',
  '/tests/hsv-herpes-test',
];

const RETIRED_REDIRECTED_SLUGS = new Set([
  '/apob',
  '/apolipoprotein-b',
  '/complete-blood-count',
  '/tests/apob',
  '/cbc-test',
  '/apob-test-bangalore',
]);

export async function GET() {
  const lastmod = new Date(SITE_CONTENT_DATETIME).toISOString();
  
  const cmsSlugs = Object.keys(cms100MasterData).map((slug) => `/${slug}`);
  const advancedSlugs = Object.keys(advancedDiagnosticTestsData).map((slug) => `/${slug}`);
  const allTestPaths = Array.from(new Set([...CORE_TEST_PAGES, ...cmsSlugs, ...advancedSlugs]))
    .filter((path) => !RETIRED_REDIRECTED_SLUGS.has(path) && isSitemapEligible(path));

  const urlsXml = allTestPaths
    .map(
      (path) => `  <url>
    <loc>${BASE_URL}${path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.95</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
