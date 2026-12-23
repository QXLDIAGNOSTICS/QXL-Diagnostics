// /sitemap-home-collection.xml - only pages that lib/indexing.ts allows Google to index.
// Listed in the sitemap index (src/app/sitemap.xml/route.ts). Submit it in Google Search Console
// and Bing Webmaster Tools. lastmod = the medical review date of these pages (SITE.lastReviewed).
import { FAQ_CATEGORIES, faqsFor } from '@/home-collection/lib/faq-bank';
import { TESTS } from '@/home-collection/data/tests';
import { SITE } from '@/home-collection/data/site';
import { PAGE_LOCALITIES } from '@/home-collection/lib/content';
import { isLocalityIndexable, isTestLocalityIndexable, isTestCityIndexable } from '@/home-collection/lib/indexing';
import { routes } from '@/home-collection/lib/routes';
import { absUrl } from '@/home-collection/lib/format';

export const dynamic = 'force-static';

export function GET() {
  const lastmod = SITE.lastReviewed;
  const urls: string[] = [routes.cityHub(), '/home-test-price', ...FAQ_CATEGORIES.filter((c) => faqsFor(c.id).length > 0).map((c) => routes.faqCategory(c.id))];
  for (const t of TESTS) if (isTestCityIndexable(t)) urls.push(routes.testCity(t.slug));
  for (const l of PAGE_LOCALITIES) {
    // Hub is skipped where /locations/<area> already ranks; its test pages still qualify.
    if (isLocalityIndexable(l)) urls.push(routes.locality(l.slug));
    for (const t of TESTS) if (isTestLocalityIndexable(l, t)) urls.push(routes.testLocality(l.slug, t.slug));
  }
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${absUrl(u)}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n') +
    '\n</urlset>\n';
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
