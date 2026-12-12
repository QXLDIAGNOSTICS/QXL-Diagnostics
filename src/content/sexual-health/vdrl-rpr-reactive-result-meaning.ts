import type { ArticleContent } from "./types";

export const vdrlRprReactiveResult: ArticleContent = {
  path: "/sexual-health/vdrl-rpr-reactive-result-meaning",
  metaTitle: "VDRL / RPR Reactive Meaning | Titre 1:2, 1:8 Explained | QXL",
  metaDescription:
    "What a reactive VDRL or RPR and its titre (1:2, 1:8, 1:32) mean, how TPHA confirms syphilis, and false positives. From the doctors at QXL Diagnostics.",
  h1: "VDRL or RPR Reactive: Understanding Your Syphilis Result",
  eyebrow: "Clinical Consultation & Results",
  answer:
    "A reactive VDRL or RPR means antibodies linked to syphilis were found, but these tests can also react for other reasons. A treponemal test such as TPHA confirms whether syphilis is the cause. The titre, for example 1:2 or 1:32, shows how much antibody is present, and doctors use it to judge activity and response to treatment.",
  breadcrumb: [
    { name: "Sexual Health Hub", path: "/sexual-health" },
    { name: "Understanding STI Test Results", path: "/sexual-health/understanding-sti-test-results" },
    { name: "VDRL / RPR Reactive Meaning", path: "/sexual-health/vdrl-rpr-reactive-result-meaning" },
  ],
  datePublished: "2026-12-04",
  sections: [
    {
      id: "two-test-types",
      heading: "Syphilis is tested with two kinds of blood test",
      paragraphs: [
        "QXL's syphilis test pairs a quantitative RPR with TPHA, because each kind of test answers a different question: one shows activity, the other confirms the cause.",
      ],
      bullets: [
        "Non-treponemal tests (VDRL, RPR) measure antibodies that rise with active infection and fall after treatment. They are reported with a titre and used to follow treatment.",
        "Treponemal tests (TPHA) detect antibodies against the syphilis bacterium itself. They confirm infection and usually stay positive for life, even after cure.",
      ],
    },
    {
      id: "combinations",
      heading: "How to read the RPR and TPHA results together",
      table: {
        caption: "RPR/VDRL and TPHA result combinations",
        head: ["RPR / VDRL", "TPHA", "Most likely meaning", "Usual next step"],
        rows: [
          ["Reactive", "Reactive", "Current or recent syphilis, or past syphilis with antibodies still present", "Doctor review for treatment; the titre is the baseline for follow-up"],
          ["Reactive", "Non-reactive", "Most often a biological false positive", "Doctor review; a repeat test may be advised"],
          ["Non-reactive", "Reactive", "Usually past, treated syphilis; less often very early or late infection", "Clinical review; repeat in a few weeks if the exposure was recent"],
          ["Non-reactive", "Non-reactive", "No evidence of syphilis", "If the exposure was recent, repeat at 90 days"],
        ],
      },
    },
    {
      id: "titre",
      heading: "What the titre (1:1, 1:2, 1:8, 1:32) means",
      paragraphs: [
        "The titre is the highest dilution of your serum that still reacts. 1:32 means the sample still reacted after dilution 32 times, so a higher second number means more antibody.",
        "Low titres (1:1, 1:2) are more often false positives or old, treated infection, but not always. Only a doctor can decide, together with the TPHA result and your history.",
      ],
      bullets: [
        "A fourfold change, for example 1:32 falling to 1:8, is considered significant. A single-step change is not.",
        "After treatment, the titre should fall at least fourfold within about 3 months. Follow-up is usually at 3, 6 and 12 months, or as your doctor advises.",
        "Some people keep a low, stable titre for life after successful treatment (a “serofast” state). This is not a sign of treatment failure on its own.",
        "A titre that does not fall, or rises again, can mean treatment failure or re-infection, and needs review.",
      ],
    },
    {
      id: "false-positive",
      heading: "Why VDRL or RPR can be reactive without syphilis",
      paragraphs: [
        "VDRL and RPR detect antibodies that are not unique to syphilis. A reactive result with a non-reactive TPHA is called a biological false positive. Recognised causes include:",
      ],
      bullets: [
        "Pregnancy",
        "Autoimmune conditions such as lupus",
        "Chronic infections, including hepatitis C",
        "Recent viral infections or vaccinations",
        "Older age and injecting drug use",
      ],
      note:
        "The opposite can also happen. When antibody levels are very high, the test can look falsely non-reactive (the prozone effect). If syphilis is strongly suspected, the laboratory retests a diluted sample.",
    },
    {
      id: "pregnancy",
      heading: "If you are pregnant",
      paragraphs: [
        "Syphilis can pass to the baby, so any reactive result in pregnancy needs prompt review by your obstetrician. Treatment during pregnancy protects the baby.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is VDRL 1:2 dangerous?",
      a: "A 1:2 titre is a low level. It may be a false positive, old treated syphilis or early infection. It is interpreted together with the TPHA result and your history, so ask a doctor to review it before worrying.",
    },
    {
      q: "Can VDRL or RPR be positive without syphilis?",
      a: "Yes. Pregnancy, autoimmune disease, hepatitis C and other infections can cause a biological false positive. A non-reactive TPHA usually points to this.",
    },
    {
      q: "Will TPHA become negative after treatment?",
      a: "Usually not. TPHA tends to stay positive for life after syphilis, so it is not used to check cure. The RPR or VDRL titre is used for follow-up instead.",
    },
    {
      q: "When should I repeat the test after treatment?",
      a: "Usually at 3, 6 and 12 months, or as your doctor advises. The titre should fall at least fourfold within about 3 months of treatment.",
    },
    {
      q: "Should my partner be tested?",
      a: "Yes. If syphilis is confirmed, sexual partners should be tested and treated as advised by a doctor to prevent re-infection.",
    },
  ],
  related: [
    { label: "Syphilis RPR & TPHA Testing", href: "/sexual-health/syphilis-rpr-tpha-testing" },
    { label: "VDRL / RPR Test", href: "/tests/vdrl-rpr-test" },
    { label: "Syphilis Test", href: "/tests/syphilis-test" },
    { label: "Understanding STI Test Results", href: "/sexual-health/understanding-sti-test-results" },
    { label: "Pregnancy and STI Testing", href: "/sexual-health/pregnancy-and-sti-testing" },
    { label: "STI Testing After Antibiotics", href: "/sexual-health/sti-testing-after-antibiotics" },
  ],
};
