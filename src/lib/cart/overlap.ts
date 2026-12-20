/**
 * "Already included" detection for the /book cart (audit A03, 19 Dec 2026).
 * Live bug: Quick Fit Package + CBC + HbA1c could all be added for one patient, so CBC and HbA1c
 * were charged twice (₹2,545 instead of ₹1,770) with no warning.
 * Adapted from QXL-Website-Transformation-2027/08-Shopping-Cart/overlap.ts.
 *
 * /book holds one patient and a de-duplicated id list, so exact duplicates cannot occur there;
 * this module covers the remaining case: a single test (or smaller package) that a package in
 * the cart already contains. It only warns; it never removes anything by itself.
 *
 * PACKAGE_COMPONENTS lists master-catalogue ids taken from each package's `includes` text in
 * src/lib/masterCatalogue.ts. Only unambiguous matches are listed: sex-specific markers
 * (PSA, CA-125) and loosely named groups ("Thyroid", "Kidney Screen", "ANA Autoimmune Tests")
 * are left out, so the cart never claims an item is covered when it might not be.
 * Medical team: please confirm these lists and the wording in noticeText().
 */
import { MASTER_CATALOGUE } from "@/lib/masterCatalogue";

export const PACKAGE_COMPONENTS: Record<string, string[]> = {
  "q-quick-fit": ["fbs", "hba1c", "insulin-serum", "homa-ir", "lipid-profile", "lft", "kft", "tsh", "vitamin-d", "cbc", "esr", "urine-routine"],
  "q-diabetes-screen": ["fbs", "hba1c", "c-peptide", "lipid-profile", "lft", "kft", "tsh", "cbc", "esr", "urine-routine"],
  "q-master-pro": ["fbs", "hba1c", "insulin-serum", "homa-ir", "lipid-profile", "apob-test", "lft", "thyroid-profile", "tsh", "vitamin-d", "vitamin-b12", "cbc", "esr", "urine-routine", "hscrp"],
  "q-arthritis-autoimmune": ["ra-factor", "anti-ccp", "calcium", "vitamin-d", "iron-profile", "dhea-s", "cortisol", "lipid-profile", "lft", "kft", "cbc", "esr"],
  "q-onco-screen": ["afp", "cea", "ca-19-9", "spep", "cbc", "esr", "urine-routine"],
  "q-cardio-risk": ["lipid-profile", "apob-test", "lipoprotein-a", "hscrp", "homocysteine", "nt-probnp", "cortisol", "magnesium", "insulin-serum", "cbc"],
};

const MASTER_IDS = new Set(MASTER_CATALOGUE.map((m) => m.id));
const BY_NAME = new Map(MASTER_CATALOGUE.map((m) => [m.name.trim().toLowerCase(), m.id]));

/** The master id for a cart line, or undefined (admin-only items, unknown names). */
export function masterIdFor(line: { id: string; name: string }): string | undefined {
  if (MASTER_IDS.has(line.id)) return line.id;
  return BY_NAME.get(line.name.trim().toLowerCase());
}

export interface CartLineLike {
  id: string;
  name: string;
  price: number;
}

export interface IncludedNotice {
  /** The cart line the patient may remove. */
  lineId: string;
  lineName: string;
  /** The package line that already covers it. */
  coveredByLineId: string;
  coveredByName: string;
  /** Rupees saved by removing lineId. */
  saving: number;
}

/** Items in the cart that a package in the same cart already contains (one patient). */
export function detectIncluded(lines: CartLineLike[]): IncludedNotice[] {
  const resolved = lines
    .map((l) => ({ line: l, mid: masterIdFor(l) }))
    .filter((x): x is { line: CartLineLike; mid: string } => Boolean(x.mid));

  const componentsOf = (mid: string): Set<string> => new Set(PACKAGE_COMPONENTS[mid] ?? []);
  // Largest package first, so each item is reported against the biggest container.
  const packages = resolved
    .filter((x) => PACKAGE_COMPONENTS[x.mid])
    .sort((a, b) => PACKAGE_COMPONENTS[b.mid].length - PACKAGE_COMPONENTS[a.mid].length);

  const notices: IncludedNotice[] = [];
  const flagged = new Set<string>();
  for (const { line, mid } of resolved) {
    for (const pkg of packages) {
      if (pkg.line.id === line.id || flagged.has(pkg.line.id)) continue;
      const big = componentsOf(pkg.mid);
      const small = PACKAGE_COMPONENTS[mid];
      const covered = small ? small.length > 0 && small.every((c) => big.has(c)) : big.has(mid);
      if (covered) {
        notices.push({ lineId: line.id, lineName: line.name, coveredByLineId: pkg.line.id, coveredByName: pkg.line.name, saving: line.price });
        flagged.add(line.id);
        break;
      }
    }
  }
  return notices;
}

/** Patient-facing message (wording from 08-Shopping-Cart/CART-RULES.md; medical team to approve). */
export function noticeText(n: IncludedNotice): string {
  return `${n.lineName} is already included in ${n.coveredByName}. Remove it to save ₹${n.saving.toLocaleString("en-IN")}.`;
}
