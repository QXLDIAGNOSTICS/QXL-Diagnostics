#!/usr/bin/env node
// Re-runnable audit of qxldiagnostics.com (or staging). Node 18+.
//   node site-audit.mjs                         -> audits https://qxldiagnostics.com
//   node site-audit.mjs https://staging.example -> audits staging
// Checks the issues found on 19 Dec 2026 so the developer can prove each fix:
//   titles reused from the homepage, missing pages, FAQ schema vs visible FAQ count,
//   noindex/canonical, page-level JSON-LD presence, sitemap lastmod coverage,
//   and price consistency between /api/tests-catalogue and each test page's JSON-LD.

const BASE = (process.argv[2] ?? 'https://qxldiagnostics.com').replace(/\/$/, '');
const PAGES = ['/', '/tests', '/test-directory', '/packages', '/book', '/centers', '/speciality-tests', '/specialities', '/contact', '/terms',
  '/privacy-policy', '/refund-and-cancellation-policy', '/refund-policy', '/editorial-policy', '/locations/jayanagar', '/locations/whitefield',
  '/hba1c', '/cbc-test-bangalore', '/thyroid-profile', '/vitamin-d', '/lipid-profile', '/sexual-health', '/home-blood-collection-bangalore'];
const HOME_TITLE = 'QXL Diagnostics | NABL Accredited Diagnostic Lab in Bengaluru';

const get = async (p) => { const r = await fetch(BASE + p, { redirect: 'follow', headers: { 'User-Agent': 'QXL-site-audit/1.0' } }); return { status: r.status, url: r.url, text: await r.text() }; };
const m1 = (re, s) => (s.match(re) ?? [])[1];
const ldBlocks = (html) => [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((x) => { try { return JSON.parse(x[1]); } catch { return { _invalid: true }; } });
const flat = (j) => (j['@graph'] ? j['@graph'] : Array.isArray(j) ? j : [j]);
const types = (blocks) => blocks.flatMap(flat).flatMap((n) => [].concat(n['@type'] ?? []));
const strip = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const fails = [], warns = [], passes = [];
const check = (ok, msg, level = 'fail') => (ok ? passes : level === 'fail' ? fails : warns).push(msg);

for (const p of PAGES) {
  let r; try { r = await get(p); } catch (e) { fails.push(`${p}: fetch error ${e.message}`); continue; }
  const title = m1(/<title>([^<]*)<\/title>/, r.text)?.trim();
  const robots = m1(/<meta name="robots" content="([^"]+)"/, r.text) ?? '';
  const desc = m1(/<meta name="description" content="([^"]*)"/, r.text) ?? '';
  const blocks = ldBlocks(r.text);
  const t = types(blocks);
  if (p === '/refund-policy') { check(r.status === 200 && r.url.endsWith('/refund-and-cancellation-policy'), `${p} redirects to the refund policy`); continue; }
  check(r.status === 200, `${p} returns 200 (got ${r.status})`);
  if (r.status !== 200) continue;
  if (p !== '/') check(title !== HOME_TITLE, `${p} has its own <title> (got "${title}")`);
  if (p !== '/book') check(!/noindex/.test(robots), `${p} is indexable (robots="${robots}")`);
  check(desc.length >= 110 && desc.length <= 170, `${p} meta description length 110–170 (got ${desc.length})`, 'warn');
  check(!blocks.some((b) => b._invalid), `${p} JSON-LD parses`);
  const faq = blocks.flatMap(flat).find((n) => [].concat(n['@type']).includes('FAQPage'));
  if (faq) {
    const text = strip(r.text);
    const qs = faq.mainEntity ?? [];
    const visible = qs.filter((q) => text.includes(q.name.slice(0, 60))).length;
    check(visible === qs.length, `${p} FAQPage: ${visible}/${qs.length} questions visible on the page`);
  }
  if (['/hba1c', '/cbc-test-bangalore', '/thyroid-profile', '/vitamin-d', '/lipid-profile'].includes(p)) {
    check(t.includes('MedicalTest'), `${p} has MedicalTest JSON-LD`);
    const page = blocks.flatMap(flat).find((n) => [].concat(n['@type']).includes('MedicalWebPage'));
    check(!!page?.reviewedBy && !!page?.lastReviewed, `${p} MedicalWebPage has reviewedBy + lastReviewed`);
    check(/Medically reviewed by/i.test(strip(r.text)), `${p} shows a visible "Medically reviewed by" line`);
  }
  if (p === '/packages') check(t.includes('ItemList') || t.includes('Product'), `/packages has ItemList/Product JSON-LD`);
  if (p.startsWith('/locations/')) check(t.includes('BreadcrumbList'), `${p} has BreadcrumbList JSON-LD`);
}

// Sitemaps: lastmod coverage
try {
  const idx = (await get('/sitemap.xml')).text;
  // Child sitemaps list the production host; read them from the site being audited.
  const subs = [...idx.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => BASE + new URL(x[1]).pathname);
  for (const s of subs) {
    const res = await fetch(s);
    const x = res.ok ? await res.text() : '';
    const n = (x.match(/<loc>/g) ?? []).length, lm = (x.match(/<lastmod>/g) ?? []).length;
    check(n > 0, `${s.replace(/^https?:\/\/[^/]+/, '')}: has URLs (lastmod on ${lm}/${n}; only real change dates are published)`, 'warn');
  }
} catch (e) { warns.push(`sitemap check skipped: ${e.message}`); }

// Price consistency: catalogue API vs each test page's Offer price
try {
  const cat = await (await fetch(`${BASE}/api/tests-catalogue`)).json();
  const items = (cat.itemListElement ?? []).map((x) => x.item);
  let checked = 0;
  for (const it of items.slice(0, 40)) {
    const path = new URL(it.url).pathname;
    const page = await get(path);
    const offer = ldBlocks(page.text).flatMap(flat).find((n) => n.offers)?.offers;
    if (!offer) continue;
    checked++;
    check(Number(offer.price) === Number(it.offers.price), `price match ${path}: catalogue ₹${it.offers.price} vs page ₹${offer.price}`);
  }
  passes.push(`price consistency: ${checked} pages compared`);
} catch (e) { warns.push(`price check skipped: ${e.message}`); }

console.log(`\nQXL site audit — ${BASE} — ${new Date().toISOString()}\n`);
for (const f of fails) console.log('FAIL ', f);
for (const w of warns) console.log('WARN ', w);
console.log(`\n${passes.length} passed, ${warns.length} warnings, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
