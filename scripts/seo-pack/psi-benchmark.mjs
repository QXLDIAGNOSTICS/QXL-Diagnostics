#!/usr/bin/env node
// scripts/psi-benchmark.mjs — D13: Core Web Vitals for QXL vs Bangalore competitors via the PageSpeed Insights API.
// Field data (real Chrome users, 28 days) where Google has enough traffic; lab data always.
//
//   PSI_KEY=... node scripts/psi-benchmark.mjs [--strategy mobile] [--out psi.csv]
// Get a key: Google Cloud console > APIs & Services > enable "PageSpeed Insights API" > Credentials.
import { writeFileSync } from "node:fs";
import { args, toCsv, sleep } from "./lib.mjs";

const opt = args({ strategy: "mobile", out: "psi.csv" });
const KEY = process.env.PSI_KEY;
const URLS = [
  "https://qxldiagnostics.com/",
  "https://qxldiagnostics.com/packages",
  "https://qxldiagnostics.com/home-blood-collection-bangalore",
  "https://qxldiagnostics.com/vitamin-d-test",
  "https://orangehealth.in/lab-test-bangalore",
  "https://redcliffelabs.com/bangalore",
  "https://www.metropolisindia.com/",
  "https://www.asterlabs.in/",
  "https://www.lalpathlabs.com/",
];

const pick = (o, k) => o?.metrics?.[k]?.percentile ?? "";
const rows = [];
for (const url of URLS) {
  const q = new URLSearchParams({ url, strategy: opt.strategy });
  ["performance", "seo", "accessibility", "best-practices"].forEach((c) => q.append("category", c));
  if (KEY) q.set("key", KEY);
  const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`);
  const j = await res.json();
  if (!res.ok) { rows.push({ url, error: j?.error?.message ?? res.status }); continue; }
  const lh = j.lighthouseResult;
  const field = j.loadingExperience; // URL-level field data; falls back to origin below
  const origin = j.originLoadingExperience;
  const src = field?.metrics ? field : origin;
  rows.push({
    url,
    field_scope: field?.metrics ? "url" : origin?.metrics ? "origin" : "none",
    field_LCP_ms: pick(src, "LARGEST_CONTENTFUL_PAINT_MS"),
    field_INP_ms: pick(src, "INTERACTION_TO_NEXT_PAINT"),
    field_CLS_x100: pick(src, "CUMULATIVE_LAYOUT_SHIFT_SCORE"),
    field_TTFB_ms: pick(src, "EXPERIMENTAL_TIME_TO_FIRST_BYTE"),
    field_overall: src?.overall_category ?? "",
    lab_perf: Math.round((lh.categories.performance?.score ?? 0) * 100),
    lab_seo: Math.round((lh.categories.seo?.score ?? 0) * 100),
    lab_a11y: Math.round((lh.categories.accessibility?.score ?? 0) * 100),
    lab_LCP_ms: Math.round(lh.audits["largest-contentful-paint"]?.numericValue ?? 0),
    lab_TBT_ms: Math.round(lh.audits["total-blocking-time"]?.numericValue ?? 0),
    lab_CLS: (lh.audits["cumulative-layout-shift"]?.numericValue ?? 0).toFixed(3),
    page_kb: Math.round((lh.audits["total-byte-weight"]?.numericValue ?? 0) / 1024),
  });
  console.log(`${url}: perf ${rows.at(-1).lab_perf}, field ${rows.at(-1).field_overall || "n/a"}`);
  await sleep(1500);
}
writeFileSync(opt.out, toCsv(rows));
console.log(`Report: ${opt.out}`);
