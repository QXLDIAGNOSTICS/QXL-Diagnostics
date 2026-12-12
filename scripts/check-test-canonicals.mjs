#!/usr/bin/env node
/**
 * Run BEFORE deploying the redirects (while the duplicate URLs still serve pages).
 *
 *   node scripts/check-test-canonicals.mjs [--base https://qxldiagnostics.com]
 *
 * For every test in data/test-url-map.json it fetches the chosen canonical URL and each alias and
 * reports status, canonical tag, title and approximate word count. It flags:
 *   FAIL     the chosen canonical page does not return 200, so the redirects would point at a missing page;
 *   SUGGEST  an alias is a fuller page (30% more words, self-canonical) and may be the better canonical.
 * If you swap a canonical, edit data/test-url-map.json and run scripts/generate-redirects.mjs.
 * Writes canonical-check.csv.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

// Finds data/ and config/ next to scripts/, or under src/ when the repo keeps code in src/.
const inRoot = (dir) => (existsSync(path.join(root, dir)) ? path.join(root, dir) : path.join(root, 'src', dir));
const argv = process.argv.slice(2);
const baseIdx = argv.indexOf('--base');
const BASE = (baseIdx >= 0 ? argv[baseIdx + 1] : 'https://qxldiagnostics.com').replace(/\/$/, '');
const UA = 'Mozilla/5.0 (compatible; QXL-SEO-check/1.0)';

const tests = JSON.parse(await readFile(path.join(inRoot('data'), 'test-url-map.json'), 'utf8'));

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) out[m[1].toLowerCase()] = m[3] ?? m[4] ?? '';
  return out;
}
const canonicalOf = (html) =>
  [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => attrs(m[0])).find((a) => (a.rel || '').toLowerCase() === 'canonical')?.href || '';
const titleOf = (html) => (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').trim().replace(/\s+/g, ' ');
function words(html) {
  const main = html.match(/<main[\s\S]*?<\/main>/i)?.[0] || html;
  const text = main
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}
const pathOf = (u) => {
  try {
    const p = new URL(u).pathname.replace(/\/+$/, '');
    return p || '/';
  } catch {
    return '';
  }
};

async function inspect(p) {
  try {
    const res = await fetch(BASE + p, { redirect: 'manual', headers: { 'user-agent': UA } });
    if (res.status >= 300 && res.status < 400) return { path: p, status: res.status, location: res.headers.get('location') || '' };
    const html = await res.text();
    return { path: p, status: res.status, canonical: pathOf(canonicalOf(html)), title: titleOf(html), words: words(html) };
  } catch (e) {
    return { path: p, status: 0, error: String(e) };
  }
}

const rows = [];
let fails = 0;
let suggestions = 0;
for (const t of tests) {
  const all = await Promise.all([t.canonical, ...t.aliases].map(inspect));
  const [c, ...aliases] = all;
  if (c.status !== 200) {
    fails++;
    console.log(`FAIL     ${t.key}: canonical ${t.canonical} returns ${c.status}${c.location ? ` -> ${c.location}` : ''}`);
  }
  for (const a of aliases) {
    if (a.status === 200 && a.canonical === a.path && c.status === 200 && a.words > (c.words || 0) * 1.3) {
      suggestions++;
      console.log(`SUGGEST  ${t.key}: ${a.path} (${a.words} words) is fuller than ${t.canonical} (${c.words} words)`);
    }
  }
  for (const r of all) rows.push({ key: t.key, role: r === c ? 'canonical' : 'alias', ...r });
}

const cols = ['key', 'role', 'path', 'status', 'location', 'canonical', 'title', 'words', 'error'];
const csv = [cols.join(','), ...rows.map((r) => cols.map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(','))];
await writeFile(path.join(process.cwd(), 'canonical-check.csv'), csv.join('\n') + '\n');
console.log(`\n${tests.length} tests checked: ${fails} missing canonical pages, ${suggestions} suggestions. Details: canonical-check.csv`);
process.exit(fails ? 1 : 0);
