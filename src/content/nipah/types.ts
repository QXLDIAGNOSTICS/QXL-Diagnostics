/**
 * Nipah virus awareness article (English + Kannada).
 * Source: QXL Nipah Virus Developer Pack V3 (medically approved English copy).
 */

export const NIPAH_SLUG = "nipah-virus-symptoms-diagnosis-prevention";
export const NIPAH_EN_PATH = `/blog/${NIPAH_SLUG}`;
export const NIPAH_KN_PATH = `/kn/blog/${NIPAH_SLUG}`;
export const NIPAH_IMAGE = "/images/blog/nipah-awareness.png";
export const NIPAH_EVIDENCE_CHECKED = "2026-12-09";

/**
 * Publication date (ISO 8601 with IST offset, e.g. "2026-12-10T10:00:00+05:30").
 * The pack says not to invent it: set this to the real go-live time on release.
 * While null, datePublished/dateModified are left out of the structured data.
 */
export const NIPAH_PUBLISHED: string | null = "2026-12-10T08:35:00+05:30";

export const NIPAH_REVIEWER = {
  name: "Dr. Ajitha Pillai",
  qualification: "MD (Microbiology)",
  jobTitle: "Senior Consultant Microbiologist & Medical Director",
  organization: "QXL Diagnostics Super Speciality Lab, Bengaluru",
  profilePath: "/dr-ajitha-pillai",
};

export interface NipahSection {
  id: string;
  heading: string;
  /** Markdown body. */
  body: string;
}

export interface NipahFaq {
  q: string;
  a: string;
}

export interface NipahContent {
  lang: "en-IN" | "kn-IN";
  path: string;
  altPath: string;
  altLabel: string;
  seoTitle: string;
  metaDescription: string;
  title: string;
  kicker: string;
  breadcrumb: { home: string; homeHref: string; blog: string; blogHref: string; current: string };
  evidenceLine: string;
  review: { heading: string; note?: string };
  intro: string;
  emergency: { heading: string; text: string; button: string };
  imageAlt: string;
  /** Short summary in the other language (Kannada box on the English page). */
  summaryBox?: { heading: string; lang: string; text: string };
  tocLabel: string;
  sections: NipahSection[];
  faqHeading: string;
  faqs: NipahFaq[];
  referencesHeading: string;
  references: { label: string; url: string }[];
  backgroundNote: string;
  disclaimer: string;
}

export const NIPAH_REFERENCES = [
  { url: "https://www.who.int/news-room/fact-sheets/detail/nipah-virus", en: "WHO — Nipah virus fact sheet (29 January 2026)" },
  { url: "https://www.cdc.gov/nipah-virus/hcp/clinical-overview/index.html", en: "CDC — Nipah virus: facts for clinicians" },
  { url: "https://www.cdc.gov/nipah-virus/about/index.html", en: "CDC — About Nipah virus" },
  { url: "https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2346644&lang=1&reg=3", en: "MoHFW / PIB — national response to Telangana (7 December 2026)" },
  { url: "https://www.reuters.com/business/healthcare-pharmaceuticals/authorities-race-contain-spread-nipah-southern-india-2026-12-09/", en: "Reuters — Telangana outbreak report (9 December 2026)" },
  { url: "https://timesofindia.indiatimes.com/health/nipah-virus-can-initially-look-like-an-ordinary-viral-fever-what-symptoms-should-never-be-ignored-when-headache-fever-and-vomiting-could-signal-something-more-serious/articleshow/136597862.cms", en: "Times of India — early symptoms and outbreak (9 December 2026)" },
  { url: "https://economictimes.indiatimes.com/industry/healthcare/biotech/healthcare/telangana-nipah-death-toll-rises-to-four-cm-revanth-reddy-holds-emergency-review/articleshow/136590360.cms", en: "Economic Times — differing district bulletin counts (9 December 2026)" },
  { url: "https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON593", en: "WHO — India outbreak update, West Bengal (2026)" },
  { url: "https://www.who.int/southeastasia/outbreaks-and-emergencies/nipah-virus/2026-DON609", en: "WHO — India outbreak update, Kerala (2026)" },
  { url: "https://www.ncdc.mohfw.gov.in/includes/Health_Information/healthcare.php", en: "NCDC — healthcare information and guidance" },
  { url: "https://112.gov.in/", en: "India — Emergency Response Support System" },
  { url: "https://www.who.int/india/health-topics/nipah-virus-infection", en: "WHO India — Nipah virus infection" },
];
