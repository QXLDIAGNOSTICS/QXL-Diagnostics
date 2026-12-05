// lib/reviewers.ts
// Medical review & approval system. Every test page, package page and health
// article gets exactly ONE approving doctor, chosen by test category.
//
// Rules (Google treats lab/health pages as "Your Money or Your Life"):
//  - A page may say "Medically reviewed & approved by …" ONLY after that doctor
//    has signed off. The sign-off date goes in CATEGORY_APPROVALS (or PAGE_APPROVALS).
//  - Until then the page shows "Clinical content lead: Dr …" (no "reviewed" claim,
//    no "review in progress" text, no reviewedBy in schema).
//  - Never show two different doctor names on one page.

export type ReviewerId =
  | 'shantakumar-muruda'
  | 'pritilata-rout'
  | 'ajitha-pillai'
  | 'naveen-kumar-n'
  | 'suhas-b-n';

export type Reviewer = {
  id: ReviewerId;
  name: string;
  qualifications: string;
  jobTitle: string;
  specialty: string;
  profilePath: string; // CONFIRM the doctor profile URL pattern (sitemap-doctors.xml)
};

export const REVIEWERS: Record<ReviewerId, Reviewer> = {
  'shantakumar-muruda': {
    id: 'shantakumar-muruda',
    name: 'Dr. Shantakumar Muruda',
    qualifications: 'MD (Medical Biochemistry)',
    jobTitle: 'Founder & CEO, Consultant Clinical Biochemist',
    specialty: 'Clinical Biochemistry',
    profilePath: '/doctors/shantakumar-muruda',
  },
  'pritilata-rout': {
    id: 'pritilata-rout',
    name: 'Dr. Pritilata Rout',
    qualifications: 'MD (Pathology), PDF (Neuropathology, NIMHANS)',
    jobTitle: 'Senior Consultant Histopathologist',
    specialty: 'Histopathology & Neuropathology',
    profilePath: '/doctors/pritilata-rout',
  },
  'ajitha-pillai': {
    id: 'ajitha-pillai',
    name: 'Dr. Ajitha Pillai',
    qualifications: 'MD (Microbiology)',
    jobTitle: 'Senior Consultant Microbiologist',
    specialty: 'Microbiology, Serology & Immunology',
    profilePath: '/doctors/ajitha-pillai',
  },
  'naveen-kumar-n': {
    id: 'naveen-kumar-n',
    name: 'Dr. Naveen Kumar N',
    qualifications: 'DCP, DNB (Pathology)',
    jobTitle: 'Consultant Pathologist',
    specialty: 'Haematology & Coagulation',
    profilePath: '/doctors/naveen-kumar-n',
  },
  'suhas-b-n': {
    id: 'suhas-b-n',
    name: 'Dr. Suhas B N',
    qualifications: 'MD (Pathology)',
    jobTitle: 'Consultant Pathologist',
    specialty: 'Clinical Pathology & Cytology',
    profilePath: '/doctors/suhas-b-n',
  },
};

export type TestCategory =
  | 'biochemistry'      // LFT, KFT, electrolytes, enzymes, vitamins, iron studies
  | 'diabetes'          // glucose, HbA1c, insulin, C-peptide
  | 'endocrinology'     // thyroid, cortisol, PTH, sex hormones, AMH, 17-OHP
  | 'cardiac'           // lipids, ApoB, Lp(a), troponin, NT-proBNP, hs-CRP
  | 'tumour-markers'    // PSA, CA-125, CA 19-9, CEA, AFP
  | 'packages'          // health checkup packages
  | 'haematology'       // CBC, ESR, haemoglobinopathy, peripheral smear interpretation
  | 'coagulation'       // PT/INR, aPTT, D-dimer, fibrinogen
  | 'clinical-pathology'// urine, stool, semen, body fluids
  | 'cytology'          // Pap smear, FNAC, fluid cytology
  | 'histopathology'    // biopsy, IHC
  | 'neuropathology'    // CSF, autoimmune encephalitis, nerve/muscle
  | 'microbiology'      // culture & sensitivity, TB, fungal
  | 'infectious-serology' // dengue, typhoid, malaria, hepatitis, HIV, STI
  | 'molecular'         // PCR panels, CBNAAT, viral loads
  | 'autoimmune'        // ANA, ENA, dsDNA, ANCA, complement, tTG
  | 'allergy';          // specific IgE panels

export const CATEGORY_REVIEWER: Record<TestCategory, ReviewerId> = {
  biochemistry: 'shantakumar-muruda',
  diabetes: 'shantakumar-muruda',
  endocrinology: 'shantakumar-muruda',
  cardiac: 'shantakumar-muruda',
  'tumour-markers': 'shantakumar-muruda',
  packages: 'shantakumar-muruda',
  haematology: 'naveen-kumar-n',
  coagulation: 'naveen-kumar-n',
  'clinical-pathology': 'suhas-b-n',
  cytology: 'suhas-b-n',
  histopathology: 'pritilata-rout',
  neuropathology: 'pritilata-rout',
  microbiology: 'ajitha-pillai',
  'infectious-serology': 'ajitha-pillai',
  molecular: 'ajitha-pillai',
  autoimmune: 'ajitha-pillai',
  allergy: 'ajitha-pillai',
};

// Sign-off dates (YYYY-MM-DD). Fill a line ONLY when that doctor has actually
// approved the category's content (e.g. signed the reviewer box in the category
// Word volume). Leave commented until then. See content/review-signoff-sheet.csv.
export const CATEGORY_APPROVALS: Partial<Record<TestCategory, string>> = {
  // biochemistry: '2026-12-10',
  // haematology: '2026-12-10',
};

// Optional per-page override when a page is reviewed outside its category batch,
// or by a different doctor. Key = page path.
export const PAGE_APPROVALS: Record<string, { reviewer: ReviewerId; approvedOn: string }> = {
  // '/cbc-test': { reviewer: 'naveen-kumar-n', approvedOn: '2026-12-10' },
};

// Fallback when the CMS has no category field: infer from slug.
// Prefer setting an explicit `category` on each test in the CMS; this is only
// a safety net. Each rule matches a word at the START of a hyphen-separated
// slug part, so "ena" matches "ena-profile-test" but not "renal".
// Order matters: the first matching rule wins.
const rule = (words: string[]) => new RegExp(`(^|-)(${words.join('|')})`);
const SLUG_RULES: [RegExp, TestCategory][] = [
  [rule(['biopsy', 'histopath', 'ihc', 'immunohisto', 'frozen-section']), 'histopathology'],
  [rule(['csf', 'encephalitis', 'nmda', 'mog-', 'aqp4', 'oligoclonal', 'neuro']), 'neuropathology'],
  [rule(['pap-', 'pap$', 'fnac', 'cytology', 'lbc']), 'cytology'],
  [rule(['pt-inr', 'aptt', 'd-dimer', 'fibrinogen', 'coagul', 'factor-']), 'coagulation'],
  [rule(['cbc', 'esr', 'haemo', 'hemo', 'hb-electro', 'hplc', 'peripheral-smear', 'retic', 'platelet', 'g6pd', 'thalass', 'anaemia', 'anemia']), 'haematology'],
  [rule(['urine', 'stool', 'semen', 'faecal', 'fecal', 'calprotectin', 'occult', 'fluid-analysis']), 'clinical-pathology'],
  [rule(['pcr', 'cbnaat', 'xpert', 'viral-load', 'genotyp', 'molecular', 'hpv']), 'molecular'],
  [rule(['culture', 'afb', 'tb', 'fungal', 'gram-stain']), 'microbiology'],
  [rule(['dengue', 'typhoid', 'widal', 'malaria', 'hepatitis', 'hbsag', 'hcv', 'hiv', 'vdrl', 'syphilis', 'sti', 'std', 'chikungunya', 'leptospira', 'scrub', 'h-pylori', 'torch', 'fever']), 'infectious-serology'],
  [rule(['ana$', 'ana-', 'ena', 'dsdna', 'anti-dsdna', 'anca', 'complement', 'c3', 'c4', 'ttg', 'anti-ccp', 'ccp', 'rheumatoid', 'ra-factor', 'cardiolipin', 'autoimmune', 'arthritis']), 'autoimmune'],
  [rule(['ige', 'allerg']), 'allergy'],
  [rule(['psa', 'ca-125', 'ca-19', 'ca19', 'cea', 'afp', 'tumour', 'tumor', 'onco']), 'tumour-markers'],
  [rule(['troponin', 'hs-ctn', 'nt-probnp', 'bnp', 'lipid', 'apob', 'lipoprotein', 'lp-a', 'hs-crp', 'homocysteine', 'cardiac', 'cardio']), 'cardiac'],
  [rule(['hba1c', 'glucose', 'sugar', 'insulin', 'c-peptide', 'homa', 'diabet', 'ogtt']), 'diabetes'],
  [rule(['thyroid', 'tsh', 't3', 't4', 'tpo', 'anti-tpo', 'cortisol', 'pth', 'parathyroid', 'dhea', 'testosterone', 'free-testosterone', 'estradiol', 'progesterone', '17-', 'amh', 'prolactin', 'lh', 'fsh', 'acth', 'aldosterone', 'renin', 'hormone', 'shbg', 'growth-hormone', 'igf']), 'endocrinology'],
  [rule(['package', 'checkup', 'check-up', 'full-body', 'q-']), 'packages'],
];

export function inferCategory(slug: string): TestCategory {
  const s = slug.toLowerCase();
  for (const [re, cat] of SLUG_RULES) if (re.test(s)) return cat;
  return 'biochemistry';
}

export type ReviewStatus = {
  reviewer: Reviewer;
  approved: boolean;
  approvedOn?: string; // YYYY-MM-DD, only when approved
};

export function getReviewStatus(path: string, category?: TestCategory): ReviewStatus {
  const override = PAGE_APPROVALS[path];
  if (override) {
    return { reviewer: REVIEWERS[override.reviewer], approved: true, approvedOn: override.approvedOn };
  }
  const slug = path.split('/').filter(Boolean).pop() ?? '';
  const cat = category ?? inferCategory(slug);
  const reviewer = REVIEWERS[CATEGORY_REVIEWER[cat]];
  const approvedOn = CATEGORY_APPROVALS[cat];
  return approvedOn ? { reviewer, approved: true, approvedOn } : { reviewer, approved: false };
}
