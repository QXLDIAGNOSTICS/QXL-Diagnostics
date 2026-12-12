/**
 * Writes src/data/blog-dates.json: the day each blog post first appeared in this repository.
 * Publish dates must be real. Earlier bulk updates gave every post the same date, so the
 * original is recovered from git history. Existing entries are kept; only new slugs are added.
 *
 *   node scripts/blog-dates-from-git.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const OUT = 'src/data/blog-dates.json';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 30 });
const dates = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const isBlogFile = (f) => /^src\/.*blogs?[^/]*\.(ts|json)$/i.test(f);

const log = git('log', '--reverse', '--format=@%H %ad', '--date=format:%Y-%m-%d', '--name-only', '--', 'src').split('\n');
let commit = '';
let day = '';
for (const line of log) {
  if (line.startsWith('@')) [commit, day] = line.slice(1).split(' ');
  else if (isBlogFile(line)) {
    let text = '';
    try {
      text = git('show', `${commit}:${line}`);
    } catch {
      continue; // deleted in this commit
    }
    for (const m of text.matchAll(/["']?slug["']?\s*:\s*["'`]([a-z0-9-]+)["'`]/g)) dates[m[1]] ??= day;
  }
}
writeFileSync(OUT, `${JSON.stringify(Object.fromEntries(Object.entries(dates).sort()), null, 1)}\n`);
console.log(`${Object.keys(dates).length} slugs dated`);
