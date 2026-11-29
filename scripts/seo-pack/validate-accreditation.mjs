#!/usr/bin/env node
// scripts/validate-accreditation.mjs — D14: facility- and test-specific accreditation checks.
//
//   node scripts/validate-accreditation.mjs --site https://qxldiagnostics.com --certs scripts/certs.json
//        [--catalogue catalogue.json] [--out accreditation.csv] [--all]
//
// Checks on every test page (or every page with --all):
//  1. Every certificate number in visible text or JSON-LD is a current one (never MC-6849).
//  2. hasCredential.identifier sits on the right lab node (Kengeri number on the Kengeri @id, etc.).
//  3. With --catalogue (export of /api/tests-catalogue: [{ path, scope:[{facilitySlug, performedHere, inNablScope}] }]):
//     - availableTest back-links exist only for labs where performedHere = true
//     - the page does not say "within the accredited scope" for a test that is in no lab's NABL scope
//  4. Test pages carry MedicalWebPage.reviewedBy + lastReviewed and a MedicalTest node.
import { readFileSync, writeFileSync } from "node:fs";
import { args, fetchText, sitemapUrls, jsonLd, nodes, typesOf, visibleText, pool, toCsv } from "./lib.mjs";

const opt = args({ site: "https://qxldiagnostics.com", certs: "scripts/certs.json", out: "accreditation.csv" });
const cfg = JSON.parse(readFileSync(opt.certs, "utf8"));
const current = new Map(Object.entries(cfg.labs).map(([slug, v]) => [v.number, { slug, id: v.id, ids: v.ids ?? [v.id] }]));
// "issued in lieu of MC-6849" is a correct historical statement, not a current claim.
const HISTORICAL = /(?:in lieu of|replac\w*|earlier certificate)[^<]{0,40}?MC-6849/gi;
const catalogue = opt.catalogue ? new Map(JSON.parse(readFileSync(opt.catalogue, "utf8")).map((t) => [t.path, t])) : null;
const CERT_RE = /\b(MC-\d{3,6}|NABLM[0-9A-Z]{6,})\b/g;

const all = await sitemapUrls(opt.site);
const targets = [...new Set(all.filter((e) => opt.all || e.sitemap.includes(cfg.testSitemapMatch)).map((e) => e.url))];
console.log(`Checking ${targets.length} pages`);

const rows = await pool(targets, 4, async (url) => {
  const r = await fetchText(url);
  const problems = [];
  if (r.status !== 200) return { url, status: r.status, certs_seen: "", problems: `status ${r.status}` };
  const text = visibleText(r.body).replace(HISTORICAL, "");
  const ns = nodes(jsonLd(r.body));
  const seenCerts = new Set([...text.matchAll(CERT_RE)].map((m) => m[1]));

  for (const n of ns) {
    const creds = [].concat(n.hasCredential ?? []);
    for (const c of creds) {
      const num = c.identifier ?? (String(c.name ?? "").match(new RegExp(CERT_RE.source)) || [])[0];
      if (!num) { problems.push(`credential without identifier on ${n["@id"] ?? typesOf(n).join("/")}`); continue; }
      seenCerts.add(num);
      const owner = current.get(num);
      if (owner && n["@id"] && !owner.ids.includes(n["@id"])) problems.push(`${num} attached to ${n["@id"]} (belongs to ${owner.id})`);
    }
  }
  for (const c of seenCerts) {
    if (cfg.retired.includes(c)) problems.push(`RETIRED certificate ${c}`);
    else if (!current.has(c)) problems.push(`unknown certificate ${c}`);
  }

  const path = new URL(url).pathname;
  const isTest = ns.some((n) => typesOf(n).includes("MedicalTest"));
  if (!opt.all && !isTest) problems.push("no MedicalTest node");
  const page = ns.find((n) => typesOf(n).includes("MedicalWebPage"));
  if (!opt.all && (!page?.reviewedBy || !page?.lastReviewed)) problems.push("MedicalWebPage missing reviewedBy/lastReviewed");

  if (catalogue) {
    const t = catalogue.get(path);
    if (!t) problems.push("not in catalogue");
    else {
      const performing = new Set(t.scope.filter((s) => s.performedHere).map((s) => cfg.labs[s.facilitySlug]?.id).filter(Boolean));
      const linked = new Set(ns.filter((n) => n.availableTest).map((n) => n["@id"]));
      for (const id of linked) if (!performing.has(id)) problems.push(`availableTest on ${id} but catalogue says not performed there`);
      for (const id of performing) if (!linked.has(id)) problems.push(`performed at ${id} but no availableTest back-link`);
      const inAnyScope = t.scope.some((s) => s.inNablScope);
      if (!inAnyScope && /within the accredited scope|NABL[- ]accredited test/i.test(text)) problems.push("claims NABL scope for an out-of-scope test");
    }
  }
  return { url, status: r.status, certs_seen: [...seenCerts].join(" "), problems: problems.join("; ") };
});

writeFileSync(opt.out, toCsv(rows));
const bad = rows.filter((r) => r.problems);
console.log(`Pages with accreditation problems: ${bad.length}/${rows.length}. Report: ${opt.out}`);
for (const b of bad.slice(0, 20)) console.log(`  ${b.url}: ${b.problems}`);
if (bad.some((b) => /RETIRED|attached to|out-of-scope|unknown certificate/.test(b.problems))) process.exit(1);
