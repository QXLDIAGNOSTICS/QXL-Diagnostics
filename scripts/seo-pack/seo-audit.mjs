#!/usr/bin/env node
// scripts/seo-audit.mjs — crawl every sitemap URL and report on-page SEO problems.
// Covers D10 (duplicate sitemap URLs), retired facts (old NABL number, old addresses), H1, titles,
// descriptions, canonicals, noindex, JSON-LD validity, sitewide-FAQ leaks, Bangalore/Bengaluru mixing.
//
//   node scripts/seo-audit.mjs --site https://qxldiagnostics.com --out seo-audit.csv [--limit 50] [--concurrency 4] [--fail-on-error]
import { writeFileSync } from "node:fs";
import {
  args, fetchText, sitemapUrls, title, meta, canonical, hreflangs, jsonLd, nodes, typesOf, visibleText, tags, pool, toCsv,
} from "./lib.mjs";

const opt = args({ site: "https://qxldiagnostics.com", out: "seo-audit.csv", concurrency: "4" });
const SITE = new URL(opt.site);
// Keep in sync with RETIRED_STRINGS in lib/site-facts.ts
const RETIRED = ["MC-6849", "L Square", "RMZ Galleria", "qxldiagnostics@gmail.com", "Mysuru Road", "qxldiagnostics.in"];
// "issued in lieu of MC-6849" is a correct historical statement, not a current claim.
const HISTORICAL = /(?:in lieu of|replac\w*|earlier certificate)[^<]{0,40}?MC-6849/gi;
const SITEWIDE_FAQ_MARKER = "Which is a good NABL Accredited diagnostic lab in Bengaluru";

function norm(u) {
  const x = new URL(u);
  x.hash = ""; x.search = "";
  let p = x.pathname.replace(/\/+$/, "") || "/";
  return `${x.protocol}//${x.host.replace(/^www\./, "")}${p}`;
}

const entries = await sitemapUrls(SITE.origin);
console.log(`Sitemap entries: ${entries.length}`);

// ---- D10: duplicates across (and within) child sitemaps, and non-canonical forms ----
const seen = new Map();
const sitemapIssues = [];
for (const e of entries) {
  const n = norm(e.url);
  if (e.url !== n && e.url !== n + "/") sitemapIssues.push({ url: e.url, issue: "non-canonical form in sitemap", where: e.sitemap });
  if (/^http:|\/\/www\./.test(e.url)) sitemapIssues.push({ url: e.url, issue: "http or www URL in sitemap", where: e.sitemap });
  if (e.url.endsWith("/") && new URL(e.url).pathname !== "/") sitemapIssues.push({ url: e.url, issue: "trailing slash in sitemap", where: e.sitemap });
  if (seen.has(n)) sitemapIssues.push({ url: n, issue: "DUPLICATE sitemap URL", where: `${seen.get(n)}  AND  ${e.sitemap}` });
  else seen.set(n, e.sitemap);
}
const unique = [...seen.keys()];
const urls = opt.limit ? unique.slice(0, Number(opt.limit)) : unique;

const titles = new Map();
const rows = await pool(urls, Number(opt.concurrency), async (url) => {
  const r = await fetchText(url, { redirect: "manual" });
  const issues = [];
  const row = { url, status: r.status, location: r.location ?? "", title: "", title_len: 0, desc_len: 0, h1_count: 0,
    canonical: "", robots: "", jsonld_types: "", faq_blocks: 0, hreflang: "", words: 0, issues: "" };
  if (r.status >= 300 && r.status < 400) issues.push(`redirects (${r.status}) but is listed in sitemap`);
  if (r.status !== 200) { row.issues = issues.concat(r.status === 0 ? [`fetch failed: ${r.error}`] : [`status ${r.status}`]).join("; "); return row; }

  const html = r.body;
  const text = visibleText(html);
  row.title = title(html) ?? "";
  row.title_len = row.title.length;
  const desc = meta(html, "description") ?? "";
  row.desc_len = desc.length;
  row.h1_count = (html.match(/<h1[\s>]/gi) || []).length;
  row.canonical = canonical(html) ?? "";
  row.robots = meta(html, "robots") ?? "";
  row.hreflang = hreflangs(html);
  row.words = text.split(" ").length;

  const blocks = jsonLd(html);
  const ns = nodes(blocks);
  row.jsonld_types = [...new Set(ns.flatMap(typesOf))].join(" ");
  row.faq_blocks = ns.filter((n) => typesOf(n).includes("FAQPage")).length;

  if (!row.title) issues.push("missing <title>");
  else if (row.title_len > 65) issues.push(`title ${row.title_len} chars (>65)`);
  if (!desc) issues.push("missing meta description");
  else if (row.desc_len > 160) issues.push(`description ${row.desc_len} chars (>160)`);
  if (row.h1_count === 0) issues.push("no <h1>");
  if (row.h1_count > 1) issues.push(`${row.h1_count} <h1> tags`);
  if (!row.canonical) issues.push("no canonical");
  else if (norm(row.canonical) !== norm(url)) issues.push(`canonical points elsewhere: ${row.canonical}`);
  if (/noindex/i.test(row.robots)) issues.push("noindex page listed in sitemap");
  if (blocks.some((b) => b.__invalid)) issues.push("invalid JSON-LD");
  if (html.includes(SITEWIDE_FAQ_MARKER)) issues.push("sitewide FAQ block still present");
  for (const f of ns.filter((n) => typesOf(n).includes("FAQPage"))) {
    const qs = [].concat(f.mainEntity ?? []).map((q) => q.name).filter(Boolean);
    const hidden = qs.filter((q) => !text.includes(q.slice(0, 40)));
    if (hidden.length) issues.push(`FAQ schema questions not visible on page: ${hidden.length}/${qs.length}`);
  }
  const htmlNoHistory = html.replace(HISTORICAL, "");
  for (const s of RETIRED) if (htmlNoHistory.includes(s)) issues.push(`retired string "${s}"`);
  if (/\bBangalore\b/.test(row.title) && /\bBengaluru\b/.test(row.title)) issues.push("title uses both Bangalore and Bengaluru");
  if (/googletagmanager\.com\/ns\.html/.test(text)) issues.push("GTM noscript URL visible as text");
  if (tags(html, "meta").some((m) => (m.name || m.property || "").startsWith("meta-"))) issues.push('meta tags named "meta-…" (broken OG/Twitter)');
  const ogTitle = meta(html, "og:title");
  if (!ogTitle) issues.push("no og:title");

  if (row.title) titles.set(row.title, [...(titles.get(row.title) ?? []), url]);
  row.issues = issues.join("; ");
  return row;
});

for (const [t, list] of titles) if (list.length > 1) for (const u of list) {
  const r = rows.find((x) => x.url === u);
  r.issues = [r.issues, `duplicate title shared by ${list.length} URLs`].filter(Boolean).join("; ");
}

writeFileSync(opt.out, toCsv(rows));
if (sitemapIssues.length) writeFileSync(opt.out.replace(/\.csv$/, "") + "-sitemap.csv", toCsv(sitemapIssues));

const withIssues = rows.filter((r) => r.issues);
const dupes = sitemapIssues.filter((s) => s.issue.startsWith("DUPLICATE"));
console.log(`Pages checked: ${rows.length}; with issues: ${withIssues.length}; sitemap problems: ${sitemapIssues.length} (duplicates: ${dupes.length})`);
for (const d of dupes) console.log(`  DUPLICATE ${d.url}  in  ${d.where}`);
const tally = {};
for (const r of withIssues) for (const i of r.issues.split("; ")) { const k = i.replace(/\d+/g, "#"); tally[k] = (tally[k] ?? 0) + 1; }
for (const [k, v] of Object.entries(tally).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(4)}  ${k}`);
console.log(`Report: ${opt.out}`);

const hard = /retired string|sitewide FAQ|invalid JSON-LD|DUPLICATE|no <h1>|noindex page listed/;
if (opt["fail-on-error"] && (rows.some((r) => hard.test(r.issues)) || dupes.length)) process.exit(1);
