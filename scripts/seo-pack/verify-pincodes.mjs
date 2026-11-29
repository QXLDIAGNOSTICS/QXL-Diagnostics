#!/usr/bin/env node
// scripts/verify-pincodes.mjs — D12: verify every PIN code shown on the site against real serviceability.
//
//   node scripts/verify-pincodes.mjs --csv data/pincodes.csv --site https://qxldiagnostics.com [--all] [--postal] [--emit data/pincodes.json]
//
//  --csv     operations' list (pin, area, served, hub, first_slot, report_hours, verified_on, verified_by)
//  --site    crawl pages and collect every 56xxxx PIN shown in visible text
//            (default pages: /, /home-blood-collection-bangalore, /centers; --all = every sitemap URL)
//  --postal  confirm each PIN exists and is in a Bengaluru district (India Post lookup, api.postalpincode.in)
//  --emit    write the JSON the /api/serviceability route and PinChecker read (only verified rows)
import { readFileSync, writeFileSync } from "node:fs";
import { args, fetchText, sitemapUrls, visibleText, parseCsv, pool, toCsv, sleep } from "./lib.mjs";

const opt = args({ csv: "docs/seo/tracking/pincodes.csv", site: "https://qxldiagnostics.com" });
const ops = parseCsv(readFileSync(opt.csv, "utf8"));
const byPin = new Map(ops.map((r) => [r.pin, r]));
const problems = [];

for (const r of ops) {
  if (!/^\d{6}$/.test(r.pin)) problems.push({ pin: r.pin, page: "", issue: "invalid PIN format in CSV" });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.verified_on)) problems.push({ pin: r.pin, page: "", issue: "not yet verified by operations (verified_on is a placeholder)" });
  if (!["yes", "no"].includes(r.served?.toLowerCase())) problems.push({ pin: r.pin, page: "", issue: `served must be yes/no, got "${r.served}"` });
}

// Pages to scan
const pages = opt.all
  ? [...new Set((await sitemapUrls(opt.site)).map((e) => e.url))]
  : ["/", "/home-blood-collection-bangalore", "/centers"].map((p) => new URL(p, opt.site).toString());

const shown = new Map(); // pin -> Set(pages)
await pool(pages, 4, async (url) => {
  const r = await fetchText(url);
  if (r.status !== 200) return;
  for (const m of visibleText(r.body).matchAll(/\b(56[0-2])\s?(\d{3})\b/g)) {
    const pin = m[1] + m[2];
    if (!shown.has(pin)) shown.set(pin, new Set());
    shown.get(pin).add(new URL(url).pathname);
  }
});
console.log(`Distinct PINs shown on ${pages.length} page(s): ${shown.size}`);

for (const [pin, where] of shown) {
  const row = byPin.get(pin);
  const page = [...where].join(" ");
  if (!row) problems.push({ pin, page, issue: "shown on site but missing from operations list" });
  else if (row.served.toLowerCase() !== "yes") problems.push({ pin, page, issue: "shown on site but NOT serviceable" });
}
// Lab and centre addresses legitimately show their own PIN; those are fine if present in CSV.
for (const r of ops) if (r.served?.toLowerCase() === "yes" && !shown.has(r.pin)) problems.push({ pin: r.pin, page: "", issue: "serviceable but not shown anywhere (add to home-collection page)" });

if (opt.postal) {
  for (const pin of new Set([...shown.keys(), ...byPin.keys()])) {
    if (!/^\d{6}$/.test(pin)) continue;
    const r = await fetchText(`https://api.postalpincode.in/pincode/${pin}`, { timeoutMs: 15000 });
    try {
      const j = JSON.parse(r.body)[0];
      if (j.Status !== "Success") problems.push({ pin, page: "", issue: "India Post: PIN not found" });
      else {
        const districts = [...new Set(j.PostOffice.map((p) => p.District))];
        if (!districts.some((d) => /bangalore|bengaluru/i.test(d))) problems.push({ pin, page: "", issue: `India Post district: ${districts.join(", ")} (outside Bengaluru?)` });
      }
    } catch { problems.push({ pin, page: "", issue: "India Post lookup failed (retry later)" }); }
    await sleep(300);
  }
}

writeFileSync("pincode-check.csv", toCsv(problems.length ? problems : [{ pin: "", page: "", issue: "no problems" }]));
console.log(`Problems: ${problems.length}. Report: pincode-check.csv`);
for (const p of problems.slice(0, 30)) console.log(`  ${p.pin}  ${p.issue}${p.page ? "  [" + p.page + "]" : ""}`);

if (opt.emit) {
  const verified = ops.filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.verified_on) && /^\d{6}$/.test(r.pin));
  const json = verified.map((r) => ({
    pin: r.pin, area: r.area, served: r.served.toLowerCase() === "yes", hub: r.hub,
    firstSlot: r.first_slot, reportHours: Number(r.report_hours), verifiedOn: r.verified_on,
  }));
  writeFileSync(opt.emit, JSON.stringify(json, null, 2) + "\n");
  console.log(`Wrote ${opt.emit} (${json.length} verified PINs; unverified rows skipped)`);
}
