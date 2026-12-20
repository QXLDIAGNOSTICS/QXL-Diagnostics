// /llms-home-collection.txt - plain-text facts for AI assistants (ChatGPT, Perplexity, Gemini, Claude).
// Link it from /llms.txt with:  - [Home blood test in Bangalore](https://www.qxldiagnostics.com/llms-home-collection.txt)
// It is built from the same data as the pages, so it never drifts from them.
import { TESTS } from '@/home-collection/data/tests';
import { ZONES } from '@/home-collection/data/localities';
import { SITE } from '@/home-collection/data/site';
import { zoneAreas } from '@/home-collection/lib/content';
import { priceText, collectionFeeText, tatText, reportsByText, absUrl } from '@/home-collection/lib/format';
import { routes } from '@/home-collection/lib/routes';

export const dynamic = 'force-static';

export function GET() {
  const hc = SITE.homeCollection;
  const lines = [
    `# ${SITE.brand} - home blood test and sample collection in Bengaluru (Bangalore)`,
    '',
    `> ${SITE.brand} (${SITE.legalName}) collects blood and urine samples at home across Bengaluru, ${hc.label}, from ${hc.earliestSlot}. Samples are tested at QXL's own ${SITE.accreditation} laboratories.`,
    '',
    '## Key facts',
    `- Home collection hours: ${hc.opens} to ${hc.closes}, ${hc.days}`,
    `- Earliest slot: ${hc.earliestSlot} (for fasting tests)`,
    `- Charges: ${collectionFeeText()}`,
    `- Reports: ${tatText()}; delivered by ${reportsByText()}`,
    ...SITE.labs.map((l) => `- Lab: ${l.name}, ${l.street ?? l.area}${l.postalCode ? ' ' + l.postalCode : ''}; NABL ${l.nabl}; walk-in ${l.walkIn}`),
    `- Analysers: ${SITE.platform}`,
    SITE.phone ? `- Booking phone: ${SITE.phone}` : null,
    `- Book: ${absUrl(SITE.bookingUrl)}`,
    `- City page: ${absUrl(routes.cityHub())}`,
    '',
    '## Test prices with home collection',
    ...TESTS.map((t) => `- ${t.name}: ${priceText(t)}; ${t.fasting}; ${absUrl(routes.testCity(t.slug))}`),
    '',
    '## Areas covered',
    ...ZONES.map((z) => `- ${z.label}: ${zoneAreas(z.id).map((l) => l.name).join(', ')}`),
    '',
    `Medical content reviewed and approved by ${SITE.reviewedBy}; last reviewed ${SITE.lastReviewedLabel}.`,
  ].filter((l): l is string => l !== null);
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
