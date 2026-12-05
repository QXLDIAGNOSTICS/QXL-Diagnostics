// scripts/find-duplicate-slugs.mjs — lists test URLs that look like the same test
// under different slugs, so the remaining pairs can be added to redirects.js.
// Usage: node scripts/find-duplicate-slugs.mjs [base-url]

const BASE = process.argv[2] ?? 'https://qxldiagnostics.com';
const xml = await (await fetch(`${BASE}/sitemap-tests.xml`)).text();
const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);

// normalise: drop /tests/ prefix, -bangalore, -test, -profile-test, punctuation
const key = (p) =>
  p.replace(/^\/tests\//, '/')
   .replace(/-bangalore$/, '')
   .replace(/-(test|panel)$/, '')
   .replace(/^\//, '')
   .replace(/[^a-z0-9]/g, '');

const groups = new Map();
for (const p of paths) {
  const k = key(p);
  groups.set(k, [...(groups.get(k) ?? []), p]);
}

let n = 0;
for (const [k, ps] of groups) {
  if (ps.length > 1) {
    n++;
    const keep = ps.find((p) => /^\/[a-z0-9-]+-test$/.test(p)) ?? ps[0];
    console.log(`\n# ${k}  (keep ${keep})`);
    for (const p of ps.filter((x) => x !== keep)) console.log(`  ['${p}', '${keep}'],`);
  }
}
console.log(`\n${paths.length} test URLs, ${n} duplicate groups found by slug.`);
console.log('Also check by hand: synonyms the script cannot see (vitamin-d / 25-oh-2d / calcitriol, 17-ohp variants).');
