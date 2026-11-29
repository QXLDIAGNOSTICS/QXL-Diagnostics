#!/usr/bin/env node
// scripts/track-serp.mjs — D15 (part 1): independent ranking measurement from a Bengaluru location
// on Google, Bing, Yahoo and DuckDuckGo, using SerpApi (paid; any SERP API works — swap fetchSerp()).
//
//   SERPAPI_KEY=... node scripts/track-serp.mjs --keywords tracking/keywords.txt [--engines google,bing,yahoo,duckduckgo]
// Appends to tracking/serp-history.csv. Run weekly (cron or GitHub Actions). Google is also queried
// on mobile because most Bengaluru lab searches are on phones.
import { readFileSync, appendFileSync, existsSync, mkdirSync } from "node:fs";
import { args, toCsv, sleep } from "./lib.mjs";

const opt = args({ keywords: "docs/seo/tracking/keywords.txt", engines: "google,bing,yahoo,duckduckgo" });
const KEY = process.env.SERPAPI_KEY;
if (!KEY) { console.error("Set SERPAPI_KEY"); process.exit(1); }
const OURS = /qxldiagnostics\.(com|in)/i;
const LOCATION = "Bengaluru, Karnataka, India";

const keywords = readFileSync(opt.keywords, "utf8").split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith("#"));
const engines = String(opt.engines).split(",");

function params(engine, q, device) {
  switch (engine) {
    case "google": return { engine, q, location: LOCATION, google_domain: "google.co.in", gl: "in", hl: "en", device, num: "20" };
    case "bing": return { engine, q, location: LOCATION, cc: "IN" };
    case "yahoo": return { engine, p: q };
    case "duckduckgo": return { engine, q, kl: "in-en" };
    default: throw new Error(`unknown engine ${engine}`);
  }
}

async function fetchSerp(p) {
  const res = await fetch(`https://serpapi.com/search.json?${new URLSearchParams({ ...p, api_key: KEY })}`);
  return res.json();
}

const date = new Date().toISOString().slice(0, 10);
const rows = [];
for (const kw of keywords) {
  for (const engine of engines) {
    for (const device of engine === "google" ? ["mobile", "desktop"] : ["desktop"]) {
      const j = await fetchSerp(params(engine, kw, device));
      if (j.error) { rows.push({ date, engine, device, keyword: kw, error: j.error }); continue; }
      const organic = j.organic_results ?? [];
      const ours = organic.find((r) => OURS.test(r.link ?? ""));
      const local = Array.isArray(j.local_results) ? j.local_results : j.local_results?.places ?? [];
      const localPos = local.findIndex((p) => /\bQXL\b/i.test(p.title ?? ""));
      rows.push({
        date, engine, device, keyword: kw,
        qxl_position: ours?.position ?? "",
        qxl_url: ours?.link ?? "",
        qxl_local_pack: localPos >= 0 ? localPos + 1 : "",
        ai_overview_present: j.ai_overview ? "yes" : "",
        ai_overview_cites_qxl: j.ai_overview && OURS.test(JSON.stringify(j.ai_overview)) ? "yes" : "",
        top3: organic.slice(0, 3).map((r) => { try { return new URL(r.link).hostname.replace(/^www\./, ""); } catch { return ""; } }).join(" "),
      });
      console.log(`${engine}/${device}  "${kw}"  -> QXL ${rows.at(-1).qxl_position || "-"} | local ${rows.at(-1).qxl_local_pack || "-"}`);
      await sleep(1200);
    }
  }
}

if (!existsSync("docs/seo/tracking")) mkdirSync("docs/seo/tracking", { recursive: true });
const file = "docs/seo/tracking/serp-history.csv";
const COLS = ["date", "engine", "device", "keyword", "qxl_position", "qxl_url", "qxl_local_pack", "ai_overview_present", "ai_overview_cites_qxl", "top3", "error"];
const csv = toCsv(rows, COLS);
appendFileSync(file, existsSync(file) ? csv.split("\n").slice(1).join("\n") : csv);
console.log(`Appended ${rows.length} rows to ${file}`);
