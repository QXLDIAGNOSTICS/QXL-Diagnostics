/**
 * Links lab-test pages to the matching QXL Smart Health tools (/health-tools/<slug>).
 * Internal links pass relevance both ways: the test page gains a useful companion tool,
 * and each tool page gains crawl paths from strong test pages.
 *
 * Titles and descriptions come from the generated tool catalogue, so a renamed tool
 * never leaves a stale link label. Rebuild the tools with `npm run health-tools:build`.
 */
import catalogue from "../../../public/health-tools/assets/tools.json";

export type HealthToolLink = { slug: string; title: string; description: string; href: string };

type CatalogueTool = { slug: string; title: string; description: string };
const BY_SLUG = new Map((catalogue as CatalogueTool[]).map((t) => [t.slug, t]));

/** Test-slug keyword → tool slugs, most specific first. */
const RULES: [RegExp, string[]][] = [
  [/apob|apolipoprotein/, ["apob-apoa1-ratio", "non-hdl-cholesterol"]],
  [/lipoprotein-?a|lp-?a\b/, ["lipoprotein-a", "non-hdl-cholesterol"]],
  [/lipid|cholesterol|triglyceride/, ["non-hdl-cholesterol", "tg-hdl-ratio", "metabolic-syndrome"]],
  [/glp-?1/, ["glp1-monitoring", "diabetes-monitoring"]],
  [/(^|-)(gtt|ogtt)(-|$)|gestational/, ["gestational-diabetes", "antenatal-test-planner"]],
  [/insulin|homa/, ["homa-ir", "prediabetes-result-checker"]],
  [/hba1c|glucose|sugar|diabet/, ["prediabetes-result-checker", "diabetes-monitoring", "homa-ir"]],
  [/microalbumin|acr\b|albumin-creatinine/, ["urine-acr", "ckd-monitoring"]],
  [/kidney|kft|renal|creatinine|urea|egfr|cystatin/, ["ckd-monitoring", "urine-acr", "kidney-stone-assessment"]],
  [/uric|stone/, ["kidney-stone-assessment"]],
  [/liver|lft|sgpt|sgot|(^|-)(alt|ast|ggt)(-|$)|fib-?4|masld/, ["ast-alt-ratio", "fatty-liver-risk"]],
  [/vitamin-?d/, ["vitamin-d-risk", "postmenopausal-bone-health"]],
  [/b12|folate/, ["vitamin-b12-risk"]],
  [/ferritin|iron/, ["heavy-menstrual-bleeding", "vitamin-b12-risk"]],
  [/calcium|bone|osteo/, ["postmenopausal-bone-health", "vitamin-d-risk"]],
  [/(^|-)psa(-|$)|prostate/, ["prostate-screening"]],
  [/ttg|celiac|coeliac|gliadin/, ["coeliac-risk", "chronic-bloating"]],
  [/calprotectin|elastase|stool|faecal|fecal/, ["chronic-diarrhoea", "chronic-bloating", "colorectal-screening"]],
  [/food-(sensitivity|intolerance)|(^|-)ige(-|$)/, ["chronic-bloating", "chronic-diarrhoea"]],
  [/beta-?hcg|pregnan|double-marker|triple-marker|quadruple/, ["pregnancy-due-date", "pregnancy-week", "antenatal-test-planner"]],
  [/(^|-)pap(-|$)|hpv|cervical/, ["cervical-screening"]],
  [/(^|-)(amh|pcos|lh|fsh|prolactin|testosterone)(-|$)/, ["menstrual-cycle", "ovulation-window", "preconception-checklist"]],
  [/rheumat|anti-?ccp|uric-acid|arthritis/, ["joint-pain-assessment"]],
  [/hair/, ["hair-fall-guide"]],
  [/full-body|health-check|checkup|master-health/, ["preventive-screening-planner", "metabolic-syndrome", "bmr-calculator"]],
];

export function healthToolsForTest(testSlug: string, max = 3): HealthToolLink[] {
  const key = testSlug.toLowerCase().replace(/^\//, "");
  const picked: string[] = [];
  for (const [re, tools] of RULES) {
    if (!re.test(key)) continue;
    for (const t of tools) if (!picked.includes(t)) picked.push(t);
    if (picked.length >= max) break;
  }
  return picked
    .map((slug) => BY_SLUG.get(slug))
    .filter((t): t is CatalogueTool => Boolean(t))
    .slice(0, max)
    .map((t) => ({ slug: t.slug, title: t.title, description: t.description, href: `/health-tools/${t.slug}` }));
}
