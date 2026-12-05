import type { ArticleContent } from "./types";

export const hivReactiveResult: ArticleContent = {
  path: "/sexual-health/hiv-reactive-result-meaning",
  metaTitle: "HIV Reactive Result Meaning | What Happens Next | QXL",
  metaDescription:
    "HIV reactive, non-reactive and indeterminate results explained by QXL doctors: why a reactive screen is not a diagnosis and how it is confirmed.",
  h1: "HIV Reactive Result: What It Means and What Happens Next",
  eyebrow: "Clinical Consultation & Results",
  answer:
    "A “reactive” HIV screening result means the test picked up HIV antigen or antibodies in your sample. It is not yet a diagnosis. In India, HIV is diagnosed only after confirmatory testing that follows the national (NACO) testing strategy. Speak to our doctor before drawing any conclusion: false-reactive screening results do happen, and your result stays confidential.",
  breadcrumb: [
    { name: "Sexual Health Hub", path: "/sexual-health" },
    { name: "Understanding STI Test Results", path: "/sexual-health/understanding-sti-test-results" },
    { name: "HIV Reactive Result Meaning", path: "/sexual-health/hiv-reactive-result-meaning" },
  ],
  datePublished: "2026-12-04",
  sections: [
    {
      id: "result-types",
      heading: "Non-reactive, reactive and indeterminate: the three HIV results",
      paragraphs: [
        "Our HIV 4th Gen Duo test looks for two things at once: the HIV-1 p24 antigen, which appears early, and antibodies to HIV-1 and HIV-2. The antigen was added to screening tests to pick up infection during the window period, before antibodies form.",
      ],
      table: {
        caption: "HIV screening results and next steps",
        head: ["Result on report", "What it means", "What to do next"],
        rows: [
          [
            "Non-reactive",
            "No HIV antigen or antibody was detected in this sample.",
            "Reliable if the test was done 45 days or more after the exposure (venous 4th Gen test, no PEP). If you took PEP or PrEP, or your doctor advises it, repeat at 90 days.",
          ],
          [
            "Reactive",
            "The screening test detected something that may be HIV. Screening tests are made very sensitive, so this needs confirmation.",
            "Our doctor will call you. Confirmatory testing is done before any diagnosis is made.",
          ],
          [
            "Indeterminate / equivocal",
            "The result is in a grey zone. It can occur very early in infection or because of cross-reacting antibodies.",
            "Repeat testing in 2–4 weeks, or an HIV-1 RNA (viral) test if your doctor advises it.",
          ],
        ],
      },
    },
    {
      id: "false-reactive",
      heading: "Why a screening test can be falsely reactive",
      paragraphs: [
        "HIV screening tests are designed to miss as few infections as possible. The trade-off is that a small number of people without HIV test reactive. This is more likely when the chance of infection was low to begin with.",
      ],
      bullets: [
        "Antibodies from other conditions, such as autoimmune disease, can cross-react with the test.",
        "Pregnancy, a recent vaccination or another recent infection can occasionally cause a reactive screen.",
        "A result just above the cut-off value is more often false-reactive than a strongly reactive one.",
        "A sample mix-up is rare but possible, which is why a fresh sample is used for confirmation.",
      ],
    },
    {
      id: "confirmation",
      heading: "How a reactive result is confirmed",
      paragraphs: [
        "A single reactive screening test is never reported to you as “HIV positive”. Confirmation follows the national testing strategy set by NACO, using further tests built on different principles or antigens, and a fresh sample where needed.",
        "If the screening result is indeterminate, or infection is suspected very soon after exposure, an HIV-1 RNA test can detect the virus itself before antibodies form.",
      ],
      note:
        "Under the HIV and AIDS (Prevention and Control) Act, 2017, HIV testing needs your informed consent, with counselling before and after the test, and your HIV status cannot be disclosed without your consent.",
    },
    {
      id: "at-qxl",
      heading: "What happens at QXL if your screen is reactive",
      bullets: [
        "Before any HIV test, you sign an informed-consent form and a QXL doctor gives you pre-test counselling.",
        "If your screen is reactive, a QXL doctor calls you personally before the report is released. The result is never sent by SMS.",
        "You are referred to a government ICTC (Integrated Counselling and Testing Centre) for post-test counselling and confirmatory testing under the NACO strategy.",
        "If HIV is confirmed, the ICTC links you to an ART centre, where treatment is free under the national programme.",
      ],
    },
    {
      id: "if-confirmed",
      heading: "If HIV is confirmed",
      paragraphs: [
        "HIV today is a manageable long-term condition. People who start treatment early and take it regularly can expect a long, healthy life. When treatment keeps the viral load undetectable, HIV is not passed on sexually.",
        "Partners can be tested confidentially, and your rights at work, in healthcare and in insurance are protected by the 2017 Act.",
      ],
    },
  ],
  faqs: [
    {
      q: "Does an HIV reactive result mean I have HIV?",
      a: "Not necessarily. Reactive means the screening test detected something that may be HIV. A diagnosis is made only after confirmatory testing that follows the NACO testing strategy, done at a government ICTC with post-test counselling. Our doctor will call you and guide you there.",
    },
    {
      q: "Can a 4th generation HIV test be falsely reactive?",
      a: "Yes, occasionally. Cross-reacting antibodies, pregnancy, recent vaccination or other infections can cause a false-reactive screen. That is why every reactive screen is confirmed before diagnosis.",
    },
    {
      q: "What does HIV non-reactive mean?",
      a: "No HIV antigen or antibody was found. On a venous 4th Gen test done 45 days or more after the exposure, without PEP, this is a reliable negative. After PEP or PrEP, repeat at 90 days.",
    },
    {
      q: "Will my family or employer be told about my HIV result?",
      a: "No. The HIV and AIDS (Prevention and Control) Act, 2017 prohibits disclosing your HIV status without your informed consent. QXL shares results only with you.",
    },
    {
      q: "Where can I get treatment if HIV is confirmed?",
      a: "Government ART centres across Karnataka provide HIV treatment free of cost under the national programme. The ICTC that confirms the result links you to the nearest ART centre.",
    },
  ],
  related: [
    { label: "HIV 4th Generation Test", href: "/tests/hiv-4th-generation-test" },
    { label: "HIV Testing After Exposure", href: "/sexual-health/hiv-testing-after-exposure" },
    { label: "HIV Test Window Period", href: "/health-hub/hiv-test-window-period" },
    { label: "Understanding STI Test Results", href: "/sexual-health/understanding-sti-test-results" },
    { label: "HIV Symptoms & Anxiety", href: "/sexual-health/hiv-symptoms-and-anxiety" },
    { label: "Confidential STI Testing in Bangalore", href: "/sexual-health/confidential-sti-testing-bangalore" },
  ],
};
