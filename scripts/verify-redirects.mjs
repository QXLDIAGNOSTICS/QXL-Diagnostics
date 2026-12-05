// scripts/verify-redirects.mjs — run BEFORE enabling redirects.js
// Confirms every redirect destination returns 200 on the live (or staging) site.
// Usage: node scripts/verify-redirects.mjs [base-url]

import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { TEST_REDIRECTS } = require('../redirects.js');

const BASE = process.argv[2] ?? 'https://qxldiagnostics.com';
let bad = 0;

for (const { source, destination } of TEST_REDIRECTS) {
  const res = await fetch(BASE + destination, { redirect: 'manual' });
  const ok = res.status === 200;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${destination}  ${res.status}   (from ${source})`);
}

if (bad) {
  console.log(`\n${bad} destination(s) not 200. For each: rename the working page's slug to the`);
  console.log('destination in the CMS, or flip that pair in redirects.js. Do not deploy until 0.');
  process.exit(1);
}
console.log('\nAll destinations OK — safe to deploy redirects.');
