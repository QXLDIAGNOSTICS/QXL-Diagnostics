// scripts/lib.mjs — shared helpers for the audit scripts. Node 18+ (built-in fetch). No dependencies.

export const UA = "QXL-SEO-Audit/1.0 (+https://qxldiagnostics.com)";

export function args(defaults = {}) {
  const out = { ...defaults };
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith("--")) continue;
    const key = a[i].slice(2);
    const next = a[i + 1];
    if (next === undefined || next.startsWith("--")) out[key] = true;
    else { out[key] = next; i++; }
  }
  return out;
}

export async function fetchText(url, { redirect = "follow", timeoutMs = 20000, headers = {} } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { redirect, signal: ctrl.signal, headers: { "user-agent": UA, ...headers } });
    const body = redirect === "manual" && res.status >= 300 && res.status < 400 ? "" : await res.text();
    return { status: res.status, url: res.url || url, location: res.headers.get("location"), headers: res.headers, body };
  } catch (e) {
    return { status: 0, url, location: null, headers: new Headers(), body: "", error: String(e?.message || e) };
  } finally {
    clearTimeout(t);
  }
}

const LOC_RE = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;

/** Returns [{ url, sitemap }] for every <loc> in the index's child sitemaps (or a plain urlset). */
export async function sitemapUrls(site) {
  const root = new URL("/sitemap.xml", site).toString();
  const top = await fetchText(root);
  if (top.status !== 200) throw new Error(`sitemap.xml returned ${top.status}`);
  const locs = [...top.body.matchAll(LOC_RE)].map((m) => decode(m[1]));
  if (!/<sitemapindex/i.test(top.body)) return locs.map((url) => ({ url, sitemap: root }));
  const out = [];
  for (const child of locs) {
    const res = await fetchText(child);
    if (res.status !== 200) { console.warn(`! child sitemap ${child} -> ${res.status}`); continue; }
    for (const m of res.body.matchAll(LOC_RE)) out.push({ url: decode(m[1]), sitemap: child });
  }
  return out;
}

export function decode(s) {
  return s
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;|&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

/** All attributes of every <tag ...> as objects. */
export function tags(html, tag) {
  const re = new RegExp(`<${tag}\\b([^>]*)>`, "gi");
  const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  const out = [];
  for (const m of html.matchAll(re)) {
    const o = {};
    for (const a of m[1].matchAll(attrRe)) o[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? "");
    out.push(o);
  }
  return out;
}

export function meta(html, key) {
  const t = tags(html, "meta").find((m) => (m.name || m.property || "").toLowerCase() === key.toLowerCase());
  return t?.content ?? null;
}

export function title(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? decode(m[1].trim()) : null;
}

export function canonical(html) {
  return tags(html, "link").find((l) => (l.rel || "").toLowerCase().split(/\s+/).includes("canonical"))?.href ?? null;
}

export function hreflangs(html) {
  return tags(html, "link").filter((l) => (l.rel || "").toLowerCase() === "alternate" && l.hreflang).map((l) => `${l.hreflang}=${l.href}`);
}

/** Parsed JSON-LD blocks; invalid ones come back as { __invalid: message }. */
export function jsonLd(html) {
  const re = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  return [...html.matchAll(re)].map((m) => {
    try { return JSON.parse(m[1].trim()); } catch (e) { return { __invalid: String(e.message) }; }
  });
}

/** Flatten @graph / arrays into a list of nodes. */
export function nodes(blocks) {
  const out = [];
  const walk = (x) => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (x && typeof x === "object") {
      if (x["@graph"]) walk(x["@graph"]);
      if (x["@type"] || x["@id"]) out.push(x);
    }
  };
  walk(blocks);
  return out;
}

export const typesOf = (n) => [].concat(n["@type"] ?? []);

export function visibleText(html) {
  return decode(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  ).replace(/\s+/g, " ").trim();
}

export async function pool(items, size, fn) {
  const results = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (i < items.length) { const k = i++; results[k] = await fn(items[k], k); }
  }));
  return results;
}

export function toCsv(rows, fixedCols) {
  if (!rows.length) return "";
  const cols = fixedCols ?? [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const cell = (v) => {
    const s = v === null || v === undefined ? "" : Array.isArray(v) ? v.join(" | ") : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n") + "\n";
}

export function parseCsv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); if (row.some((x) => x !== "")) rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
