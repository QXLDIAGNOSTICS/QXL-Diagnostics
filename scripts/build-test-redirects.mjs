#!/usr/bin/env node
/**
 * Fix 6: find test pages that cover the same test and propose one URL per test.
 *
 *   node scripts/build-test-redirects.mjs                       # live: reads the sitemaps and each page's canonical
 *   node scripts/build-test-redirects.mjs --offline urls.txt    # offline: one URL per line, nothing is fetched
 *
 * Writes:
 *   test-redirects.proposed.json   redirects to review, then copy into qxl-redirects.mjs
 *   duplicate-review.csv           groups that need a human decision (possibly different tests, blog overlap)
 *
 * Nothing here changes the site. A person reviews both files first.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SITE = 'https://qxldiagnostics.com';
const SITEMAPS = [`${SITE}/sitemap-tests.xml`, `${SITE}/sitemap-blogs.xml`];
const CATALOGUE = `${SITE}/api/tests-catalogue`;

/** Different slugs for the same test. Left: normalised slug. Right: the test it means. */
const SYNONYMS = {
  thyroid: 'thyroid-profile',
  estradioli: 'estradiol',
  '17-ohp': '17-hydroxyprogesterone',
  '17-alpha-hydroxyprogesterone': '17-hydroxyprogesterone',
  '17-oh-progesterone': '17-hydroxyprogesterone',
  '21-hydroxylase-antibodies-serum': '21-hydroxylase-antibodies',
  '21-oh-antibodies': '21-hydroxylase-antibodies',
  'adrenal-21-hydroxylase-autoantibodies': '21-hydroxylase-antibodies',
  'timed-urinary-urea-excretion': '24-hour-urine-urea',
  '24-hour-urinary-oxalic-acid': '24-hour-urine-oxalate',
  'urinary-oxalate-excretion': '24-hour-urine-oxalate',
  'timed-urine-protein-to-creatinine-ratio': '24-hour-urine-protein-creatinine-ratio',
  '24-hour-urine-pcr': '24-hour-urine-protein-creatinine-ratio',
  'timed-urinary-creatinine': '24-hour-urine-creatinine',
  'daily-creatinine-excretion': '24-hour-urine-creatinine',
  'timed-urine-sugar': '24-hour-urine-glucose',
  '24-hour-glycosuria-measurement': '24-hour-urine-glucose',
  calcitriol: '1-25-dihydroxy-vitamin-d',
  'active-vitamin-d': '1-25-dihydroxy-vitamin-d',
};

/** Final URL for a test when the shortest URL is not the clearest name. */
const PREFERRED = {
  '21-hydroxylase-antibodies': '/21-hydroxylase-antibodies-serum',
  '1-25-dihydroxy-vitamin-d': '/1-25-dihydroxy-vitamin-d',
  '17-hydroxyprogesterone': '/17-hydroxyprogesterone',
  estradiol: '/estradiol',
};

/** Pages that may be different tests (screen vs panel, method variants). Never auto-redirected. */
const REVIEW_FAMILIES = [
  ['ana', 'ana-ifa', 'ana-profile', 'ena-profile'],
  ['troponin', 'high-sensitivity-troponin'],
  ['psa', 'free-psa', 'psa-total-free'],
  ['anca', 'pr3', 'mpo', 'anca-pr3-mpo'],
  ['c3-complement', 'c4-complement', 'complement-c3-c4'],
  ['coeliac-profile', 'ttg-iga-total-iga-celiac'],
  ['vdrl-rpr', 'syphilis'],
  ['hiv', 'hiv-4th-generation', 'hiv-1-2-antibody'],
  ['vitamin-d', '25-oh-2d'],
  ['food-intolerance', 'food-sensitivity'],
  ['testosterone-total', 'testosterone-free', 'testosterone-shbg-profile'],
  ['beta-hcg', 'beta-hcg-tumour-marker', 'free-beta-hcg'],
  ['lipoprotein-a', 'apob'],
];

export const pathOf = (url) => url.replace(/^https?:\/\/[^/]+/, '').replace(/\/+$/, '') || '/';

/** '/tests/hba1c-test-bangalore' -> 'hba1c'; '/thyroid-test' -> 'thyroid-profile'. */
export function testKey(path) {
  let slug = path.toLowerCase().replace(/^\/tests\//, '/').slice(1);
  slug = slug.replace(/-(test-)?(bangalore|bengaluru)$/, '').replace(/-test$/, '');
  return SYNONYMS[slug] ?? slug;
}

export function pickTarget(key, members, canonicals = new Map()) {
  // 1. The URL the pages themselves already declare as canonical (live mode only).
  const votes = new Map();
  for (const m of members) {
    const c = canonicals.get(m);
    if (c && c !== m && members.includes(c)) votes.set(c, (votes.get(c) ?? 0) + 1);
  }
  const voted = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  if (voted) return voted[0];
  // 2. A preferred name, 3. the bare test name, 4. the shortest URL.
  if (PREFERRED[key]) return PREFERRED[key];
  if (members.includes(`/${key}`)) return `/${key}`;
  return [...members].sort((a, b) => a.length - b.length || a.localeCompare(b))[0];
}

export function buildProposal(urls, canonicals = new Map(), statuses = new Map()) {
  const paths = [...new Set(urls.map(pathOf))];
  const testPaths = paths.filter((p) => !p.startsWith('/blog') && statuses.get(p) !== 404);
  const blogPaths = paths.filter((p) => p.startsWith('/blog/'));

  const groups = new Map();
  for (const p of testPaths) {
    const k = testKey(p);
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }

  const redirects = [];
  for (const [key, members] of [...groups.entries()].sort()) {
    const target = pickTarget(key, members, canonicals);
    const renamed = !members.includes(target);
    for (const from of members) {
      if (from === target) continue;
      redirects.push({ from, to: target, key, note: renamed ? `create ${target} first (rename of ${from})` : '' });
    }
    if (renamed && members.length === 1) {
      // single page with a misspelt slug: keep it in the list so the rename is not forgotten
    }
  }

  const review = [];
  for (const family of REVIEW_FAMILIES) {
    const found = family.flatMap((k) => groups.get(k) ?? []);
    if (found.length > 1) review.push({ type: 'maybe-different-tests', key: family.join(' | '), urls: found });
  }
  const seenBlogSets = new Set();
  for (const [key] of [...groups.entries()].sort((a, b) => b[0].length - a[0].length)) {
    if (key.length < 3) continue;
    const re = new RegExp(`(^|-)${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(-|$)`);
    const blogs = blogPaths.filter((b) => re.test(b.slice('/blog/'.length)));
    const signature = blogs.join(' ');
    if (blogs.length > 1 && !seenBlogSets.has(signature)) {
      seenBlogSets.add(signature);
      review.push({ type: 'overlapping-blog-posts', key, urls: blogs });
    }
  }
  return { redirects, review };
}

const csvCell = (v) => `"${String(v).replace(/"/g, '""')}"`;

function writeOutputs({ redirects, review }, mode) {
  writeFileSync(
    'test-redirects.proposed.json',
    JSON.stringify({ generatedAt: new Date().toISOString(), mode, redirects }, null, 2) + '\n',
  );
  const rows = [['type', 'group', 'urls'], ...review.map((r) => [r.type, r.key, r.urls.join(' ')])];
  writeFileSync('duplicate-review.csv', rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n');
  console.log(`${redirects.length} proposed redirects -> test-redirects.proposed.json`);
  console.log(`${review.length} groups to review -> duplicate-review.csv`);
}

async function fetchText(url) {
  const res = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': 'qxl-redirect-audit/1.0' } });
  return { status: res.status, text: res.status === 200 ? await res.text() : '' };
}

async function pool(items, size, fn) {
  const out = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    }),
  );
  return out;
}

async function live() {
  const urls = [];
  for (const sm of SITEMAPS) {
    const { text } = await fetchText(sm);
    urls.push(...[...text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]));
  }
  const cat = await fetchText(CATALOGUE);
  if (cat.text) {
    for (const m of cat.text.matchAll(/"url"\s*:\s*"(https:\/\/qxldiagnostics\.com\/[^"]+)"/g)) urls.push(m[1]);
  }
  const testUrls = [...new Set(urls)].filter((u) => !pathOf(u).startsWith('/blog'));
  const canonicals = new Map();
  const statuses = new Map();
  await pool(testUrls, 6, async (u) => {
    const { status, text } = await fetchText(u);
    statuses.set(pathOf(u), status);
    const tag = text.match(/<link[^>]+rel=["']canonical["'][^>]*>/i)?.[0];
    const href = tag?.match(/href=["']([^"']+)["']/i)?.[1];
    if (href) canonicals.set(pathOf(u), pathOf(href));
  });
  writeOutputs(buildProposal(urls, canonicals, statuses), 'live');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const i = process.argv.indexOf('--offline');
  if (i > -1) {
    const urls = readFileSync(process.argv[i + 1], 'utf8').split(/\s+/).filter(Boolean);
    writeOutputs(buildProposal(urls), 'offline');
  } else {
    live().catch((e) => {
      console.error(e);
      process.exit(1);
    });
  }
}
