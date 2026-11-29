#!/usr/bin/env node
// scripts/track-ai.mjs — D15 (part 2): independent AI recommendation measurement.
// Asks each prompt in tracking/ai-prompts.csv to the assistants that have a web-grounded API, with a
// Bengaluru user location where supported, and records: is QXL named, is qxldiagnostics.com cited,
// which competitors are named, and whether a retired fact (MC-6849) appears.
//
// API answers approximate, but are not identical to, what the consumer apps show. Copilot, Grok, Meta AI
// and DeepSeek have no comparable grounded API: log those by hand in tracking/manual-ai-log.csv.
//
//   OPENAI_API_KEY=... OPENAI_MODEL=<current model> \
//   ANTHROPIC_API_KEY=... [ANTHROPIC_MODEL=claude-sonnet-5-5] \
//   GEMINI_API_KEY=... GEMINI_MODEL=<current model> \
//   PERPLEXITY_API_KEY=... [PERPLEXITY_MODEL=sonar] \
//   node scripts/track-ai.mjs [--prompts tracking/ai-prompts.csv] [--only openai,claude,gemini,perplexity]
import { readFileSync, appendFileSync, existsSync, mkdirSync } from "node:fs";
import { args, parseCsv, toCsv, sleep } from "./lib.mjs";

const opt = args({ prompts: "docs/seo/tracking/ai-prompts.csv", only: "openai,claude,gemini,perplexity" });
const prompts = parseCsv(readFileSync(opt.prompts, "utf8"));
const ONLY = new Set(String(opt.only).split(","));
const COMPETITORS = ["Orange Health", "Redcliffe", "Metropolis", "Dr Lal", "Lal PathLabs", "Apollo", "Aster", "Neuberg", "Anand", "Healthians", "Thyrocare", "Agilus", "Tata 1mg", "PharmEasy", "Max Lab"];
const LOC = { city: "Bengaluru", region: "Karnataka", country: "IN" };

const providers = {
  async openai(prompt) {
    if (!process.env.OPENAI_API_KEY || !process.env.OPENAI_MODEL) return null;
    const r = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL,
        tools: [{ type: "web_search", user_location: { type: "approximate", ...LOC } }],
        input: prompt,
      }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j?.error?.message ?? r.status);
    const msgs = (j.output ?? []).filter((o) => o.type === "message").flatMap((o) => o.content ?? []);
    return {
      text: msgs.map((c) => c.text ?? "").join("\n"),
      urls: msgs.flatMap((c) => (c.annotations ?? []).map((a) => a.url).filter(Boolean)),
    };
  },

  async claude(prompt) {
    if (!process.env.ANTHROPIC_API_KEY) return null;
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5",
        max_tokens: 1500,
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 5,
          user_location: { type: "approximate", ...LOC, timezone: "Asia/Kolkata" } }],
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j?.error?.message ?? r.status);
    const blocks = j.content ?? [];
    return {
      text: blocks.filter((b) => b.type === "text").map((b) => b.text).join(""),
      urls: [
        ...blocks.flatMap((b) => (b.citations ?? []).map((c) => c.url)),
        ...blocks.filter((b) => b.type === "web_search_tool_result").flatMap((b) => (Array.isArray(b.content) ? b.content : []).map((x) => x.url)),
      ].filter(Boolean),
    };
  },

  async gemini(prompt) {
    if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL) return null;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL}:generateContent?key=${process.env.GEMINI_API_KEY}`;
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: `${prompt} (I am in Bengaluru, India.)` }] }], tools: [{ google_search: {} }] }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j?.error?.message ?? r.status);
    const cand = j.candidates?.[0];
    const chunks = cand?.groundingMetadata?.groundingChunks ?? [];
    return {
      text: (cand?.content?.parts ?? []).map((p) => p.text ?? "").join(""),
      // Gemini returns redirect URIs; the chunk title is usually the source domain.
      urls: chunks.map((c) => `${c.web?.title ?? ""} ${c.web?.uri ?? ""}`.trim()),
    };
  },

  async perplexity(prompt) {
    if (!process.env.PERPLEXITY_API_KEY) return null;
    const r = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}` },
      body: JSON.stringify({ model: process.env.PERPLEXITY_MODEL ?? "sonar", messages: [{ role: "user", content: `${prompt} (I am in Bengaluru, India.)` }] }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j?.error?.message ?? r.status);
    return {
      text: j.choices?.[0]?.message?.content ?? "",
      urls: [...(j.citations ?? []), ...(j.search_results ?? []).map((s) => s.url)].filter(Boolean),
    };
  },
};

// "title uri" pairs (Gemini) -> the title when it is a domain; otherwise the URL's hostname.
function domainOf(u) {
  const parts = u.split(" ");
  if (parts.length > 1 && !parts[0].startsWith("http") && parts[0].includes(".")) return parts[0];
  try { return new URL(parts.at(-1)).hostname.replace(/^www\./, ""); } catch { return parts[0]; }
}

const date = new Date().toISOString().slice(0, 10);
const rows = [];
if (!existsSync("docs/seo/tracking")) mkdirSync("docs/seo/tracking", { recursive: true });

for (const p of prompts) {
  for (const [name, fn] of Object.entries(providers)) {
    if (!ONLY.has(name)) continue;
    let res = null, error = "";
    try { res = await fn(p.prompt); } catch (e) { error = String(e.message ?? e); }
    if (!res && !error) continue; // provider not configured
    const text = res?.text ?? "";
    const urls = res?.urls ?? [];
    const firstQxl = text.search(/\bQXL\b/i);
    rows.push({
      date, engine: name, prompt_id: p.id, prompt: p.prompt,
      qxl_named: firstQxl >= 0 ? "yes" : "no",
      qxl_first_mention_char: firstQxl >= 0 ? firstQxl : "",
      qxl_cited: urls.some((u) => /qxldiagnostics/i.test(u)) ? "yes" : "no",
      competitors_named: COMPETITORS.filter((c) => text.toLowerCase().includes(c.toLowerCase())).join(" | "),
      retired_fact: /MC-6849/.test(text) ? "MC-6849" : "",
      cited_domains: [...new Set(urls.map(domainOf))].slice(0, 8).join(" "),
      error,
    });
    appendFileSync("docs/seo/tracking/ai-answers.jsonl", JSON.stringify({ date, engine: name, prompt: p.prompt, text, urls, error }) + "\n");
    console.log(`${name.padEnd(10)} ${p.id}: named=${rows.at(-1).qxl_named} cited=${rows.at(-1).qxl_cited}${error ? " ERR " + error : ""}`);
    await sleep(800);
  }
}

const file = "docs/seo/tracking/ai-history.csv";
const COLS = ["date", "engine", "prompt_id", "prompt", "qxl_named", "qxl_first_mention_char", "qxl_cited", "competitors_named", "retired_fact", "cited_domains", "error"];
const csv = toCsv(rows, COLS);
appendFileSync(file, existsSync(file) ? csv.split("\n").slice(1).join("\n") : csv);
const named = rows.filter((r) => r.qxl_named === "yes").length;
console.log(`Share of answers naming QXL: ${named}/${rows.length}. Appended to ${file}; raw answers in docs/seo/tracking/ai-answers.jsonl`);
