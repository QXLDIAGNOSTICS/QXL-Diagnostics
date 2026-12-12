#!/usr/bin/env node
/**
 * After doctors sign pages off: update the register CSV, then rebuild the JSON the site reads.
 *
 *   node scripts/register-csv-to-json.mjs --csv ../medical-review/review-register.csv
 *
 * In the CSV set status to "approved" and reviewedOn to the real review date (YYYY-MM-DD).
 * Rows that are approved without a valid date are rejected, so no page can claim a review
 * without one.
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
const opt = (name, dflt) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : dflt);
const csvPath = path.resolve(process.cwd(), opt('--csv', path.join(root, '..', 'medical-review', 'review-register.csv')));
const outPath = path.resolve(process.cwd(), opt('--out', path.join(inRoot('data'), 'review-register.json')));

const doctors = JSON.parse(await readFile(path.join(inRoot('data'), 'doctors.json'), 'utf8')).doctors;

/** RFC 4180 CSV parser (quoted fields, commas and quotes inside quotes). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== '' || row.length) {
    row.push(field);
    if (row.some((f) => f !== '')) rows.push(row);
  }
  return rows;
}

const [header, ...data] = parseCsv(await readFile(csvPath, 'utf8'));
const col = (name) => {
  const i = header.indexOf(name);
  if (i < 0) throw new Error(`Column "${name}" missing in ${csvPath}`);
  return i;
};
const C = { path: col('path'), department: col('department'), reviewer: col('reviewer'), approver: col('approver'), status: col('status'), reviewedOn: col('reviewedOn') };

const today = new Date().toISOString().slice(0, 10);
const errors = [];
const out = {};
for (const [n, r] of data.entries()) {
  const line = n + 2;
  const p = r[C.path].trim().toLowerCase();
  const rec = {
    department: r[C.department].trim(),
    reviewer: r[C.reviewer].trim(),
    approver: r[C.approver].trim() || 'muruda',
    status: r[C.status].trim().toLowerCase() || 'pending',
    reviewedOn: r[C.reviewedOn].trim(),
  };
  if (!p.startsWith('/')) errors.push(`line ${line}: path must start with /`);
  if (!doctors[rec.reviewer]) errors.push(`line ${line}: unknown reviewer "${rec.reviewer}"`);
  if (!doctors[rec.approver]) errors.push(`line ${line}: unknown approver "${rec.approver}"`);
  if (!['approved', 'pending'].includes(rec.status)) errors.push(`line ${line}: status must be approved or pending`);
  if (rec.status === 'approved') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rec.reviewedOn)) errors.push(`line ${line}: approved rows need reviewedOn as YYYY-MM-DD`);
    else if (rec.reviewedOn > today) errors.push(`line ${line}: reviewedOn ${rec.reviewedOn} is in the future`);
  } else rec.reviewedOn = '';
  if (out[p]) errors.push(`line ${line}: duplicate path ${p}`);
  out[p] = rec;
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(outPath, JSON.stringify(sorted, null, 1) + '\n');
const approved = Object.values(out).filter((r) => r.status === 'approved').length;
console.log(`Wrote ${Object.keys(out).length} pages (${approved} approved) to ${outPath}`);
