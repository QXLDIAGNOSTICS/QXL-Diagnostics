#!/usr/bin/env node
/**
 * Rebuilds config/redirects.json from data/test-url-map.json and config/page-redirects.json.
 * Run it after changing a test's canonical URL or aliases.
 *
 *   node scripts/generate-redirects.mjs
 *
 * Refuses to write if a source repeats, a redirect points at another redirect (a chain),
 * or a canonical page is also listed as an alias.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

// Finds data/ and config/ next to scripts/, or under src/ when the repo keeps code in src/.
const inRoot = (dir) => (existsSync(path.join(root, dir)) ? path.join(root, dir) : path.join(root, 'src', dir));
const read = async (p) => {
  const [dir, ...rest] = p.split('/');
  return JSON.parse(await readFile(path.join(inRoot(dir), ...rest), 'utf8'));
};

const tests = await read('data/test-url-map.json');
const pages = await read('config/page-redirects.json');

const rules = [];
for (const t of tests) for (const a of t.aliases) rules.push({ source: a, destination: t.canonical, permanent: true, reason: `Duplicate URL for ${t.name}` });
for (const p of pages) rules.push({ source: p.source, destination: p.destination, permanent: true, reason: p.reason });

const errors = [];
const canonicals = new Set(tests.map((t) => t.canonical));
const seen = new Set();
for (const r of rules) {
  if (!r.source.startsWith('/') || !r.destination.startsWith('/')) errors.push(`paths must start with /: ${r.source}`);
  if (seen.has(r.source)) errors.push(`source repeated: ${r.source}`);
  seen.add(r.source);
  if (r.source === r.destination) errors.push(`redirects to itself: ${r.source}`);
  if (canonicals.has(r.source)) errors.push(`a canonical page is also an alias: ${r.source}`);
}
for (const r of rules) if (seen.has(r.destination)) errors.push(`chain: ${r.source} -> ${r.destination} -> ...`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
const outFile = path.join(inRoot('config'), 'redirects.json');
await writeFile(outFile, JSON.stringify(rules, null, 2) + '\n');
console.log(`Wrote ${rules.length} redirects to ${path.relative(process.cwd(), outFile)}`);
