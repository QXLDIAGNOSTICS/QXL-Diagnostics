/**
 * lib/site-facts.ts
 * ONE source of truth for every public fact about QXL Diagnostics.
 *
 * Footer, centre pages, test pages, JSON-LD, llms.txt and the sitemap must ALL read from
 * this file. Never type an address, phone, NABL number or hours string anywhere else.
 *
 * Every value marked  // CONFIRM  must be checked by Dr. Muruda before deploy.
 */

// Non-www is the canonical host. The env override is for staging/local builds only.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://qxldiagnostics.com").replace(/\/+$/, "");

export const ORG = {
  brand: "QXL Diagnostics",
  fullName: "QXL Diagnostics Super Speciality Lab",
  legalName: "Qualitify Healthtech Pvt. Ltd.",
  cin: "U85320KA2020PTC140145",
  foundingYear: "2020", // year of incorporation per CIN
  phoneE164: "+919964639639",
  phoneDisplay: "+91 9964 639 639",
  whatsappUrl: "https://wa.me/919964639639",
  email: "info@qxldiagnostics.com",
  logoUrl: `${SITE_URL}/logo.png`, // CONFIRM: real path of a square logo, min 112x112 px
  gtmId: "GTM-NFP66HTL",
  // Fill with the real profile URLs. Delete any line you don't have. Add Wikidata once created.
  sameAs: [
    // "https://www.facebook.com/<page>",
    // "https://www.instagram.com/<handle>",
    // "https://www.linkedin.com/company/<slug>",
    // "https://x.com/<handle>",
    // "https://www.wikidata.org/wiki/Q<id>",
    // "https://www.practo.com/<listing>",
    // "https://www.justdial.com/<listing>",
  ] as string[],
};

export type Weekday =
  | "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";

export const ALL_DAYS: Weekday[] = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
];

export type Hours = { days: Weekday[]; opens: string; closes: string; label?: string };

export type NablCert = {
  number: string;
  standard: string;
  validUntil: string; // YYYY-MM-DD
  scopeUrl?: string;  // link to the scope PDF on NABL's site or yours
};

export type Location = {
  slug: string;                 // used in /centers/<slug>
  name: string;
  kind: "lab" | "collection-centre" | "dispatch-hub";
  street?: string;              // omit for dispatch hubs (service-area only)
  locality: string;
  postalCode?: string;
  geo?: { lat: number; lng: number };
  hours: Hours[];
  nabl?: NablCert;
  mapsUrl?: string;             // the Google Business Profile "Share" link
  servesLocalities?: string[];  // for dispatch hubs / home collection
  staffedByQxl: boolean;        // only true locations get a Google Business Profile
};

export const CITY = { name: "Bengaluru", region: "Karnataka", country: "IN" } as const;

export const LOCATIONS: Location[] = [
  {
    slug: "kengeri-main-lab",
    name: "QXL Diagnostics Super Speciality Lab, Kengeri",
    kind: "lab",
    street: "3rd Floor, SLN Complex, Mysore Road", // CONFIRM spelling: match Google Business Profile exactly
    locality: "Kengeri",
    postalCode: "560060",
    geo: { lat: 12.9113827, lng: 77.4850301 }, // CONFIRM: use the GBP pin; meta tags currently say 12.9177, 77.4835
    hours: [
      { days: ALL_DAYS, opens: "06:30", closes: "20:00", label: "Walk-in" },
      { days: ALL_DAYS, opens: "00:00", closes: "23:59", label: "Emergency lab, 24x7" },
    ],
    nabl: {
      number: "NABLM1126KA10694", // CONFIRM
      standard: "ISO 15189:2022",
      validUntil: "2030-11-22",   // CONFIRM
    },
    staffedByQxl: true,
  },
  {
    slug: "yelahanka-north-hub",
    name: "QXL Diagnostics North Hub, Yelahanka",
    kind: "lab",
    street: "1st Floor, North City Specialities, Yelahanka New Town", // CONFIRM vs "L Square, opp. RMZ Galleria Mall"
    locality: "Yelahanka",
    postalCode: "560064",
    // geo: { lat: 0, lng: 0 }, // CONFIRM: add the GBP pin
    hours: [{ days: ALL_DAYS, opens: "07:00", closes: "20:00", label: "Walk-in" }], // CONFIRM days
    nabl: {
      number: "MC-10025",       // CONFIRM
      standard: "ISO 15189:2022",
      validUntil: "2030-04-01", // CONFIRM
    },
    staffedByQxl: true,
  },
  // Partner collection points (from /centers). Street addresses: CONFIRM and fill.
  // Set staffedByQxl: true ONLY if QXL staff serve patients there during stated hours.
  { slug: "nayandahalli", name: "QXL Collection Point, Spandana Hospital, Nayandahalli", kind: "collection-centre", locality: "Nayandahalli", postalCode: "560039", hours: [], staffedByQxl: false },
  { slug: "nagarabhavi", name: "QXL Collection Point, Astrio Multispeciality Hospital, Nagarabhavi", kind: "collection-centre", locality: "Nagarabhavi", postalCode: "560072", hours: [], staffedByQxl: false },
  { slug: "chandra-layout", name: "QXL Collection Point, Nandi Diagnostics, Chandra Layout", kind: "collection-centre", locality: "Chandra Layout", postalCode: "560040", hours: [], staffedByQxl: false },
  { slug: "yelahanka-old-town", name: "QXL Collection Point, Shushrusha Hospital, Yelahanka Old Town", kind: "collection-centre", locality: "Yelahanka Old Town", postalCode: "560064", hours: [], staffedByQxl: false },
  { slug: "sanjaynagar", name: "QXL Collection Point, Nisarga Diagnostics, Sanjaynagar", kind: "collection-centre", locality: "Sanjaynagar", postalCode: "560094", hours: [], staffedByQxl: false },
  { slug: "vidyaranyapura", name: "QXL Collection Point, Dr. Abhi Kollur's Clinic, Vidyaranyapura", kind: "collection-centre", locality: "Vidyaranyapura", postalCode: "560097", hours: [], staffedByQxl: false },
  // Home-collection dispatch hubs: service areas only, no public street address.
  { slug: "jayanagar-home-collection", name: "QXL Home Collection, Jayanagar", kind: "dispatch-hub", locality: "Jayanagar", hours: [], servesLocalities: ["Jayanagar", "JP Nagar", "Banashankari", "BTM Layout"], staffedByQxl: true },
  { slug: "indiranagar-home-collection", name: "QXL Home Collection, Indiranagar", kind: "dispatch-hub", locality: "Indiranagar", hours: [], servesLocalities: ["Indiranagar", "Koramangala", "HSR Layout", "Domlur"], staffedByQxl: true },
  { slug: "whitefield-home-collection", name: "QXL Home Collection, Whitefield", kind: "dispatch-hub", locality: "Whitefield", hours: [], servesLocalities: ["Whitefield", "Marathahalli", "Brookefield", "KR Puram"], staffedByQxl: true },
];

/** Home sample collection window. CONFIRM: homepage says 07:00, llms.txt says 06:30. */
export const HOME_COLLECTION_HOURS: Hours = { days: ALL_DAYS, opens: "07:00", closes: "21:00" };

/** Strings that must never appear on the live site again. Used by scripts/seo-audit.mjs. */
export const RETIRED_STRINGS = [
  "MC-6849",
  "L Square",
  "RMZ Galleria",
  "qxldiagnostics@gmail.com",
  "Mysuru Road", // remove this line if you standardise on "Mysuru Road" instead
];

export function formatAddress(loc: Location): string {
  return [loc.street, loc.locality, `${CITY.name}, ${CITY.region}${loc.postalCode ? " " + loc.postalCode : ""}`]
    .filter(Boolean)
    .join(", ");
}
