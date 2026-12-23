import type { SeoLandingData } from "../types";
import { catalogueItem, priceWithMrp } from "../cataloguePrice";

export const vitaminB12Test: SeoLandingData = {
  slug: "/vitamin-b12-test",
  breadcrumbLabel: "Vitamin B12 Test",
  pageType: "test",
  medicalTestName: "Vitamin B12 Test",
  heroBadge: "Serum B12 Assay | Vegetarian? Test Annually | Home Collection",
  h1Lead: "Vitamin B12 Test in Bangalore —",
  h1Highlight: "Essential for Nerves, Blood & Brain Fog",
  heroIntro:
    "Tingling hands, constant tiredness, poor memory, mood dips — vitamin B12 deficiency causes all of them, and India's largely vegetarian diet makes it extremely common. Get a precise serum B12 test at QXL Diagnostics with home collection (free above ₹1,000) across Bengaluru.",
  aiOverviewTitle: "What does the B12 test show?",
  aiOverview:
    "The serum Vitamin B12 test measures cobalamin levels supporting red blood cell formation, DNA synthesis and the myelin sheath protecting nerves. Levels below ~200 pg/mL indicate deficiency; 200–300 pg/mL is borderline and may need confirmatory tests. QXL Diagnostics performs the assay at its NABL Accredited Bengaluru laboratory with same-day reporting and home collection.",
  aiOverviewPoints: [
    "Detects Deficiency Before Nerve Damage",
    "Critical for Vegetarians & Seniors",
    "No Fasting Required",
    "Same-Day Digital Report",
  ],
  highlights: [
    {
      icon: "brain",
      title: "Nerve Protection",
      desc: "B12 maintains myelin — the insulation around nerves. Untreated deficiency can cause lasting neurological damage.",
    },
    {
      icon: "droplet",
      title: "Healthy Blood Formation",
      desc: "B12 deficiency causes megaloblastic anaemia — large, dysfunctional red cells producing profound fatigue.",
    },
    {
      icon: "apple",
      title: "Vegetarian Risk Reality",
      desc: "B12 comes almost exclusively from animal foods — vegetarians and vegans in Bangalore should test at least annually.",
    },
    {
      icon: "fileText",
      title: "Borderline Clarity",
      desc: "Grey-zone results are flagged for homocysteine/methylmalonic acid follow-up rather than left ambiguous.",
    },
  ],
  sections: [
    {
      heading: "The Quiet Epidemic in Indian Cities",
      paragraphs: [
        "Vitamin B12 exists almost solely in meat, fish, eggs and dairy. For a population where vegetarianism is widespread — and where even non-vegetarians eat animal products infrequently — deficiency rates are strikingly high across Indian urban studies. Age compounds it: after 50, reduced stomach acid impairs B12 absorption from food. Diabetes medication (long-term metformin) and acid-reducing drugs add further risk layers that most patients never hear about.",
        "What makes B12 deficiency serious is its silence followed by severity. Early symptoms — fatigue, brain fog, irritability — are dismissed as stress. By the time tingling, numbness, balance problems or memory impairment appear, some neurological damage may already be established. Early testing converts this from a potential permanent injury into a simple supplement fix.",
      ],
    },
    {
      heading: "Who Should Test — and How Often",
      paragraphs: [
        "Test if you experience persistent fatigue, tingling or numbness in hands/feet, memory or concentration problems, low mood, dizziness, breathlessness, glossitis (sore tongue), or unbalance. Proactive annual testing is wise for vegetarians and vegans, adults over 50, long-term metformin or antacid users, people who've had gastric surgery, and women planning pregnancy. Anyone already supplementing should periodically verify levels are actually correcting.",
      ],
    },
    {
      heading: "Understanding Your Result",
      paragraphs: ["General interpretation bands (your doctor confirms clinical meaning):"],
      bullets: [
        "Below 200 pg/mL — deficient; supplementation required under medical guidance",
        "200–300 pg/mL — borderline; consider homocysteine or methylmalonic acid (MMA) tests to confirm tissue-level deficiency",
        "Above 300 pg/mL — generally adequate",
        "Normal B12 but persistent nerve symptoms — ask your doctor about MMA/homocysteine and other causes",
      ],
    },
    {
      heading: "Fixing Deficiency the Right Way",
      paragraphs: [
        "Correction depends on cause and severity: oral high-dose supplements work for dietary deficiency, while absorption problems or neurological symptoms often need injectable B12 initially. Retesting after roughly 8–12 weeks verifies response. Because folate deficiency mimics B12's blood effects but not its nerve effects, doctors frequently pair B12 with folate and CBC — our panels make that easy in one collection.",
      ],
    },
  ],
  featureGroup: {
    title: "Symptoms That Should Trigger a B12 Test",
    items: [
      {
        title: "Tingling & Numbness",
        desc: "'Pins and needles' in hands or feet is the classic early neurological warning sign of deficiency.",
      },
      {
        title: "Brain Fog & Memory Lapses",
        desc: "Poor concentration and forgetfulness often improve measurably after B12 correction.",
      },
      {
        title: "Profound Fatigue",
        desc: "When anaemia from B12 deficiency develops, tiredness becomes disproportionate to activity.",
      },
      {
        title: "Mood Changes",
        desc: "Low B12 is linked with depressive symptoms and irritability through neurotransmitter synthesis pathways.",
      },
      {
        title: "Balance Issues",
        desc: "Unsteadiness, especially in seniors, can reflect spinal cord involvement from prolonged deficiency.",
      },
      {
        title: "Pale or Yellowish Skin",
        desc: "Megaloblastic anaemia alters red cell production, sometimes visibly changing skin tone.",
      },
    ],
  },
  steps: [
    { title: "Book Your Test", desc: "Online or WhatsApp +91 9964 639 639 — no fasting needed." },
    { title: "Home Collection", desc: "Small venous sample drawn by our trained phlebotomy specialist at your doorstep." },
    { title: "Accredited Analysis", desc: "Serum B12 quantified on validated platforms under NABL quality systems." },
    { title: "Report & Guidance", desc: "Same-day digital report with clear bands and follow-up test suggestions if borderline." },
  ],
  faqs: [
    {
      q: "What is the vitamin B12 test price in Bangalore?",
      a: `At QXL Diagnostics, a Vitamin B12 (Serum Cobalamin) test in Bangalore costs ${priceWithMrp("vitamin-b12")}, including same-day digital report and home sample collection. Pairing B12 with vitamin D or a full body checkup offers better value.`,
    },
    {
      q: "Is fasting required for a vitamin B12 test?",
      a: "No fasting is required for serum B12 testing. Eat normally and book any convenient slot, including home collection anywhere in Bengaluru.",
    },
    {
      q: "What are normal vitamin B12 levels?",
      a: "Levels above 300 pg/mL are generally adequate. Below 200 pg/mL indicates deficiency requiring treatment, while 200–300 pg/mL is borderline — additional tests like homocysteine or MMA help clarify whether tissues are truly deficient.",
    },
    {
      q: "Why are vegetarians more likely to be B12 deficient?",
      a: "B12 is produced by bacteria and concentrates in animal foods — meat, fish, eggs, dairy. Plant foods contain virtually none unless fortified, so strict vegetarians and vegans must either supplement or monitor levels regularly.",
    },
    {
      q: "Can metformin cause B12 deficiency?",
      a: "Yes. Long-term metformin use — common in diabetes — reduces B12 absorption in the intestine. Diabetics on metformin for extended periods should test B12 annually and supplement if advised by their doctor.",
    },
    {
      q: "How is B12 deficiency treated?",
      a: "Dietary deficiency usually responds to oral supplements; absorption disorders or neurological symptoms typically require injections initially. Treatment should be doctor-guided, with retesting after 8–12 weeks to confirm correction.",
    },
  ],
  relatedLinks: [
    { label: "CBC Test", href: "/cbc-test-bangalore", desc: "Detects the anaemia B12 deficiency causes" },
    { label: "Vitamin D Test", href: "/vitamin-d", desc: "Pair both vitamins in one visit" },
    { label: "Thyroid Test", href: "/thyroid-profile", desc: "Fatigue workup companion" },
    { label: "Full Body Checkup", href: "/full-body-checkup-bangalore", desc: "Comprehensive screening including vitamins" },
    { label: "Blood Test Bangalore", href: "/blood-test-bangalore", desc: "All available tests & panels" },
    { label: "Book a Test", href: "/book", desc: "Schedule your B12 test" },
  ],
};
