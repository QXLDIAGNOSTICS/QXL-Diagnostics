#!/usr/bin/env node
/**
 * Tells Bing (and through it Copilot, ChatGPT search, DuckDuckGo and Yahoo) plus Yandex, Naver,
 * Seznam and Yep that pages changed, using IndexNow. Google does not use IndexNow.
 *
 *   node scripts/indexnow-submit.mjs                          # every URL in the live sitemaps
 *   node scripts/indexnow-submit.mjs /hba1c /sexual-health    # just these pages
 *   node scripts/indexnow-submit.mjs --dry-run                # show what would be sent, send nothing
 *   node scripts/indexnow-submit.mjs --base https://<preview>.vercel.app --dry-run   # read sitemaps from a preview
 *
 * Needs the key file public/<key>.txt to be live at https://qxldiagnostics.com/<key>.txt first.
 * Run it after each deploy that changes content.
 */
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const HOST = 'qxldiagnostics.com';
const ORIGIN = `https://${HOST}`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const argv = process.argv.slice(2);
const dryRun = argv.includes('--dry-run');
const baseIdx = argv.indexOf('--base');
const BASE = (baseIdx >= 0 ? argv[baseIdx + 1] : ORIGIN).replace(/\/$/, '');
const paths = argv.filter((a, i) => !a.startsWith('--') && !(baseIdx >= 0 && i === baseIdx + 1));

// public/ also holds two older keys, so the key is named here instead of taking the first match.
const keyFile = 'e4a088570dcea733a099cb9b58c33728.txt';
if (!(await readdir(path.join(root, 'public'))).includes(keyFile)) {
  console.error(`public/${keyFile} is missing.`);
  process.exit(1);
}
const key = keyFile.replace('.txt', '');

const locs = (xml) => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
async function sitemapUrls() {
  const index = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const urls = new Set();
  for (const child of locs(index)) {
    const childUrl = BASE + new URL(child).pathname;
    for (const u of locs(await (await fetch(childUrl)).text())) urls.add(u);
  }
  return [...urls];
}

const requested = paths.length ? paths.map((p) => (p.startsWith('http') ? p : ORIGIN + (p.startsWith('/') ? p : `/${p}`))) : await sitemapUrls();
const urls = requested.filter((u) => new URL(u).host === HOST);
if (urls.length < requested.length) console.warn(`Skipped ${requested.length - urls.length} URLs not on ${HOST}.`);
if (!urls.length) {
  console.error('No URLs to submit.');
  process.exit(1);
}

for (let i = 0; i < urls.length; i += 10000) {
  const urlList = urls.slice(i, i + 10000);
  const body = { host: HOST, key, keyLocation: `${ORIGIN}/${keyFile}`, urlList };
  if (dryRun) {
    console.log(`Dry run: would send ${urlList.length} URLs to ${ENDPOINT}, e.g.\n  ${urlList.slice(0, 5).join('\n  ')}`);
    continue;
  }
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  });
  const ok = res.status === 200 || res.status === 202;
  console.log(`Submitted ${urlList.length} URLs: HTTP ${res.status}${ok ? ' (accepted)' : ` ${await res.text()}`}`);
  if (!ok) process.exitCode = 1;
}
