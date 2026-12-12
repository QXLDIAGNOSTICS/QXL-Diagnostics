import type { ArticleContent } from "./types";
import { REVIEWERS } from "@/lib/sexual-health/reviewers";

const r = REVIEWERS;

export const medicalReviewPanel: ArticleContent = {
  path: "/sexual-health/medical-review-panel",
  metaTitle: "Sexual Health Medical Review Panel | QXL Diagnostics",
  metaDescription:
    "Who reviews and approves QXL's sexual-health and STI content, the references we use, our confidentiality and consent rules, and how to report a correction.",
  h1: "How QXL Doctors Review Our Sexual Health Content",
  eyebrow: "Editorial & Clinical Governance",
  answer:
    "Every sexual-health page on qxldiagnostics.com has a named QXL doctor as its clinical lead. When that doctor has reviewed the page and Dr. Shantakumar Muruda, MD (Medical Biochemistry), Founder & CEO, has approved it, the page says \"Medically reviewed by\" with the doctor's name and the date. Content follows Koneman's Diagnostic Microbiology (7th edition), CDC STI guidelines and NACO national guidance. Reviewed pages are re-reviewed at least once a year.",
  breadcrumb: [
    { name: "Sexual Health Hub", path: "/sexual-health" },
    { name: "Medical Review Panel", path: "/sexual-health/medical-review-panel" },
  ],
  datePublished: "2026-12-04",
  sections: [
    {
      id: "panel",
      heading: "Our clinical review panel",
      table: {
        caption: "QXL sexual-health clinical review panel",
        head: ["Doctor", "Qualification and role", "Reviews and approves"],
        rows: [
          r["ajitha-pillai"],
          r["naveen-kumar-n"],
          r["suhas-b-n"],
          r["pritilata-rout"],
          r["shantakumar-muruda"],
        ].map((d) => [d.name, `${d.qualification}, ${d.role}`, d.reviews]),
      },
    },
    {
      id: "process",
      heading: "How a page is reviewed",
      bullets: [
        "A writer drafts the page from the reference texts below, in plain language.",
        "The specialty reviewer checks every medical statement: tests, samples, window periods, result meanings and next steps.",
        "Dr. Shantakumar Muruda gives final approval, and a signed review record (reviewer, page, date) is kept on file.",
        "The page then shows the reviewer, the approver and the review date. Until then it shows only its clinical lead. It is re-reviewed at least every 12 months, or sooner when guidelines or our test methods change.",
      ],
    },
    {
      id: "references",
      heading: "References we use",
      bullets: [
        "Procop GW, Church DL, Hall GS, Janda WM, Koneman EW, Schreckenberger PC, Woods GL. Koneman's Color Atlas and Textbook of Diagnostic Microbiology, 7th edition. Wolters Kluwer, 2017.",
        "CDC Sexually Transmitted Infections Treatment Guidelines (cdc.gov/std/treatment-guidelines).",
        "National AIDS & STD Control Programme guidance, NACO, Government of India (naco.gov.in).",
        "The HIV and AIDS (Prevention and Control) Act, 2017.",
      ],
    },
    {
      id: "testing-policy",
      heading: "Our testing and confidentiality policy",
      bullets: [
        "Sexual-health testing is available only for people aged 18 and above.",
        "Bookings are made in the patient's own name. All information is kept strictly confidential, and samples can be barcoded so your name does not appear on lab paperwork.",
        "Before an HIV test, the patient signs an informed-consent form and a QXL doctor gives pre-test counselling. Post-test counselling and confirmation of a reactive result are done at a government ICTC, as national guidelines require.",
        "Results are shared only with the patient, never by SMS, and never with employers, insurers or family without written consent.",
        "Prices are confirmed by QXL on request.",
      ],
    },
    {
      id: "corrections",
      heading: "Report a correction",
      paragraphs: [
        "If you think something on our sexual-health pages is inaccurate or out of date, email info@qxldiagnostics.com with the page link. A member of the review panel will check it.",
      ],
    },
  ],
  faqs: [
    {
      q: "Who reviews QXL's sexual health information?",
      a: "Specialty doctors at QXL: Dr. Ajitha Pillai (Microbiology), Dr. Naveen Kumar N and Dr. Suhas B N (Pathology) and Dr. Pritilata Rout (Histopathology). Final approval is given by Dr. Shantakumar Muruda, MD (Medical Biochemistry).",
    },
    {
      q: "How often is the content updated?",
      a: "At least once a year, and sooner when guidelines or our test methods change. Each page shows its review date.",
    },
    {
      q: "Can someone under 18 get tested at QXL?",
      a: "No. QXL offers sexual-health testing only to people aged 18 and above.",
    },
  ],
  related: [
    { label: "Sexual Health Hub", href: "/sexual-health" },
    { label: "Confidential STI Testing in Bangalore", href: "/sexual-health/confidential-sti-testing-bangalore" },
    { label: "Our Doctors", href: "/team" },
    { label: "Quality & Accreditation", href: "/quality-accreditation" },
  ],
};
