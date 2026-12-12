#!/usr/bin/env node
/**
 * Post-deploy check for qxldiagnostics.com. Node 18+; no packages needed.
 *
 *   node scripts/verify-live.mjs                       # production
 *   node scripts/verify-live.mjs --base https://<preview>.vercel.app --no-hosts
 *
 * Checks: host redirects (.in, www), every kit redirect, canonicals on destinations, robots.txt,
 * llms.txt, sitemaps, key pages (banners, NAP, HIV safeguards, JSON-LD, H1), /ai-assistant noindex,
 * hreflang pairs, IndexNow key file and the test catalogue. Writes qa-report.csv. Exit code 1 on any FAIL.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

// Finds data/ and config/ next to scripts/, or under src/ when the repo keeps code in src/.
const inRoot = (dir) => (existsSync(path.join(root, dir)) ? path.join(root, dir) : path.join(root, 'src', dir));

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) {
      out[key] = next;
      i++;
    } else out[key] = true;
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const BASE = String(args.base || 'https://qxldiagnostics.com').replace(/\/$/, '');
const PRIMARY = 'https://qxldiagnostics.com';
const CHECK_HOSTS = !args['no-hosts'];
const CONCURRENCY = Number(args.concurrency || 6);
const UA = 'Mozilla/5.0 (compatible; QXL-SEO-verify/1.0)';

const readJson = async (p) => {
  const [dir, ...rest] = p.split('/');
  return JSON.parse(await readFile(path.join(inRoot(dir), ...rest), 'utf8'));
};
const redirects = await readJson('config/redirects.json');
const facts = await readJson('data/facts.json');
const kn = await readJson('data/kannada-pairs.json');
const redirectSources = new Set(redirects.map((r) => r.source));

const results = [];
function record(area, check, status, detail = '') {
  results.push({ area, check, status, detail });
}
const PASS = 'PASS';
const FAIL = 'FAIL';
const WARN = 'WARN';

async function fetchManual(url) {
  const res = await fetch(url, { redirect: 'manual', headers: { 'user-agent': UA } });
  return { status: res.status, location: res.headers.get('location') };
}

async function fetchPage(url) {
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': UA } });
    const text = await res.text();
    return { status: res.status, url: res.url, text, contentType: res.headers.get('content-type') || '' };
  } catch (e) {
    return { status: 0, url, text: '', contentType: '', error: String(e) };
  }
}

/** Follows redirects one hop at a time. */
async function trace(url, maxHops = 5) {
  const hops = [];
  let current = url;
  for (let i = 0; i < maxHops; i++) {
    let r;
    try {
      r = await fetchManual(current);
    } catch (e) {
      hops.push({ url: current, status: 0, error: String(e) });
      return { hops, final: current, finalStatus: 0 };
    }
    hops.push({ url: current, status: r.status });
    if (r.status >= 300 && r.status < 400 && r.location) {
      current = new URL(r.location, current).toString();
      continue;
    }
    return { hops, final: current, finalStatus: r.status };
  }
  return { hops, final: current, finalStatus: -1 };
}

const pathOf = (u) => {
  const p = new URL(u).pathname.replace(/\/+$/, '');
  return p === '' ? '/' : p;
};

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) out[m[1].toLowerCase()] = m[3] ?? m[4] ?? '';
  return out;
}
function linkTags(html) {
  return [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => attrs(m[0]));
}
function canonicalOf(html) {
  return linkTags(html).find((a) => (a.rel || '').toLowerCase() === 'canonical')?.href || null;
}
function robotsMeta(html) {
  const m = [...html.matchAll(/<meta\b[^>]*>/gi)].map((x) => attrs(x[0])).find((a) => (a.name || '').toLowerCase() === 'robots');
  return m?.content?.toLowerCase() || '';
}
function hreflangs(html) {
  return linkTags(html)
    .filter((a) => (a.rel || '').toLowerCase() === 'alternate' && a.hreflang)
    .map((a) => ({ lang: a.hreflang.toLowerCase(), href: a.href }));
}
function jsonLdTypes(html) {
  const types = new Set();
  let errors = 0;
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node && typeof node === 'object') {
      const t = node['@type'];
      if (typeof t === 'string') types.add(t);
      if (Array.isArray(t)) t.forEach((x) => types.add(x));
      Object.values(node).forEach(walk);
    }
  };
  for (const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      walk(JSON.parse(m[1]));
    } catch {
      errors++;
    }
  }
  return { types, errors };
}
const visibleText = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');

async function pool(items, worker) {
  const queue = [...items];
  const runners = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length) await worker(queue.shift());
  });
  await Promise.all(runners);
}

// ---------------------------------------------------------------- A. host redirects
if (CHECK_HOSTS) {
  const hostCases = [
    ['https://www.qxldiagnostics.com/', '/'],
    ['https://www.qxldiagnostics.com/packages', '/packages'],
    ['http://qxldiagnostics.com/', '/'],
    ['https://qxldiagnostics.in/', '/'],
    ['https://www.qxldiagnostics.in/', '/'],
    ['https://qxldiagnostics.in/packages', '/packages'],
    ['https://www.qxldiagnostics.in/sexual-health', '/sexual-health'],
  ];
  await pool(hostCases, async ([from, expectPath]) => {
    const t = await trace(from);
    const permanent = t.hops.slice(0, -1).every((h) => h.status === 301 || h.status === 308);
    const ok =
      t.hops.length > 1 && permanent && t.final.startsWith(PRIMARY) && pathOf(t.final) === expectPath && t.finalStatus === 200;
    record('Hosts', `${from} -> ${PRIMARY}${expectPath}`, ok ? PASS : FAIL, t.hops.map((h) => `${h.status} ${h.url}`).join(' | '));
  });
}

// ---------------------------------------------------------------- B. kit redirects and destination canonicals
const destinations = new Map();
await pool(redirects, async (r) => {
  const t = await trace(BASE + r.source);
  const first = t.hops[0]?.status;
  const okPermanent = first === 301 || first === 308;
  const okDest = pathOf(t.final) === r.destination && t.finalStatus === 200;
  const hopsCount = t.hops.length - 1;
  record(
    'Redirects',
    `${r.source} -> ${r.destination}`,
    okPermanent && okDest && hopsCount === 1 ? PASS : okPermanent && okDest ? WARN : FAIL,
    `${t.hops.map((h) => h.status).join('>')} final ${pathOf(t.final)}${hopsCount > 1 ? ' (more than one hop)' : ''}`,
  );
  destinations.set(r.destination, true);
});
await pool([...destinations.keys()], async (dest) => {
  const page = await fetchPage(BASE + dest);
  const canon = canonicalOf(page.text);
  const ok = page.status === 200 && canon && pathOf(canon) === dest;
  record('Canonicals', dest, ok ? PASS : FAIL, `status ${page.status}, canonical ${canon || 'missing'}`);
});

// ---------------------------------------------------------------- D. robots.txt
{
  const r = await fetchPage(`${BASE}/robots.txt`);
  const lines = r.text.split(/\r?\n/).map((l) => l.trim());
  record('robots.txt', 'served', r.status === 200 ? PASS : FAIL, `status ${r.status}`);
  record('robots.txt', 'lists sitemap', lines.some((l) => /^sitemap:\s*https:\/\/qxldiagnostics\.com\/sitemap\.xml$/i.test(l)) ? PASS : FAIL);
  record('robots.txt', 'does not block the whole site', lines.some((l) => /^disallow:\s*\/$/i.test(l)) ? FAIL : PASS);
}

// ---------------------------------------------------------------- E. llms.txt
{
  const r = await fetchPage(`${BASE}/llms.txt`);
  const hc = facts.homeCollection;
  const needed = [
    ...facts.labs.map((l) => l.nabl.certificate),
    ...facts.labs.map((l) => l.streetAddress),
    facts.contact.phoneDisplay,
    `${hc.opens}-${hc.closes}`,
    hc.freeCondition,
  ];
  const missing = needed.filter((n) => !r.text.includes(n));
  record('llms.txt', 'served with current facts', r.status === 200 && !missing.length ? PASS : FAIL, missing.length ? `missing: ${missing.join(', ')}` : '');
  const stale = redirects.filter((x) => r.text.includes(`qxldiagnostics.com${x.source})`));
  record('llms.txt', 'links only canonical URLs', stale.length ? FAIL : PASS, stale.slice(0, 5).map((x) => x.source).join(', '));
}

// ---------------------------------------------------------------- F. sitemaps
{
  const idx = await fetchPage(`${BASE}/sitemap.xml`);
  const children = [...idx.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  record('Sitemaps', 'index served', idx.status === 200 && children.length ? PASS : FAIL, `${children.length} child sitemaps`);
  await pool(children, async (loc) => {
    const childUrl = BASE + pathOf(loc);
    const c = await fetchPage(childUrl);
    const locs = [...c.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
    const lastmods = [...c.text.matchAll(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/g)].map((m) => m[1]);
    const redirected = locs.filter((u) => redirectSources.has(pathOf(u)));
    const wrongHost = locs.filter((u) => !u.startsWith(PRIMARY));
    let status = PASS;
    const notes = [`${locs.length} URLs`];
    if (c.status !== 200 || locs.length === 0) status = FAIL;
    if (redirected.length) {
      status = FAIL;
      notes.push(`${redirected.length} redirecting URLs, e.g. ${pathOf(redirected[0])}`);
    }
    if (wrongHost.length) {
      status = FAIL;
      notes.push(`${wrongHost.length} URLs not on ${PRIMARY}`);
    }
    if (lastmods.length > 10 && new Set(lastmods).size === 1) {
      if (status === PASS) status = WARN;
      notes.push(`every lastmod is ${lastmods[0]}`);
    }
    record('Sitemaps', pathOf(loc), status, notes.join('; '));
  });
}

// ---------------------------------------------------------------- G. key pages
const FORBIDDEN = [
  'Doctor review in progress',
  'Not yet clinically signed off',
  'under construction',
  'Mysuru Road', // Kengeri is on "Mysore Road"
  '8105085888', // retired .in WhatsApp number
  '81050 85888',
  '6:30 AM to 8:00 PM', // old Kengeri walk-in hours; both labs are now 7 AM to 9 PM
  '6:30 AM to 8 PM',
];
// STI PCR (NAAT) report time is facts.hivTestingPolicy.naatPcrTurnaroundDays; these older figures must be gone.
const STALE_STI_TAT = ['24–48 hours', '24-48 hours', '24–48 hrs', '24-48 hrs'];
const stiTat = `${facts.hivTestingPolicy.naatPcrTurnaroundDays} days`;
const labById = Object.fromEntries(facts.labs.map((l) => [l.id, l]));
const PAGES = [
  { path: '/', types: ['MedicalOrganization', 'WebSite'] },
  { path: '/hba1c', types: ['MedicalWebPage', 'MedicalTest'] },
  { path: '/sexual-health', types: ['MedicalWebPage'], hiv: true, sti: true },
  { path: '/tests/hiv-4th-generation-test', types: ['MedicalWebPage'], hiv: true },
  { path: '/tests/chlamydia-gonorrhea-pcr', types: ['MedicalWebPage'], sti: true },
  { path: '/packages/triple-sti-pcr-screen', types: ['MedicalWebPage'], sti: true },
  { path: '/packages/essential-sti-screening', types: ['MedicalWebPage'], hiv: true, sti: true },
  { path: '/locations/kengeri-main-lab', types: ['DiagnosticLab'], labs: ['kengeri'] },
  { path: '/locations/yelahanka-north-hub', types: ['DiagnosticLab'], labs: ['yelahanka'] },
  { path: '/centers', types: [], labs: ['kengeri', 'yelahanka'] },
  { path: '/book', types: [], h1: true },
  { path: '/packages', types: [] },
  { path: '/quality-accreditation', types: [] },
];
await pool(PAGES, async (p) => {
  const r = await fetchPage(BASE + p.path);
  if (r.status !== 200) return record('Pages', p.path, FAIL, `status ${r.status}`);
  const text = visibleText(r.text);
  const found = FORBIDDEN.filter((f) => text.toLowerCase().includes(f.toLowerCase()));
  record('Pages', `${p.path}: no banners, placeholders or out-of-date facts`, found.length ? FAIL : PASS, found.join(', '));
  const { types, errors } = jsonLdTypes(r.text);
  const missing = p.types.filter((t) => !types.has(t));
  record('Pages', `${p.path}: JSON-LD`, missing.length || errors ? FAIL : PASS, `${[...types].join(', ') || 'none'}${errors ? `; ${errors} invalid blocks` : ''}`);
  if (p.hiv) {
    const ok = /consent/i.test(text) && /\b18\b/.test(text) && /counsell?ing/i.test(text);
    record('Pages', `${p.path}: HIV consent, counselling and 18+ shown`, ok ? PASS : FAIL);
  }
  if (p.sti) {
    const stale = STALE_STI_TAT.filter((t) => text.toLowerCase().includes(t));
    const shown = text.includes(stiTat);
    record('Pages', `${p.path}: STI PCR report time shown as ${stiTat}`, shown && !stale.length ? PASS : FAIL, stale.length ? `still says ${stale.join(', ')}` : shown ? '' : `"${stiTat}" not on the page`);
  }
  for (const id of p.labs || []) {
    const lab = labById[id];
    record('Pages', `${p.path}: ${lab.shortName} address matches facts.json`, text.includes(lab.streetAddress) ? PASS : FAIL, lab.streetAddress);
  }
  if (p.h1) record('Pages', `${p.path}: has an H1`, /<h1[\s>]/i.test(r.text) ? PASS : FAIL);
  if (p.path === '/') {
    record('Pages', 'main menu does not link /ai-assistant', /href=["'](https:\/\/qxldiagnostics\.com)?\/ai-assistant["']/i.test(r.text) ? FAIL : PASS);
  }
});

// ---------------------------------------------------------------- H. /ai-assistant
{
  const r = await fetchPage(`${BASE}/ai-assistant`);
  const ok = r.status === 404 || r.status === 410 || robotsMeta(r.text).includes('noindex');
  record('Pages', '/ai-assistant is noindex or removed', ok ? PASS : FAIL, `status ${r.status}, robots "${robotsMeta(r.text)}"`);
}

// ---------------------------------------------------------------- I. hreflang
await pool(kn.pairs.slice(0, 6), async ({ kn: knPath, en: enPath }) => {
  const [en, knp] = await Promise.all([fetchPage(BASE + enPath), fetchPage(BASE + knPath)]);
  const enAlt = hreflangs(en.text);
  const knAlt = hreflangs(knp.text);
  const ok =
    enAlt.some((a) => a.lang === 'kn-in' && pathOf(a.href) === knPath) && knAlt.some((a) => a.lang === 'en-in' && pathOf(a.href) === enPath);
  record('hreflang', `${enPath} <-> ${knPath}`, ok ? PASS : FAIL);
});

// ---------------------------------------------------------------- J. IndexNow key
{
  const files = (await readdir(path.join(root, 'public'))).filter((f) => /^[a-f0-9]{32}\.txt$/.test(f));
  if (!files.length) record('IndexNow', 'key file', WARN, 'no key file in public/');
  for (const f of files) {
    const r = await fetchPage(`${BASE}/${f}`);
    record('IndexNow', `/${f} served`, r.status === 200 && r.text.trim() === f.replace('.txt', '') ? PASS : FAIL, `status ${r.status}`);
  }
}

// ---------------------------------------------------------------- J2. logo used in the schema
{
  const logoPath = new URL(facts.brand.logoUrl).pathname;
  let status = 0;
  let type = '';
  try {
    const res = await fetch(BASE + logoPath, { headers: { 'user-agent': UA } });
    status = res.status;
    type = res.headers.get('content-type') || '';
    await res.arrayBuffer();
  } catch {
    /* unreachable */
  }
  record('Logo', `${logoPath} is served as an image`, status === 200 && type.startsWith('image/') ? PASS : FAIL, `status ${status} ${type}`);
}

// ---------------------------------------------------------------- K. test catalogue
{
  const r = await fetchPage(`${BASE}/api/tests-catalogue`);
  let data = null;
  try {
    data = JSON.parse(r.text);
  } catch {
    /* not JSON */
  }
  if (!data) record('Catalogue', '/api/tests-catalogue is JSON', FAIL, `status ${r.status}`);
  else {
    const items = (data.itemListElement || []).map((x) => x.item || x);
    const urls = items.map((i) => i.url).filter(Boolean);
    const stale = urls.filter((u) => redirectSources.has(pathOf(u)));
    const names = items.map((i) => (i.name || '').toLowerCase());
    const dupNames = names.filter((n, i) => n && names.indexOf(n) !== i);
    record('Catalogue', 'every url is canonical', stale.length ? FAIL : PASS, stale.slice(0, 5).map(pathOf).join(', '));
    record('Catalogue', 'no duplicate tests', dupNames.length ? WARN : PASS, dupNames.slice(0, 3).join('; '));
  }
}

// ---------------------------------------------------------------- report
const order = { FAIL: 0, WARN: 1, PASS: 2 };
results.sort((a, b) => order[a.status] - order[b.status] || a.area.localeCompare(b.area));
const counts = results.reduce((acc, r) => ((acc[r.status] = (acc[r.status] || 0) + 1), acc), {});
for (const r of results) if (r.status !== PASS || args.verbose) console.log(`${r.status.padEnd(4)} ${r.area.padEnd(11)} ${r.check}${r.detail ? `  [${r.detail}]` : ''}`);
console.log(`\n${BASE}: ${counts.PASS || 0} pass, ${counts.WARN || 0} warn, ${counts.FAIL || 0} fail`);
const csv = ['status,area,check,detail', ...results.map((r) => [r.status, r.area, r.check, r.detail].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))];
await writeFile(path.join(process.cwd(), 'qa-report.csv'), csv.join('\n') + '\n');
console.log('Full report: qa-report.csv');
process.exit(counts.FAIL ? 1 : 0);
