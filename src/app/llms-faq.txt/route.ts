// /llms-faq.txt - every published FAQ as plain text for AI assistants.
// Link from /llms.txt:  - [Blood test and home collection FAQs](https://www.qxldiagnostics.com/llms-faq.txt)
import { FAQ_CATEGORIES, faqsFor } from '@/home-collection/lib/faq-bank';
import { SITE } from '@/home-collection/data/site';
import { absUrl } from '@/home-collection/lib/format';
import { routes } from '@/home-collection/lib/routes';

export const dynamic = 'force-static';

export function GET() {
  const out: string[] = [
    `# ${SITE.brand}: blood test and home sample collection FAQs (Bengaluru)`,
    '',
    `> Answers from ${SITE.brand}, a NABL-accredited diagnostic lab in Bengaluru with home sample collection ${SITE.homeCollection.label}. Medical content reviewed and approved by ${SITE.reviewedBy}; last reviewed ${SITE.lastReviewedLabel}.`,
    '',
  ];
  for (const c of FAQ_CATEGORIES) {
    out.push(`## ${c.heading}`, `Source: ${absUrl(routes.faqCategory(c.id))}`, '');
    for (const f of faqsFor(c.id)) out.push(`Q: ${f.q}`, `A: ${f.a}`, '');
  }
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
