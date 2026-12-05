#!/usr/bin/env node
/**
 * After each deploy: checks every AI-search fix against the LIVE site.
 *   INDEXNOW_KEY=<key> node scripts/check-ai-fixes.mjs
 * Needs Node 22.18+ (it reads data/top-tests.ts directly). Exit code 1 if anything fails.
 */
import { qxlRedirects, testRedirectMap } from '../qxl-redirects.mjs';

const SITE = 'https://qxldiagnostics.com';
const KEY = process.env.INDEXNOW_KEY ?? '';
// Optional: point the page checks at a preview deployment first, e.g. QXL_BASE=https://qxl-git-ai-fixes.vercel.app
const BASE = process.env.QXL_BASE ?? SITE;
let failures = 0;
const ok = (msg) => console.log(`  ok    ${msg}`);
const bad = (msg) => {
  failures += 1;
  console.log(`  FAIL  ${msg}`);
};
const warn = (msg) => console.log(`  warn  ${msg}`);

async function head(url) {
  const res = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': 'qxl-checks/1.0' } });
  return { status: res.status, location: res.headers.get('location') ?? '' };
}
async function text(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'qxl-checks/1.0' } });
  return { status: res.status, body: await res.text() };
}

async function checkRedirects() {
  console.log('Fix 1 and 6: redirects');
  const cases = [
    ['https://qxldiagnostics.in/', `${SITE}/`],
    ['https://www.qxldiagnostics.in/packages', `${SITE}/packages`],
    ['http://qxldiagnostics.in/hba1c', `${SITE}/hba1c`],
    ['https://www.qxldiagnostics.com/packages', `${SITE}/packages`],
    ...Object.entries(testRedirectMap)
      .slice(0, 6)
      .map(([from, to]) => [`${SITE}${from}`, `${SITE}${to}`]),
  ];
  for (const [from, to] of cases) {
    try {
      const { status, location } = await head(from);
      const target = location.startsWith('/') ? `${SITE}${location}` : location;
      if (status === 301 && target.replace(/\/$/, '') === to.replace(/\/$/, '')) ok(`${from} -> 301 ${target}`);
      else bad(`${from} -> ${status} ${location || '(no location)'}; expected 301 ${to}`);
    } catch (e) {
      bad(`${from}: ${e.message}`);
    }
  }
  console.log(`  info  ${qxlRedirects.length} redirect rules configured`);
}

async function checkIndexNow() {
  console.log('Fix 4: IndexNow key file');
  if (!KEY) return warn('INDEXNOW_KEY not set; skipped');
  const { status, body } = await text(`${SITE}/${KEY}.txt`);
  if (status === 200 && body.trim() === KEY) ok('key file is live and matches');
  else bad(`key file: HTTP ${status}, body "${body.trim().slice(0, 40)}"`);
}

async function checkSitemaps() {
  console.log('Fix 5 and 6: sitemaps');
  const index = await text(`${BASE}/sitemap.xml`);
  const children = [...index.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  const redirected = new Set(Object.keys(testRedirectMap).map((p) => `${SITE}${p}`));
  for (const child of children) {
    const { status, body } = await text(child.replace(SITE, BASE));
    if (status !== 200) {
      bad(`${child}: HTTP ${status}`);
      continue;
    }
    const urls = [...body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
    const dates = new Set([...body.matchAll(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/g)].map((m) => m[1].slice(0, 10)));
    const stale = urls.filter((u) => redirected.has(u));
    if (stale.length) bad(`${child} still lists redirected URLs: ${stale.slice(0, 3).join(', ')}`);
    if (urls.length > 10 && dates.size === 1) bad(`${child}: ${urls.length} URLs share one lastmod (${[...dates][0]})`);
    else ok(`${child}: ${urls.length} URLs, ${dates.size} distinct lastmod dates`);
  }
}

/** Every object with an @type, from every JSON-LD block (or from a JSON document). */
function nodesOf(data) {
  const out = [];
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node && typeof node === 'object') {
      if (node['@type']) out.push(node);
      Object.values(node).forEach(walk);
    }
  };
  walk(data);
  return out;
}

function jsonLd(html) {
  const blocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const nodes = blocks.flatMap(([, raw]) => nodesOf(JSON.parse(raw)));
  const types = new Set(nodes.flatMap((n) => [].concat(n['@type'])));
  const allDayBusiness = nodes.some(
    (n) =>
      [].concat(n['@type']).includes('MedicalBusiness') &&
      [].concat(n.openingHoursSpecification ?? []).some((h) => h.opens === '00:00' && h.closes === '23:59'),
  );
  return { count: blocks.length, types, allDayBusiness };
}

async function checkSchema() {
  console.log('Fix 3, 7, 8 and 9: JSON-LD');
  const pages = {
    '/': ['DiagnosticLab', 'MedicalBusiness', 'Person', 'WebSite'],
    '/about/facts': ['DiagnosticLab', 'Organization'],
    '/locations/kengeri-main-lab': ['MedicalBusiness', 'BreadcrumbList'],
    '/locations/yelahanka-north-hub': ['MedicalBusiness', 'BreadcrumbList'],
    '/dr-shantakumar-muruda': ['ProfilePage', 'Person'],
    '/hba1c': ['MedicalWebPage', 'MedicalTest', 'Offer'],
    '/24x7-lab-testing-bangalore': ['FAQPage', 'MedicalBusiness'],
    '/locations/kengeri/hba1c-test': ['MedicalTest', 'Offer', 'FAQPage'],
  };
  for (const [path, expected] of Object.entries(pages)) {
    try {
      const { status, body } = await text(`${BASE}${path}`);
      if (status !== 200) {
        bad(`${path}: HTTP ${status}`);
        continue;
      }
      const { count, types, allDayBusiness } = jsonLd(body);
      const missing = expected.filter((t) => !types.has(t));
      if (missing.length) bad(`${path}: ${count} JSON-LD blocks, missing ${missing.join(', ')}`);
      else ok(`${path}: ${[...types].join(', ')}`);
      if (allDayBusiness) bad(`${path}: a lab is marked open 00:00-23:59; walk-in hours are not 24 hours`);
    } catch (e) {
      bad(`${path}: ${e.message}`);
    }
  }
}

async function checkLlmsTxt() {
  console.log('Fix 11: llms.txt');
  const { status, body } = await text(`${BASE}/llms.txt`);
  const must = ['NABLM1126KA10694', 'MC-10025', '6:30 AM to 8 PM', '7 AM to 9 PM'];
  const missing = must.filter((m) => !body.includes(m));
  if (status === 200 && !missing.length) ok('llms.txt has both NABL numbers and current hours');
  else bad(`llms.txt: HTTP ${status}, missing ${missing.join(', ') || 'nothing'}`);
  if (/MC-6849/.test(body)) bad('llms.txt still mentions MC-6849');
}

async function checkPrices() {
  console.log('Fix 7 and 9: prices match the catalogue');
  let TOP_TESTS;
  try {
    ({ TOP_TESTS } = await import('../data/top-tests.ts'));
  } catch {
    return warn('could not import data/top-tests.ts (needs Node 22.18+); skipped');
  }
  const { body } = await text(`${BASE}/api/tests-catalogue`);
  const prices = new Map();
  for (const n of nodesOf(JSON.parse(body))) {
    const price = n.offers && [].concat(n.offers)[0]?.price;
    if (n.name && price != null && !prices.has(n.name)) prices.set(n.name, Number(price));
  }
  for (const t of TOP_TESTS) {
    if (t.price == null) continue;
    const live = prices.get(t.catalogueName);
    if (live == null) warn(`${t.name}: "${t.catalogueName}" not found in the catalogue`);
    else if (live !== t.price) bad(`${t.name}: page says ₹${t.price}, catalogue says ₹${live}`);
    else ok(`${t.name}: ₹${t.price}`);
  }
}

await checkRedirects();
await checkIndexNow();
await checkSitemaps().catch((e) => bad(`sitemaps: ${e.message}`));
await checkSchema();
await checkLlmsTxt().catch((e) => bad(`llms.txt: ${e.message}`));
await checkPrices().catch((e) => bad(`prices: ${e.message}`));
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
