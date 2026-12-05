import { SITE_CONTENT_DATETIME } from "@/lib/dateUtils";
import { NextResponse } from 'next/server';
import { isSitemapEligible } from '@/lib/seo/sitemapExclusions';
import { resultSitemapEntries } from '@/lib/qxl-health/sitemap';

const BASE_URL = 'https://qxldiagnostics.com';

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
  { path: '', priority: '1.0', changefreq: 'daily' },
  { path: '/collect', priority: '1.0', changefreq: 'daily' },
  { path: '/sexual-health', priority: '1.0', changefreq: 'daily' },
  { path: '/sexual-health/packages', priority: '0.95', changefreq: 'weekly' },
  { path: '/about', priority: '0.8', changefreq: 'monthly' },
  { path: '/about/facts', priority: '0.8', changefreq: 'monthly' },
  { path: '/contact', priority: '0.7', changefreq: 'monthly' },
  { path: '/quality-accreditation', priority: '0.9', changefreq: 'monthly' },
  { path: '/home-blood-collection-bangalore', priority: '1.0', changefreq: 'weekly' },
  { path: '/home-collection', priority: '0.8', changefreq: 'monthly' },
  { path: '/home-sample-collection', priority: '0.8', changefreq: 'monthly' },
  { path: '/diagnostic-lab-bangalore', priority: '0.95', changefreq: 'monthly' },
  { path: '/pathology-lab-bangalore', priority: '0.95', changefreq: 'monthly' },
  { path: '/blood-test-bangalore', priority: '0.95', changefreq: 'monthly' },
  { path: '/doctor-led-diagnostics', priority: '0.95', changefreq: 'weekly' },
  { path: '/doctor-led-diagnostic-lab-bengaluru', priority: '0.95', changefreq: 'weekly' },
  { path: '/hospital-laboratory-management', priority: '0.95', changefreq: 'weekly' },
  { path: '/for-hospitals', priority: '0.95', changefreq: 'weekly' },
  { path: '/for-doctors', priority: '0.9', changefreq: 'monthly' },
  { path: '/b2b-reference-lab', priority: '0.9', changefreq: 'monthly' },
  { path: '/full-body-checkup-bangalore', priority: '0.95', changefreq: 'weekly' },
  { path: '/health-checkup-packages-bangalore', priority: '0.95', changefreq: 'weekly' },
  { path: '/nabl-accredited-lab-bangalore', priority: '0.95', changefreq: 'monthly' },
  { path: '/corporate-health-packages', priority: '0.9', changefreq: 'monthly' },
  { path: '/precision-medicine', priority: '0.9', changefreq: 'monthly' },
  { path: '/24x7-lab-testing-bangalore', priority: '0.9', changefreq: 'monthly' },
  { path: '/locations/kengeri/hba1c-test', priority: '0.85', changefreq: 'monthly' },
  { path: '/locations/yelahanka/hba1c-test', priority: '0.85', changefreq: 'monthly' },
  { path: '/cbc-test', priority: '0.9', changefreq: 'weekly' },
  { path: '/hba1c-test', priority: '0.9', changefreq: 'weekly' },
  { path: '/thyroid-test', priority: '0.9', changefreq: 'weekly' },
  { path: '/vitamin-d-test', priority: '0.9', changefreq: 'weekly' },
  { path: '/vitamin-b12-test', priority: '0.9', changefreq: 'weekly' },
  { path: '/liver-function-test', priority: '0.9', changefreq: 'weekly' },
  { path: '/kidney-function-test', priority: '0.9', changefreq: 'weekly' },
  { path: '/lipid-profile-test', priority: '0.9', changefreq: 'weekly' },
  { path: '/qxl', priority: '0.95', changefreq: 'weekly' },
  { path: '/qxl/northhub', priority: '0.95', changefreq: 'weekly' },
  { path: '/qxl/yelahanka', priority: '0.95', changefreq: 'weekly' },
  { path: '/diagnostic-lab-kengeri', priority: '0.9', changefreq: 'monthly' },
  { path: '/diagnostic-lab-yelahanka', priority: '0.9', changefreq: 'monthly' },
  { path: '/diagnostic-lab-nagarabhavi', priority: '0.9', changefreq: 'monthly' },
  { path: '/diagnostic-lab-vijayanagar', priority: '0.9', changefreq: 'monthly' },
  { path: '/careers', priority: '0.5', changefreq: 'monthly' },
  { path: '/test-directory', priority: '0.8', changefreq: 'weekly' },
  { path: '/knowledge-centre', priority: '0.9', changefreq: 'daily' },
  { path: '/blog', priority: '0.9', changefreq: 'daily' },
  { path: '/insights', priority: '0.8', changefreq: 'weekly' },
  { path: '/news', priority: '0.9', changefreq: 'weekly' },
  { path: '/news/qxl-diagnostics-60-hospital-laboratory-partnerships-2028', priority: '0.9', changefreq: 'monthly' },
  { path: '/privacy-policy', priority: '0.3', changefreq: 'yearly' },
  { path: '/terms', priority: '0.3', changefreq: 'yearly' },
];

export async function GET() {
  const lastmod = new Date(SITE_CONTENT_DATETIME).toISOString();
  const urlsXml = STATIC_URLS.filter((u) => isSitemapEligible(u.path) && !OWNED_BY_SPECIFIC_SITEMAP.has(u.path)).map(
    (u) => `  <url>
    <loc>${BASE_URL}${u.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  ).join('\n');

  const resultEntriesXml = resultSitemapEntries()
    .map(
      (entry) => `  <url>
    <loc>${entry.url}</loc>
    <lastmod>${new Date(entry.lastModified).toISOString()}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.85</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}${resultEntriesXml ? `\n${resultEntriesXml}` : ''}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
