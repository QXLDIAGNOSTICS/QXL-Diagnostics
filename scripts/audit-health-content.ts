import { guides } from '../src/lib/qxl-health/content';
import { approved, tests } from '../src/lib/qxl-health/config';

let failures = 0;
for (const g of Object.values(guides)) {
  const words = [
    g.formula,
    g.example,
    ...g.sections.flatMap((s) => [s.heading, s.body]),
    ...g.faqs.flatMap((f) => [f.q, f.a]),
  ]
    .join(' ')
    .trim()
    .split(/\s+/).length;
  const issues: string[] = [];
  if (g.kind === 'tool' && (words < 600 || words > 1000)) issues.push('600–1000 word target');
  if (g.faqs.length < 4 || g.faqs.length > 6) issues.push('4–6 FAQs');
  if (!g.references.length) issues.push('references');
  if (g.tests.some((t) => !tests[t])) issues.push('unmapped test');
  if (g.review && !approved(g)) issues.push('review version or date mismatch');
  if (issues.length) failures++;
  console.log(
    g.slug,
    words,
    'words',
    g.faqs.length,
    'FAQs',
    approved(g) ? 'approved' : 'draft',
    issues
  );
}
if (failures) process.exitCode = 1;
