#!/usr/bin/env node
// scripts/reconcile-legacy.mjs — D11: reconcile every historical (WordPress / .in / old .com) URL,
// especially clinical pages, with the current site.
//
// Inputs (any combination):
//   --old old-urls.txt          one URL per line (Search Console > Pages export for qxldiagnostics.in AND .com,
//                               plus backlink targets from Search Console > Links)
//   --old-sitemap URL           an old WordPress sitemap, e.g. https://qxldiagnostics.in/wp-sitemap.xml
//                               or https://qxldiagnostics.in/sitemap_index.xml (Yoast) while it is still up
//   --site https://qxldiagnostics.com
// Outputs:
//   reconcile.csv                         every old URL, what happens to it today, suggested action
//   redirects/legacy-redirects.json       high-confidence redirects (score >= --min, default 0.6) for next.config
//   legacy-in/htaccess-rules.txt          the same as Apache rules for the .in host
//
// Review reconcile.csv by hand. Rows marked needs_review=yes must be decided by a person:
// map to the closest current page, recreate the clinical content (reviewed), or let it 410.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { args, fetchText, sitemapUrls, canonical, pool, toCsv } from "./lib.mjs";

const opt = args({ site: "https://qxldiagnostics.com", min: "0.6" });
const SITE = new URL(opt.site).origin;
const MIN = Number(opt.min);
const STOP = new Set(["bangalore", "bengaluru", "in", "the", "and", "of", "a", "for", "test", "tests", "qxl", "diagnostics", "lab", "html", "php", "page", "blog", "www"]);

const old = new Set();
if (opt.old) for (const line of readFileSync(opt.old, "utf8").split(/\r?\n/)) if (/^https?:\/\//.test(line.trim())) old.add(line.trim());
if (opt["old-sitemap"]) for (const e of await sitemapUrlsFrom(opt["old-sitemap"])) old.add(e);
if (!old.size) { console.error("No old URLs. Pass --old file and/or --old-sitemap URL."); process.exit(1); }

const current = [...new Set((await sitemapUrls(SITE)).map((e) => e.url.replace(/\/+$/, "") || SITE))];
const tokens = (p) => new Set(decodeURIComponent(p).toLowerCase().split(/[^a-z0-9]+/).filter((t) => t && !STOP.has(t)));
const currentTok = current.map((u) => ({ u, t: tokens(new URL(u).pathname) }));

function bestMatch(path) {
  const t = tokens(path);
  if (!t.size) return { url: `${SITE}/`, score: 0 };
  let best = { url: "", score: 0 };
  for (const c of currentTok) {
    const inter = [...t].filter((x) => c.t.has(x)).length;
    const score = inter / (t.size + c.t.size - inter || 1);
    if (score > best.score) best = { url: c.u, score };
  }
  return best;
}

const rows = await pool([...old], 4, async (oldUrl) => {
  const u = new URL(oldUrl);
  const path = u.pathname.replace(/\/+$/, "") || "/";
  const onCom = `${SITE}${path}`;
  const r = await fetchText(onCom, { redirect: "manual" });
  let action = "", destination = "", score = "", review = "no";
  if (r.status === 200) {
    const can = canonical(r.body);
    if (can && can.replace(/\/+$/, "") !== onCom) { action = "redirect to canonical"; destination = can; }
    else { action = u.hostname.endsWith(".in") ? "same path exists on .com (host redirect covers it)" : "live, keep"; destination = onCom; }
  } else if (r.status >= 300 && r.status < 400) {
    action = "already redirects"; destination = new URL(r.location ?? "/", onCom).toString();
  } else {
    const m = bestMatch(path);
    score = m.score.toFixed(2);
    destination = m.url;
    if (m.score >= MIN) action = "redirect to closest match";
    else { action = m.score >= 0.3 ? "REVIEW: weak match" : "REVIEW: no equivalent (recreate or 410)"; review = "yes"; }
  }
  return { old_url: oldUrl, status_on_com: r.status, action, destination, score, needs_review: review };
});

writeFileSync("reconcile.csv", toCsv(rows));

const redirects = rows
  .filter((r) => ["redirect to canonical", "redirect to closest match"].includes(r.action))
  .map((r) => ({ source: new URL(r.old_url).pathname.replace(/\/+$/, "") || "/", destination: new URL(r.destination).pathname }))
  .filter((r) => r.source !== r.destination && r.source !== "/");
const uniq = [...new Map(redirects.map((r) => [r.source, r])).values()];
mkdirSync("docs/seo/tracking", { recursive: true });
writeFileSync("docs/seo/tracking/legacy-redirects.json", JSON.stringify(uniq, null, 2) + "\n");

const ht = uniq.map((r) => `RewriteRule ^${r.source.slice(1).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/?$ ${SITE}${r.destination} [R=301,L,NC]`);
if (existsSync("legacy-in")) writeFileSync("legacy-in/htaccess-rules.txt", ht.join("\n") + "\n");

const tally = rows.reduce((m, r) => ((m[r.action] = (m[r.action] ?? 0) + 1), m), {});
console.log(`Old URLs: ${rows.length}`);
for (const [k, v] of Object.entries(tally)) console.log(`  ${String(v).padStart(4)}  ${k}`);
console.log(`Wrote reconcile.csv, docs/seo/tracking/legacy-redirects.json (${uniq.length} rules)${existsSync("legacy-in") ? ", legacy-in/htaccess-rules.txt" : ""}`);

async function sitemapUrlsFrom(root) {
  const out = [];
  const LOC = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  const top = await fetchText(root);
  const locs = [...top.body.matchAll(LOC)].map((m) => m[1]);
  if (!/<sitemapindex/i.test(top.body)) return locs;
  for (const c of locs) { const r = await fetchText(c); out.push(...[...r.body.matchAll(LOC)].map((m) => m[1])); }
  return out;
}
