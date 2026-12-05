// Maps every sexual-health URL on qxldiagnostics.com to its specialty reviewer.
// Built from the live sitemap-health.xml and /sexual-health hub links (audited 4 Dec 2026).
// Dr. Shantakumar Muruda is the approving authority on every page (see APPROVER_ID).

import type { ReviewerId } from "./reviewers";

export interface ReviewAssignment {
  reviewers: ReviewerId[]; // first = primary specialty reviewer
  topic: string; // schema.org "about" (MedicalCondition / topic name)
}

const MICRO: ReviewerId = "ajitha-pillai";
const PATH_N: ReviewerId = "naveen-kumar-n";
const PATH_S: ReviewerId = "suhas-b-n";
const HISTO: ReviewerId = "pritilata-rout";
const CEO: ReviewerId = "shantakumar-muruda";

/** Exact-path assignments. Paths have no trailing slash. */
export const REVIEW_MAP: Record<string, ReviewAssignment> = {
  // Hub and package pages
  "/sexual-health": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/sexual-health/packages": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/sexual-health/faq": { reviewers: [MICRO, PATH_N], topic: "Sexually transmitted infections" },
  "/sexual-health/symptoms": { reviewers: [PATH_S], topic: "Genital symptoms" },

  // After sexual exposure
  "/health-hub/after-unprotected-sex": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/health-hub/hiv-test-window-period": { reviewers: [MICRO], topic: "HIV infection" },
  "/sexual-health/condom-break-sti-testing": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/sexual-health/sti-testing-window-periods": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/sexual-health/hiv-testing-after-exposure": { reviewers: [MICRO], topic: "HIV infection" },
  "/sexual-health/hiv-pep-prep-testing": { reviewers: [MICRO, CEO], topic: "HIV infection" },
  "/sexual-health/sti-testing-after-oral-sex": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/sexual-health/sti-testing-after-anal-sex": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/sexual-health/sti-testing-after-vaginal-sex": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/sexual-health/asymptomatic-sti-screening": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/sexual-health/sti-risk-kissing-and-genital-contact": { reviewers: [MICRO], topic: "Sexually transmitted infections" },

  // Symptoms
  "/sexual-health/genital-discharge-and-burning": { reviewers: [PATH_S, MICRO], topic: "Urethritis" },
  "/sexual-health/genital-itching-and-irritation": { reviewers: [PATH_S], topic: "Genital itching" },
  "/sexual-health/genital-sores-blisters-ulcers": { reviewers: [HISTO, MICRO], topic: "Genital ulcer disease" },
  "/sexual-health/vaginal-discharge-testing": { reviewers: [PATH_S, MICRO], topic: "Vaginitis" },
  "/sexual-health/oral-throat-symptoms": { reviewers: [PATH_S, MICRO], topic: "Pharyngeal sexually transmitted infection" },
  "/sexual-health/hiv-symptoms-and-anxiety": { reviewers: [PATH_S, MICRO], topic: "HIV infection" },
  "/sexual-health/uti-vs-sti": { reviewers: [PATH_S, MICRO], topic: "Urinary tract infection" },
  "/health-hub/genital-sores-causes": { reviewers: [HISTO, MICRO], topic: "Genital ulcer disease" },

  // Specific tests and infections
  "/sexual-health/gonorrhea-chlamydia-pcr": { reviewers: [MICRO], topic: "Gonorrhea" },
  "/sexual-health/syphilis-rpr-tpha-testing": { reviewers: [MICRO], topic: "Syphilis" },
  "/sexual-health/hepatitis-b-triple-panel": { reviewers: [MICRO], topic: "Hepatitis B" },
  "/sexual-health/hepatitis-c-testing": { reviewers: [MICRO], topic: "Hepatitis C" },
  "/sexual-health/genital-herpes-testing": { reviewers: [MICRO], topic: "Genital herpes" },
  "/sexual-health/hpv-dna-testing": { reviewers: [HISTO], topic: "Human papillomavirus infection" },
  "/sexual-health/trichomonas-testing": { reviewers: [MICRO], topic: "Trichomoniasis" },
  "/sexual-health/persistent-urethritis-testing": { reviewers: [MICRO], topic: "Mycoplasma genitalium infection" },
  "/sexual-health/other-genital-infections": { reviewers: [MICRO], topic: "Genital infections" },

  // Sample collection, reports, follow-up
  "/sexual-health/sti-sample-collection": { reviewers: [PATH_N], topic: "Sexually transmitted infections" },
  "/sexual-health/sti-testing-after-antibiotics": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/sexual-health/negative-sti-test-persistent-symptoms": { reviewers: [PATH_N, MICRO], topic: "Sexually transmitted infections" },
  "/sexual-health/understanding-sti-test-results": { reviewers: [PATH_N], topic: "Sexually transmitted infections" },

  // Partners, pregnancy, urgent care
  "/sexual-health/couples-sti-screening": { reviewers: [PATH_S], topic: "Sexually transmitted infections" },
  "/sexual-health/pregnancy-and-sti-testing": { reviewers: [PATH_S, MICRO], topic: "Sexually transmitted infections in pregnancy" },
  "/sexual-health/sti-and-fertility": { reviewers: [PATH_S], topic: "Infertility" },
  "/sexual-health/urgent-medical-support": { reviewers: [PATH_S, CEO], topic: "Sexually transmitted infections" },

  // Confidential testing and booking
  "/sexual-health/confidential-sti-testing-bangalore": { reviewers: [PATH_N, CEO], topic: "Sexually transmitted infections" },
  "/sexual-health/sti-test-cost-bangalore": { reviewers: [PATH_N], topic: "Sexually transmitted infections" },
  "/sexual-health/sti-home-sample-collection": { reviewers: [PATH_N, PATH_S], topic: "Sexually transmitted infections" },
  "/sexual-health/inclusive-sexual-health-testing": { reviewers: [PATH_S, MICRO], topic: "Sexually transmitted infections" },

  // Test and package pages linked from the hub
  "/tests/hiv-test-bangalore": { reviewers: [MICRO], topic: "HIV infection" },
  "/tests/hiv-4th-generation-test": { reviewers: [MICRO], topic: "HIV infection" },
  "/tests/vdrl-rpr-test": { reviewers: [MICRO], topic: "Syphilis" },
  "/tests/std-sti-panel": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/tests/chlamydia-gonorrhea-pcr": { reviewers: [MICRO], topic: "Chlamydia infection" },
  "/tests/syphilis-test": { reviewers: [MICRO], topic: "Syphilis" },
  "/tests/hsv-herpes-test": { reviewers: [MICRO], topic: "Genital herpes" },
  "/packages/triple-sti-pcr-screen": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/packages/essential-sti-screening": { reviewers: [MICRO], topic: "Sexually transmitted infections" },
  "/packages/vaginal-infection-profile": { reviewers: [MICRO, PATH_S], topic: "Vaginitis" },
  "/packages/oral-rectal-sti-screening": { reviewers: [MICRO], topic: "Sexually transmitted infections" },

  // New pages added in this update
  "/sexual-health/hiv-reactive-result-meaning": { reviewers: [PATH_N, MICRO], topic: "HIV infection" },
  "/sexual-health/vdrl-rpr-reactive-result-meaning": { reviewers: [PATH_N, MICRO], topic: "Syphilis" },
  "/sexual-health/hbsag-positive-result-meaning": { reviewers: [PATH_N, MICRO], topic: "Hepatitis B" },
  "/sexual-health/chancroid-lgv-donovanosis": { reviewers: [MICRO, HISTO], topic: "Genital ulcer disease" },
  "/sexual-health/medical-review-panel": { reviewers: [CEO], topic: "Sexually transmitted infections" },
};

/** Prefix rules for dynamic routes (checked after exact matches, longest prefix first). */
const PREFIX_RULES: Array<[string, ReviewAssignment]> = [
  ["/sexual-health/symptoms/genital-warts-skin-tags", { reviewers: [HISTO], topic: "Genital warts" }],
  ["/sexual-health/symptoms/genital-ulcers-sores", { reviewers: [HISTO, MICRO], topic: "Genital ulcer disease" }],
  ["/sexual-health/symptoms/genital-blisters", { reviewers: [HISTO, MICRO], topic: "Genital herpes" }],
  ["/sexual-health/symptoms/", { reviewers: [PATH_S], topic: "Genital symptoms" }],
  ["/kn/sexual-health", { reviewers: [MICRO], topic: "Sexually transmitted infections" }],
  ["/sexual-health/", { reviewers: [MICRO], topic: "Sexually transmitted infections" }],
];

const normalise = (path: string) => {
  const clean = path.split("?")[0].split("#")[0];
  return clean.length > 1 ? clean.replace(/\/+$/, "") : clean;
};

/** Returns the reviewer assignment for a path, or null if the page is not a sexual-health page. */
export function getReviewAssignment(path: string): ReviewAssignment | null {
  const p = normalise(path);
  if (REVIEW_MAP[p]) return REVIEW_MAP[p];
  for (const [prefix, assignment] of PREFIX_RULES) {
    if (p.startsWith(prefix)) return assignment;
  }
  return null;
}
