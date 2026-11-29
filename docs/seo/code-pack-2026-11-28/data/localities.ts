/**
 * data/localities.ts
 * Hyperlocal home-collection pages (the Aster / Redcliffe / Apollo locality gap) WITHOUT doorway risk:
 * a page is only built when it has real, locality-specific facts (isPublishable). Incomplete entries
 * are skipped with a build warning. Start with 25 localities, not hundreds.
 */
export type Locality = {
  slug: string;              // "kengeri"
  name: string;              // "Kengeri"
  nameKn: string;            // "ಕೆಂಗೇರಿ"  CONFIRM spelling with a Kannada reader
  pins: string[];            // must all exist in data/pincodes.csv with served=yes
  hubSlug: string;           // LOCATIONS slug that dispatches here
  nearestCentreSlug: string; // LOCATIONS slug for walk-ins
  firstSlot: string;         // "06:30"
  typicalReportHours: number;
  travelNote: string;        // real: "Phlebotomist leaves Kengeri hub; 15-25 min to most of Kengeri Satellite Town"
  landmarks: string[];       // real: "Kengeri bus terminal", "Kengeri metro station"
  partnerFacilities: string[]; // hospitals/clinics nearby where QXL runs the lab or a collection point
  localNote: string;         // something only QXL knows: e.g. fever-season demand, common tests booked here
};

export const LOCALITIES: Locality[] = [
  // EXAMPLE — replace every value with verified facts before publishing.
  {
    slug: "kengeri",
    name: "Kengeri",
    nameKn: "ಕೆಂಗೇರಿ",
    pins: ["560060"],
    hubSlug: "kengeri-main-lab",
    nearestCentreSlug: "kengeri-main-lab",
    firstSlot: "07:00",
    typicalReportHours: 12,
    travelNote: "TODO",
    landmarks: ["Opposite Kengeri Bus Terminal"],
    partnerFacilities: [],
    localNote: "TODO",
  },
];

/** Facts still missing; a locality page is only built when this is empty (no thin doorway pages). */
export function missingFacts(l: Locality): string[] {
  const missing: string[] = (["travelNote", "localNote"] as const).filter((k) => !l[k] || l[k] === "TODO");
  if (l.landmarks.length < 1) missing.push("landmarks");
  if (l.pins.length < 1) missing.push("pins");
  return missing;
}

export function isPublishable(l: Locality): boolean {
  const missing = missingFacts(l);
  if (missing.length) console.warn(`[localities] "${l.slug}" not published, missing: ${missing.join(", ")}`);
  return missing.length === 0;
}
