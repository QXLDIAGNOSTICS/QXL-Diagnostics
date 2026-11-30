/**
 * Catalogue parity check (audit 30 Nov 2026, QXL-013 / QXL-014).
 *
 * Compares price, parameter count and report TAT for the core packages across:
 *   - the live CMS API (what /packages and the homepage grid render)
 *   - src/lib/packagesCatalogue.ts (bundled fallback + package detail pages)
 *   - src/lib/packageMaster.ts     (central package master used by validators/schema)
 *
 * Exits 1 while any SKU disagrees. It does NOT decide which value is right: operations
 * must approve one value per SKU, then update the CMS and both code catalogues to match.
 *
 * Usage: npx tsx scripts/check-catalogue-parity.ts [--api https://.../api/v1] [--json]
 */
import { CANONICAL_PACKAGES } from "../src/lib/packagesCatalogue";
import { PACKAGE_MASTER } from "../src/lib/packageMaster";

const args = process.argv.slice(2);
const apiIdx = args.indexOf("--api");
const API =
  (apiIdx >= 0 ? args[apiIdx + 1] : undefined) ||
  process.env.QXL_API_V1 ||
  "https://qxl-diagnostics-production.up.railway.app/api/v1";

// One row per SKU: the slug each source uses for the same package.
const SKUS: { sku: string; cms: string; catalogue: string; master?: string }[] = [
  { sku: "Quick Fit", cms: "quick-fit-package", catalogue: "q-quick-fit", master: "q-quick-fit" },
  { sku: "Q-Screen Diabetes", cms: "q-screen-diabetes-package", catalogue: "q-screen-diabetes", master: "q-screen-diabetes" },
  { sku: "Q-Master Health Pro", cms: "q-master-health-pro-package", catalogue: "q-master-health-pro", master: "q-master-pro" },
  { sku: "Arthritis & Autoimmune", cms: "q-advanced-arthritis-and-autoimmune-panel", catalogue: "q-advanced-arthritis", master: "q-arthritis-autoimmune" },
  { sku: "Oncology biomarker", cms: "q-oncoscreen-package", catalogue: "q-oncology-biomarker", master: "q-onco-screen" },
  { sku: "Ultra Full Body", cms: "ultra-full-body-checkup", catalogue: "ultra-full-body-checkup" },
  { sku: "Cardiovascular risk", cms: "q-hypertension-and-cardiovascular-risk-assessment-package", catalogue: "q-cardiovascular-risk", master: "q-cardio-risk" },
];

type Facts = { price?: number; count?: number; tatHours?: string };

/** Normalise "Reports within 6 hours" / "12 Hours (Same Day)" / "24–48 Hours" to "6" / "12" / "24-48". */
function tatHours(t?: string | null): string | undefined {
  if (!t) return undefined;
  const m = t.replace(/–/g, "-").match(/(\d+(?:\s*-\s*\d+)?)\s*h/i);
  return m ? m[1].replace(/\s/g, "") : t.trim();
}

async function main() {
  let cms: any[] = [];
  try {
    const res = await fetch(`${API}/packages`, { headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    cms = await res.json();
  } catch (e) {
    console.error(`Could not read CMS packages from ${API}/packages: ${(e as Error).message}`);
    process.exit(2);
  }

  const rows: { sku: string; field: string; cms?: unknown; catalogue?: unknown; master?: unknown; ok: boolean }[] = [];
  for (const s of SKUS) {
    const c = cms.find((p) => p.slug === s.cms);
    const k = CANONICAL_PACKAGES.find((p) => p.slug === s.catalogue);
    const m = s.master ? PACKAGE_MASTER.find((p) => p.slug === s.master) : undefined;
    const f: Record<string, Facts | undefined> = {
      cms: c && { price: c.price, count: c.details?.parameters_count, tatHours: tatHours(c.details?.tat) },
      catalogue: k && { price: k.price, count: k.parametersCount, tatHours: tatHours(k.tat) },
      master: m && { price: m.price, count: m.derived_parameter_count, tatHours: tatHours(m.tat) },
    };
    for (const field of ["price", "count", "tatHours"] as const) {
      const vals = Object.values(f).filter(Boolean).map((x) => x![field]).filter((v) => v !== undefined);
      rows.push({
        sku: s.sku,
        field,
        cms: f.cms?.[field] ?? (c ? "—" : "missing"),
        catalogue: f.catalogue?.[field] ?? (k ? "—" : "missing"),
        master: s.master ? f.master?.[field] ?? (m ? "—" : "missing") : "n/a",
        ok: new Set(vals.map(String)).size <= 1,
      });
    }
  }

  if (args.includes("--json")) {
    console.log(JSON.stringify(rows, null, 2));
  } else {
    console.log(`Catalogue parity vs ${API}  (${new Date().toISOString()})\n`);
    console.log("| SKU | Field | CMS (live) | packagesCatalogue.ts | packageMaster.ts | Match |");
    console.log("| --- | --- | --- | --- | --- | --- |");
    for (const r of rows) console.log(`| ${r.sku} | ${r.field} | ${r.cms} | ${r.catalogue} | ${r.master} | ${r.ok ? "yes" : "**NO**"} |`);
  }
  const bad = rows.filter((r) => !r.ok).length;
  console.log(`\n${bad} mismatched field(s) across ${SKUS.length} SKUs.`);
  process.exit(bad ? 1 : 0);
}

main();
