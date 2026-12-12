import type { ArticleContent } from "./types";

export const hbsagPositiveResult: ArticleContent = {
  path: "/sexual-health/hbsag-positive-result-meaning",
  metaTitle: "HBsAg Positive Meaning | Hepatitis B Result Explained | QXL",
  metaDescription:
    "What HBsAg positive means, how to read the hepatitis B triple panel (HBsAg, anti-HBc, anti-HBs) and what to do next. From the doctors at QXL Diagnostics.",
  h1: "HBsAg Positive: What Your Hepatitis B Result Means",
  eyebrow: "Clinical Consultation & Results",
  answer:
    "A positive (reactive) HBsAg means hepatitis B virus is present in your blood now. On its own it does not show whether the infection is new or long-standing. Anti-HBc and anti-HBs, and if advised HBV DNA and liver tests, show the stage. A doctor then decides whether treatment is needed. Most people with hepatitis B lead normal lives with regular monitoring.",
  breadcrumb: [
    { name: "Sexual Health Hub", path: "/sexual-health" },
    { name: "Understanding STI Test Results", path: "/sexual-health/understanding-sti-test-results" },
    { name: "HBsAg Positive Meaning", path: "/sexual-health/hbsag-positive-result-meaning" },
  ],
  datePublished: "2026-12-04",
  sections: [
    {
      id: "triple-panel",
      heading: "Reading the hepatitis B triple panel",
      paragraphs: [
        "QXL's Hepatitis B Triple Panel measures three markers together. Read as a set, they show whether you have hepatitis B now, had it in the past, or are protected by vaccination.",
      ],
      table: {
        caption: "Hepatitis B triple panel interpretation",
        head: ["HBsAg", "Total anti-HBc", "Anti-HBs", "Usual meaning"],
        rows: [
          ["Negative", "Negative", "Negative", "Never infected and not immune: vaccination is advised"],
          ["Negative", "Negative", "Positive", "Immune through vaccination"],
          ["Negative", "Positive", "Positive", "Immune after a past infection that has cleared"],
          ["Positive", "Positive", "Negative", "Current infection, either recent (acute) or long-standing (chronic)"],
          ["Negative", "Positive", "Negative", "Unclear: past infection, a false-positive anti-HBc, or low-level infection; needs doctor review"],
        ],
      },
      note:
        "Hepatitis B is called chronic when HBsAg stays positive for more than 6 months. A repeat HBsAg test after 6 months is how this is decided.",
    },
    {
      id: "next-tests",
      heading: "Tests your doctor may advise next",
      bullets: [
        "HBeAg and anti-HBe, which show how actively the virus is multiplying",
        "HBV DNA (viral load), which guides treatment decisions",
        "Liver function tests (ALT/AST) and, if advised, a liver scan or elastography",
        "Hepatitis C and HIV tests, because these infections spread in similar ways",
        "IgM anti-HBc, if a recent infection is suspected",
      ],
      paragraphs: [
        "A gastroenterologist or hepatologist uses these results to decide whether you need antiviral treatment or only regular monitoring.",
      ],
    },
    {
      id: "protect-others",
      heading: "Protecting your partner and family",
      bullets: [
        "Hepatitis B spreads through sex, blood and from mother to baby at birth. It does not spread through food, sharing utensils, hugging or casual contact.",
        "Sexual partners and household members should be tested and vaccinated if they are not immune. Use condoms until your partner is protected.",
        "Do not share razors, toothbrushes or needles.",
        "In pregnancy, the baby receives hepatitis B vaccine and immunoglobulin soon after birth, which greatly reduces the risk of infection.",
      ],
    },
    {
      id: "living-with-hbv",
      heading: "Living with hepatitis B",
      paragraphs: [
        "Most adults infected recently clear the virus on their own. Chronic hepatitis B is usually controlled well with monitoring and, when needed, antiviral medicine. Avoiding alcohol and attending regular check-ups protect the liver over the long term.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is HBsAg positive curable?",
      a: "Most adults with a recent (acute) infection clear the virus naturally. Chronic hepatitis B is rarely cured completely, but it is usually well controlled with monitoring and, when needed, antiviral treatment.",
    },
    {
      q: "Can I marry and have children if I am HBsAg positive?",
      a: "Yes. Your partner should be tested and vaccinated, and in pregnancy the baby receives vaccine and immunoglobulin at birth. Discuss this with your doctor.",
    },
    {
      q: "Is hepatitis B sexually transmitted?",
      a: "Yes. Hepatitis B spreads through sex, through blood (shared needles, razors) and from mother to baby. It does not spread through food or casual contact.",
    },
    {
      q: "Can an HBsAg test be falsely positive?",
      a: "Rarely. A weakly reactive result is checked by repeat or confirmatory testing, and read together with anti-HBc and other markers.",
    },
    {
      q: "Do I need to repeat the HBsAg test?",
      a: "Usually yes. A repeat test after 6 months shows whether the infection has cleared or become chronic. Your doctor will advise the timing.",
    },
  ],
  related: [
    { label: "Hepatitis B Triple Panel", href: "/sexual-health/hepatitis-b-triple-panel" },
    { label: "Hepatitis C Testing", href: "/sexual-health/hepatitis-c-testing" },
    { label: "Understanding STI Test Results", href: "/sexual-health/understanding-sti-test-results" },
    { label: "Pregnancy and STI Testing", href: "/sexual-health/pregnancy-and-sti-testing" },
    { label: "Couples STI Screening", href: "/sexual-health/couples-sti-screening" },
    { label: "Gastroenterology", href: "/specialities/gastroenterology" },
  ],
};
