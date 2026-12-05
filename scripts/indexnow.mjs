#!/usr/bin/env node
/**
 * Fix 4: tell Bing (and the other IndexNow engines) which URLs are new or changed.
 *
 *   INDEXNOW_KEY=<key> node scripts/indexnow.mjs https://qxldiagnostics.com/hba1c ...
 *   INDEXNOW_KEY=<key> node scripts/indexnow.mjs --since 2d    # sitemap URLs whose lastmod is within 2 days
 *   INDEXNOW_KEY=<key> node scripts/indexnow.mjs --all         # every URL in the sitemap index (use once)
 *
 * The key file public/<key>.txt (containing only the key) must be live first.
 */
const SITE = 'https://qxldiagnostics.com';
const HOST = new URL(SITE).host;
const KEY = process.env.INDEXNOW_KEY ?? '';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const MEANING = {
  200: 'OK',
  202: 'Accepted, key check pending',
  400: 'Bad request',
  403: 'Key not valid: is the key file live?',
  422: 'URLs do not belong to the host',
  429: 'Too many requests: slow down',
};

if (!/^[A-Za-z0-9-]{8,128}$/.test(KEY)) {
  console.error('Set INDEXNOW_KEY: 8 to 128 letters, digits or dashes.');
  process.exit(1);
}

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'qxl-indexnow/1.0' } });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

const locs = (xml) => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);

function urlEntries(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
    .map((m) => ({
      loc: m[1].match(/<loc>\s*([^<\s]+)\s*<\/loc>/)?.[1],
      lastmod: m[1].match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/)?.[1],
    }))
    .filter((e) => e.loc);
}

async function sitemapEntries() {
  const children = locs(await get(`${SITE}/sitemap.xml`));
  const all = [];
  for (const child of children) all.push(...urlEntries(await get(child)));
  return all;
}

function cutoff(since) {
  const m = /^(\d+)([dh])$/.exec(since ?? '');
  if (!m) throw new Error('--since takes a value like 2d or 12h');
  return Date.now() - Number(m[1]) * (m[2] === 'd' ? 86_400_000 : 3_600_000);
}

async function main() {
  const args = process.argv.slice(2);
  let urls;
  if (args[0] === '--all') {
    urls = (await sitemapEntries()).map((e) => e.loc);
  } else if (args[0] === '--since') {
    const from = cutoff(args[1]);
    urls = (await sitemapEntries()).filter((e) => e.lastmod && Date.parse(e.lastmod) >= from).map((e) => e.loc);
  } else {
    urls = args;
  }
  urls = [...new Set(urls)].filter((u) => {
    try {
      return new URL(u).host === HOST;
    } catch {
      return false;
    }
  });
  if (!urls.length) {
    console.log('Nothing to submit.');
    return;
  }
  for (let i = 0; i < urls.length; i += 10_000) {
    const batch = urls.slice(i, i + 10_000);
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: batch }),
    });
    console.log(`IndexNow: ${batch.length} URLs -> HTTP ${res.status} ${MEANING[res.status] ?? ''}`);
    if (res.status >= 400) process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
