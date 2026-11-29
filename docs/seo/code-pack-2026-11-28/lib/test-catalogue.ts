/**
 * lib/test-catalogue.ts
 * The shape every test record in the catalogue (/api/tests-catalogue) must have.
 * Test pages, price boxes, JSON-LD and the accreditation statement all render from this.
 *
 * Fields marked (clinical) are written or signed off by a QXL consultant, never by marketing.
 */
import { LOCATIONS, type Location } from "./site-facts";

export type FacilityScope = {
  facilitySlug: string;     // must match a LOCATIONS slug with kind "lab"
  performedHere: boolean;   // the assay actually runs at this facility
  inNablScope: boolean;     // the assay is listed in THIS facility's NABL scope document
};

export type Reference = { title: string; publisher: string; year: number; url: string };

export type LabTestRecord = {
  slug: string;
  path: string;                    // canonical URL path, e.g. "/vitamin-d-test"
  name: string;                    // "Vitamin D (25-Hydroxy) Test"
  alternateNames: string[];        // "25-OH Vitamin D", "Calcidiol"
  specialty: string;               // "Endocrinology"
  priceInr: number;
  mrpInr?: number;
  homeCollectionFeeInr: number;    // 0 if free
  priceUpdated: string;            // YYYY-MM-DD, shown on page
  reportHours: number;             // ONE turnaround number, used everywhere
  sample: { type: string; container: string; volume: string; stability: string };
  fasting: string;
  preparation: string;
  method: string;                  // (clinical) "Electrochemiluminescence immunoassay (ECLIA)"
  analyser: string;                // (clinical) "Roche cobas e801"
  referenceIntervalSource: string; // (clinical) "Manufacturer insert, verified at QXL Kengeri"
  answerBlock: string;             // 40-60 words, first thing on the page
  whenToOrder: string[];           // (clinical)
  interferences: string[];         // (clinical) e.g. "High-dose biotin within 8 hours"
  reflexTesting?: string;          // (clinical)
  clinicianNote?: string;          // (clinical) one paragraph for referring doctors
  usedToDiagnose: string[];
  scope: FacilityScope[];
  reviewedBy: { path: string; name: string; credentials: string };
  lastReviewed: string;            // YYYY-MM-DD
  references: Reference[];         // guidelines, peer-reviewed papers, package inserts
};

/** The visible accreditation sentence. Never claims NABL for an out-of-scope assay. */
export function accreditationStatement(t: LabTestRecord): string {
  const labs = LOCATIONS.filter((l) => l.kind === "lab");
  const parts = t.scope
    .filter((s) => s.performedHere)
    .map((s) => {
      const lab = labs.find((l) => l.slug === s.facilitySlug);
      if (!lab) throw new Error(`Unknown facility "${s.facilitySlug}" on ${t.path}`);
      return s.inNablScope && lab.nabl
        ? `Performed at ${lab.locality} under NABL certificate ${lab.nabl.number} (${lab.nabl.standard}); this test is within the accredited scope.`
        : `Performed at ${lab.locality}; this test is not part of the facility's NABL accredited scope.`;
    });
  if (!parts.length) throw new Error(`${t.path} has no facility with performedHere=true`);
  return parts.join(" ");
}

/** Facilities that run this test, for schema availableTest back-links. */
export function performingLabs(t: LabTestRecord): Location[] {
  const slugs = new Set(t.scope.filter((s) => s.performedHere).map((s) => s.facilitySlug));
  return LOCATIONS.filter((l) => slugs.has(l.slug));
}

/** Throws on catalogue errors. Run in CI (see scripts/validate-catalogue.example.ts). */
export function validateRecord(t: LabTestRecord): string[] {
  const errs: string[] = [];
  const words = t.answerBlock.trim().split(/\s+/).length;
  if (words < 30 || words > 70) errs.push(`${t.path}: answerBlock is ${words} words (aim 40-60)`);
  if (!t.references.length) errs.push(`${t.path}: no references`);
  if (!t.reviewedBy?.name) errs.push(`${t.path}: no medical reviewer`);
  if (t.mrpInr !== undefined && t.mrpInr < t.priceInr) errs.push(`${t.path}: MRP below price`);
  for (const s of t.scope) {
    const lab = LOCATIONS.find((l) => l.slug === s.facilitySlug && l.kind === "lab");
    if (!lab) errs.push(`${t.path}: scope names unknown lab "${s.facilitySlug}"`);
    if (s.inNablScope && !s.performedHere) errs.push(`${t.path}: in NABL scope at ${s.facilitySlug} but not performed there`);
  }
  const ageDays = (Date.now() - Date.parse(t.lastReviewed)) / 86_400_000;
  if (ageDays > 365) errs.push(`${t.path}: last reviewed ${Math.round(ageDays)} days ago`);
  return errs;
}
