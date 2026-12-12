// Step 5 — Keyword-targeted <title> and meta description for the 16 highest-value live pages.
// One primary keyword per URL, so pages do not compete with each other.
// These replace ONLY the title and description; the page body is unchanged.
// Titles carry no price or turnaround time, so they cannot go out of date or contradict
// the page (QXL decision: prices confirmed on request; PCR reports in 4–5 days).
// Usage: in each page's generateMetadata(), spread META_OVERRIDES[path] over the existing metadata.

export const META_OVERRIDES: Record<string, { primaryKeyword: string; title: string; description: string }> = {
  "/sexual-health": {
    primaryKeyword: "std test bangalore",
    title: "Confidential STD & HIV Testing in Bangalore | QXL",
    description:
      "Private STI and HIV testing in Bengaluru: PCR tests run in our own lab, consent and counselling before HIV tests, discreet home collection, adults only.",
  },
  "/tests/hiv-test-bangalore": {
    primaryKeyword: "hiv test bangalore",
    title: "HIV Test in Bangalore | 4th Gen Ag/Ab, Confidential | QXL",
    description:
      "Confidential 4th Generation HIV-1/2 antigen and antibody test in Bengaluru. Doctor pre-test counselling, NABL-accredited lab, discreet home collection.",
  },
  "/tests/hiv-4th-generation-test": {
    primaryKeyword: "hiv 4th generation test",
    title: "HIV 4th Generation Test (p24 + Antibody) in Bangalore | QXL",
    description:
      "HIV 1/2 antigen and antibody test with written consent and pre-test counselling by a QXL doctor. Window period, price and report time. Adults only.",
  },
  "/health-hub/hiv-test-window-period": {
    primaryKeyword: "hiv window period",
    title: "HIV Window Period: When Is an HIV Test Conclusive? | QXL",
    description:
      "HIV test window periods explained: PCR from about 10 days, 4th Gen test conclusive at 45 days, 90 days after PEP. Free calculator, from QXL doctors.",
  },
  "/sexual-health/sti-testing-window-periods": {
    primaryKeyword: "how soon after sex std test",
    title: "How Soon After Sex Can You Test for STDs? | QXL",
    description:
      "When chlamydia, gonorrhoea, syphilis, HIV, hepatitis B and C tests become reliable after exposure, and when to retest. From the doctors at QXL Diagnostics.",
  },
  "/health-hub/after-unprotected-sex": {
    primaryKeyword: "unprotected sex what to do",
    title: "Had Unprotected Sex? What to Do and When to Test | QXL",
    description:
      "The first 72 hours, PEP, and the STI and HIV testing timeline after unprotected sex, explained by QXL doctors. Confidential testing in Bengaluru.",
  },
  "/sexual-health/condom-break-sti-testing": {
    primaryKeyword: "condom broke what to do",
    title: "Condom Broke? What to Do and When to Get Tested | QXL",
    description:
      "Condom burst or slipped? PEP within 72 hours, emergency contraception, and which STI tests to take and when. From the doctors at QXL Diagnostics.",
  },
  "/sexual-health/hiv-pep-prep-testing": {
    primaryKeyword: "pep bangalore",
    title: "HIV PEP & PrEP in Bangalore: Tests Before and After | QXL",
    description:
      "PEP must start within 72 hours. The tests needed before, during and after HIV PEP and PrEP, with follow-up timing. Confidential testing in Bengaluru.",
  },
  "/sexual-health/confidential-sti-testing-bangalore": {
    primaryKeyword: "confidential std test bangalore",
    title: "Confidential STD & HIV Test in Bangalore | QXL",
    description:
      "Private STD and HIV testing in Bengaluru: barcoded samples, discreet collection, reports only to you. Adults 18+. NABL-accredited QXL Diagnostics.",
  },
  "/sexual-health/sti-home-sample-collection": {
    primaryKeyword: "std test at home bangalore",
    title: "STD Test at Home in Bangalore | Discreet Collection | QXL",
    description:
      "Book a discreet STD/STI test at home in Bengaluru. Trained phlebotomists, unmarked packaging, sealed tubes and private reports. From the doctors at QXL Diagnostics.",
  },
  "/sexual-health/sti-test-cost-bangalore": {
    primaryKeyword: "std test cost bangalore",
    title: "STD Test Cost in Bangalore | HIV & STI Panel Prices | QXL",
    description:
      "What STD, HIV and STI panel tests cost in Bengaluru and what each package includes. Call or WhatsApp QXL for confirmed current prices.",
  },
  "/tests/std-sti-panel": {
    primaryKeyword: "full std panel test",
    title: "Full STD Panel Test in Bangalore | Complete STI Screen | QXL",
    description:
      "Compare QXL's STD/STI panels, from blood-borne screening to complete panels with in-house PCR. Confidential testing and home collection in Bengaluru.",
  },
  "/tests/vdrl-rpr-test": {
    primaryKeyword: "vdrl test",
    title: "VDRL / RPR Test in Bangalore | Syphilis Screening | QXL",
    description:
      "VDRL/RPR syphilis test with TPHA confirmation in Bengaluru. What reactive results and titres mean, and when to retest. From the doctors at QXL Diagnostics.",
  },
  "/tests/chlamydia-gonorrhea-pcr": {
    primaryKeyword: "chlamydia test bangalore",
    title: "Chlamydia & Gonorrhoea PCR Test in Bangalore | QXL",
    description:
      "Chlamydia and gonorrhoea PCR (NAAT) run in QXL's own lab. Urine or swab sample, discreet home collection, price and report time. Adults only.",
  },
  "/tests/hsv-herpes-test": {
    primaryKeyword: "herpes test bangalore",
    title: "Herpes Test (HSV-1 & HSV-2) in Bangalore | QXL",
    description:
      "HSV PCR swab of a sore or HSV-1/2 IgG blood test: which herpes test to choose and when it is accurate. In-house PCR at QXL Diagnostics, Bengaluru.",
  },
  "/sexual-health/hiv-symptoms-and-anxiety": {
    primaryKeyword: "hiv symptoms in men",
    title: "Early HIV Symptoms and HIV Anxiety: When to Test | QXL",
    description:
      "Early HIV symptoms in men and women, why symptoms cannot diagnose HIV, and how a correctly timed test ends the worry. From the doctors at QXL Diagnostics.",
  },
};
