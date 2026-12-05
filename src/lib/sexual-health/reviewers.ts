// QXL Diagnostics — Sexual Health clinical review panel
// Single source of truth for reviewer names, qualifications, profile URLs and review dates.
// Approved panel and dates supplied by Dr. Shantakumar Muruda (Founder & CEO), 4 December 2026.

export const SITE_URL = "https://qxldiagnostics.com";

/** Date the sexual-health content was medically reviewed and approved (ISO). */
export const REVIEW_DATE = "2026-12-04";
/** Date the next scheduled review is due (ISO). */
export const NEXT_REVIEW_DATE = "2027-12-04";

export type ReviewerId =
  | "ajitha-pillai"
  | "naveen-kumar-n"
  | "suhas-b-n"
  | "pritilata-rout"
  | "shantakumar-muruda";

export interface Reviewer {
  id: ReviewerId;
  name: string;
  qualification: string;
  role: string;
  specialty: string; // schema.org medicalSpecialty-style label
  profilePath: string; // existing site profile URL pattern: /dr-<slug>
  reviews: string; // plain-language scope shown on the panel page
}

export const REVIEWERS: Record<ReviewerId, Reviewer> = {
  "ajitha-pillai": {
    id: "ajitha-pillai",
    name: "Dr. Ajitha Pillai",
    qualification: "MD (Microbiology)",
    role: "Senior Consultant Microbiologist",
    specialty: "Microbiology",
    profilePath: "/dr-ajitha-pillai",
    reviews:
      "Lead medical reviewer for infection pages, test methods, window periods, specimen types, STI packages and FAQs.",
  },
  "naveen-kumar-n": {
    id: "naveen-kumar-n",
    name: "Dr. Naveen Kumar N",
    qualification: "DCP, DNB (Pathology)",
    role: "Consultant Pathologist",
    specialty: "Pathology",
    profilePath: "/dr-naveen-kumar-n",
    reviews:
      "Result interpretation (reactive, indeterminate, false-positive), report wording, sample collection and handling.",
  },
  "suhas-b-n": {
    id: "suhas-b-n",
    name: "Dr. Suhas B N",
    qualification: "MD (Pathology)",
    role: "Consultant Pathologist",
    specialty: "Pathology",
    profilePath: "/dr-suhas-b-n",
    reviews:
      "Symptom and situation pages, couples/pre-marital and pregnancy screening, home-collection protocol.",
  },
  "pritilata-rout": {
    id: "pritilata-rout",
    name: "Dr. Pritilata Rout",
    qualification: "MD (Pathology), PDF (Neuropathology, NIMHANS)",
    role: "Senior Consultant Histopathologist",
    specialty: "Histopathology",
    profilePath: "/dr-pritilata-rout",
    reviews:
      "HPV and cervical screening, genital warts, genital ulcer pages including biopsy and tissue diagnosis.",
  },
  "shantakumar-muruda": {
    id: "shantakumar-muruda",
    name: "Dr. Shantakumar Muruda",
    qualification: "MD (Medical Biochemistry)",
    role: "Founder & CEO, Consultant Clinical Biochemist",
    specialty: "Clinical Biochemistry",
    profilePath: "/dr-shantakumar-muruda",
    reviews:
      "Final clinical sign-off and approving authority for all sexual-health content; NABL and quality statements; editorial governance.",
  },
};

/** Approving authority shown on every sexual-health page. */
export const APPROVER_ID: ReviewerId = "shantakumar-muruda";

/** Reference text used for the microbiology content (cited, paraphrased — never reproduced). */
export const PRIMARY_REFERENCE = {
  name:
    "Koneman's Color Atlas and Textbook of Diagnostic Microbiology, 7th edition",
  author:
    "Procop GW, Church DL, Hall GS, Janda WM, Koneman EW, Schreckenberger PC, Woods GL",
  publisher: "Wolters Kluwer",
  year: "2017",
};

export const GUIDELINE_REFERENCES = [
  { name: "CDC Sexually Transmitted Infections Treatment Guidelines", url: "https://www.cdc.gov/std/treatment-guidelines/" },
  { name: "NACO — National AIDS & STD Control Programme, Government of India", url: "https://naco.gov.in/" },
  { name: "HIV and AIDS (Prevention and Control) Act, 2017", url: "https://www.indiacode.nic.in/bitstream/123456789/18467/1/act.pdf" },
];

export const formatReviewDate = (iso: string = REVIEW_DATE) =>
  new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
