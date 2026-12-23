import type { SeoLandingData } from "../types";
import { catalogueItem, priceWithMrp } from "../cataloguePrice";

export const vitaminDTest: SeoLandingData = {
  slug: "/vitamin-d-test",
  breadcrumbLabel: "Vitamin D Test",
  pageType: "test",
  medicalTestName: "Vitamin D (25-OH) Test",
  heroBadge: "25-OH Vitamin D Assay | No Fasting | Home Collection",
  h1Lead: "Vitamin D Test in Bangalore —",
  h1Highlight: "The Deficiency Behind Tiredness, Bone Pain & Low Immunity",
  heroIntro:
    "Despite year-round sunshine, most urban Indians are vitamin D deficient — desk jobs, sunscreen and indoor living see to that. The 25-OH Vitamin D blood test at QXL Diagnostics measures your true status, with home collection across Bengaluru.",
  aiOverviewTitle: "What does the vitamin D test measure?",
  aiOverview:
    "The test measures serum 25-hydroxyvitamin D (25-OH D), the stable storage form reflecting your real vitamin D status. Levels below 20 ng/mL indicate deficiency, 20–30 ng/mL insufficiency, and above 30 ng/mL sufficiency for bone health. QXL Diagnostics tests on calibrated immunoassay platforms at its NABL Accredited Bengaluru laboratory with home collection (free above ₹1,000).",
  aiOverviewPoints: [
    "Gold-Standard 25-OH D Assay",
    "No Fasting Required",
    "Same-Day Digital Report",
    "Retest Guidance After Supplementation",
  ],
  highlights: [
    {
      icon: "sun",
      title: "Urban Deficiency Is the Norm",
      desc: "Studies consistently find large majorities of Indian urban adults deficient — Bangalore's indoor work culture makes it near-universal.",
    },
    {
      icon: "activity",
      title: "Beyond Bones",
      desc: "Vitamin D receptors exist across immune, muscle and metabolic tissue — deficiency links to fatigue, body pain and frequent infections.",
    },
    {
      icon: "home",
      title: "Test From Home",
      desc: "One small blood draw at your doorstep; combine with B12 and thyroid for a complete fatigue workup.",
    },
    {
      icon: "fileText",
      title: "Doctor-Usable Reporting",
      desc: "Clear numeric values with deficiency grading so supplementation doses can be planned properly by your doctor.",
    },
  ],
  sections: [
    {
      heading: "Why Almost Everyone in Bangalore Should Know Their Level",
      paragraphs: [
        "Vitamin D is made when skin meets UVB sunlight — a process that fails spectacularly in modern urban life. Office workers see the sun through glass (which blocks UVB); commutes happen before and after useful sunlight hours; pollution scatters UVB; and cultural clothing plus diligent sunscreen further reduce synthesis. The predictable result: deficiency rates that routinely exceed 70–80% in Indian city studies.",
        "The consequences reach far beyond the classic rickets of medical textbooks. Chronic deficiency contributes to bone loss (osteoporosis risk), diffuse muscle and bone aches, proximal muscle weakness, impaired immunity, and is repeatedly associated with fatigue and low mood. Because symptoms are vague, testing — not guessing — is the only way to know.",
      ],
    },
    {
      heading: "Who Should Test?",
      paragraphs: [
        "We recommend testing if you have persistent tiredness, generalised body or bone pain, frequent infections, hair fall, low mood, or if you belong to high-risk groups: office professionals with minimal sun exposure, women (especially during and after pregnancy), senior citizens, people with obesity, diabetics, and anyone with malabsorption conditions. Athletes monitoring performance and recovery also benefit from baseline levels.",
      ],
    },
    {
      heading: "Understanding Your Result",
      paragraphs: ["Standard interpretation bands for serum 25-OH Vitamin D:"],
      bullets: [
        "Below 12 ng/mL — severe deficiency; active bone disease risk, needs medical management",
        "12–20 ng/mL — deficiency; supervised supplementation typically required",
        "20–30 ng/mL — insufficiency; moderate supplementation and sensible sun exposure",
        "Above 30 ng/mL — sufficient for bone health in most people",
        "Very high levels (>100 ng/mL) — possible toxicity from over-supplementation; stop and consult your doctor",
      ],
    },
    {
      heading: "After the Test — Fixing Deficiency Properly",
      paragraphs: [
        "Correction isn't just about popping any supplement: doctors often prescribe loading regimens followed by weekly maintenance doses, with retesting after roughly three months to confirm the level has actually risen. Taking vitamin D with a meal containing fat improves absorption significantly. Our reports give your doctor clean numbers to build this plan on — and our team can guide when to retest.",
      ],
    },
  ],
  featureGroup: {
    title: "Symptoms & Situations That Warrant Testing",
    items: [
      {
        title: "Persistent Fatigue",
        desc: "Unexplained tiredness despite adequate sleep is one of the most common presentations of deficiency we see.",
      },
      {
        title: "Body & Back Pain",
        desc: "Diffuse aches misattributed to 'age' or posture frequently improve after deficiency correction.",
      },
      {
        title: "Frequent Infections",
        desc: "Recurrent respiratory infections have been linked to low vitamin D status in multiple studies.",
      },
      {
        title: "Hair Fall",
        desc: "Often multifactorial — but vitamin D status is part of every sensible hair-loss workup alongside thyroid and iron.",
      },
      {
        title: "Pregnancy & Postpartum",
        desc: "Maternal deficiency affects both mother's bones and baby's development; testing is standard in good antenatal care.",
      },
      {
        title: "Seniors & Diabetics",
        desc: "Ageing skin synthesises less vitamin D; deficiency worsens diabetic bone and immunity outcomes.",
      },
    ],
  },
  steps: [
    { title: "Book Your Slot", desc: "Online or WhatsApp +91 9964 639 639 — no fasting needed." },
    { title: "Home Blood Draw", desc: "Trained phlebotomy specialist collects a small sample at your convenience." },
    { title: "Calibrated Assay", desc: "25-OH D measured on validated immunoassay platforms under NABL quality control." },
    { title: "Report + Retest Plan", desc: "Same-day digital report with deficiency grading and retest timing guidance." },
  ],
  faqs: [
    {
      q: "What is the vitamin D test price in Bangalore?",
      a: `At QXL Diagnostics, a Vitamin D3 (25-OH Hydroxy) test in Bangalore costs ${priceWithMrp("vitamin-d")}, including same-day digital report and home sample collection. Better value comes from pairing it with Vitamin B12 or full body checkups.`,
    },
    {
      q: "Is fasting required for a vitamin D test?",
      a: "No fasting is needed. However, taking the sample after a meal containing some fat may slightly improve consistency since vitamin D is fat-soluble — either way, results remain clinically reliable.",
    },
    {
      q: "What is a normal vitamin D level?",
      a: "Levels above 30 ng/mL are considered sufficient for bone health. 20–30 ng/mL indicates insufficiency, and below 20 ng/mL is deficient, requiring doctor-guided supplementation. Below 12 ng/mL is severe deficiency needing prompt treatment.",
    },
    {
      q: "Can I get enough vitamin D from sunlight alone?",
      a: "In principle yes, but practically difficult in urban India — glass blocks UVB, working hours coincide with weak sun, and sunscreen/clothing reduce synthesis further. Most urban professionals need supplementation, which is why testing first prevents both deficiency and blind overdosing.",
    },
    {
      q: "How long does it take to correct vitamin D deficiency?",
      a: "With proper doctor-prescribed loading and maintenance doses, levels typically normalise within 8–12 weeks. Retesting around three months confirms correction before switching to maintenance.",
    },
    {
      q: "Can too much vitamin D be harmful?",
      a: "Yes. Excessive supplementation can push levels above 100 ng/mL causing hypercalcaemia — nausea, kidney stones and worse. This is exactly why test-guided dosing beats megadose guessing.",
    },
  ],
  relatedLinks: [
    { label: "Vitamin B12 Test", href: "/vitamin-b12", desc: "The other great urban deficiency" },
    { label: "CBC Test", href: "/cbc-test-bangalore", desc: "Rule out anaemia in fatigue workups" },
    { label: "Thyroid Test", href: "/thyroid-profile", desc: "Overlapping fatigue & body-pain causes" },
    { label: "Full Body Checkup", href: "/full-body-checkup-bangalore", desc: "Panels including vitamin D" },
    { label: "Calcium & Bone Health", href: "/blood-test-bangalore", desc: "Related bone metabolism tests" },
    { label: "Book a Test", href: "/book", desc: "Check your level today" },
  ],
};
