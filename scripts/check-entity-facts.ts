/**
 * Entity / accreditation fact check (audit 30 Nov 2026, QXL-001 / QXL-002 / QXL-039).
 *
 *  1. The registry (src/lib/accreditationMaster.ts) holds the certificate values.
 *  2. Date-only formatting never shifts a day, in any server time zone.
 *  3. public/llms.txt and public/llms-full.txt state each certificate with the registry dates.
 *  4. The superseded Kengeri number MC-6849 only appears in explicitly historical wording.
 *  5. MC-10025 is never attributed to Kengeri, and NABLM1126KA10694 never to North Hub.
 *
 * Usage: npx tsx scripts/check-entity-facts.ts      (exit 1 on any failure)
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { MAIN_LAB_ACCREDITATION as K, NORTH_HUB_ACCREDITATION as N } from "../src/lib/accreditationMaster";
import { formatDateOnly } from "../src/lib/dateUtils";

const failures: string[] = [];
const pass: string[] = [];
const check = (ok: boolean, msg: string) => (ok ? pass : failures).push(msg);

// 1. Registry values exactly as on the published certificates (inspected 30 Nov 2026).
check(K.certificate_number === "NABLM1126KA10694" && K.issue_date === "2026-11-23" && K.valid_until === "2030-11-22", "Kengeri registry = NABLM1126KA10694, 2026-11-23 → 2030-11-22");
check(N.certificate_number === "MC-10025" && N.issue_date === "2026-04-02" && N.valid_until === "2030-04-01", "North Hub registry = MC-10025, 2026-04-02 → 2030-04-01");

// 2. Date-only formatting is time-zone proof (the facts page previously rendered 22 Nov on UTC servers).
const tzBefore = process.env.TZ;
for (const tz of ["UTC", "Asia/Kolkata", "America/Los_Angeles", "Pacific/Kiritimati"]) {
  process.env.TZ = tz;
  check(formatDateOnly("2026-11-23") === "23 November 2026" && formatDateOnly("2030-04-01") === "1 April 2030", `formatDateOnly stable in TZ=${tz}`);
}
process.env.TZ = tzBefore;

// 3. llms files carry each certificate with registry dates (dd/mm/yyyy or "23 Nov 2026" forms).
const dmy = (iso: string) => iso.split("-").reverse().join("/");
const short = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`;
};
for (const f of ["public/llms.txt", "public/llms-full.txt"]) {
  const t = readFileSync(f, "utf8");
  for (const c of [K, N]) {
    const has = t.includes(c.certificate_number);
    const dates = [c.issue_date, c.valid_until].every((d) => t.includes(dmy(d)) || t.includes(short(d)) || t.includes(formatDateOnly(d)) || t.includes(d));
    check(has && dates, `${f}: ${c.certificate_number} with registry issue/expiry dates`);
  }
}

// 4/5. Scan source and public text files.
const ROOTS = ["src", "public"];
const SKIP = /node_modules|\.next|health-tools\/assets|\.(png|jpe?g|webp|gif|svg|ico|pdf|woff2?)$/i;
function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (SKIP.test(p)) continue;
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (st.size < 3_000_000) out.push(p);
  }
  return out;
}
const HISTORICAL = /(in lieu of|previously|formerly|earlier certificate|replacesCertificate|replaces|superseded|historic)/i;
let legacyHits = 0;
let wrongAttribution = 0;
for (const file of ROOTS.flatMap((r) => walk(r))) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    if (/\bMC-?\s?6849\b/.test(line)) {
      legacyHits++;
      if (!HISTORICAL.test(line)) failures.push(`MC-6849 without historical context: ${file}:${i + 1}`);
    }
    // MC-10025 next to Kengeri/Mysore Road (and not also North/Yelahanka) is a mis-attribution.
    if (/MC-10025/.test(line) && /kengeri|mysore road|mysuru road/i.test(line) && !/north|yelahanka/i.test(line)) {
      wrongAttribution++;
      failures.push(`MC-10025 attributed to Kengeri: ${file}:${i + 1}`);
    }
    if (/NABLM1126KA10694/.test(line) && /yelahanka|north hub/i.test(line) && !/kengeri|mysore|mysuru|MC-10025/i.test(line)) {
      wrongAttribution++;
      failures.push(`NABLM1126KA10694 attributed to North Hub: ${file}:${i + 1}`);
    }
  });
}
check(true, `MC-6849 mentions scanned: ${legacyHits} (all must be historical)`);
check(wrongAttribution === 0, "No certificate attributed to the wrong facility");

for (const p of pass) console.log(`PASS  ${p}`);
for (const f of failures) console.log(`FAIL  ${f}`);
console.log(`\n${pass.length} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
