import type { SeoLandingData } from "../types";
import { catalogueItem, priceWithMrp } from "../cataloguePrice";

export const kidneyFunctionTest: SeoLandingData = {
  slug: "/kidney-function-test",
  breadcrumbLabel: "Kidney Function Test",
  pageType: "test",
  price: catalogueItem("kft").price,
  medicalTestName: "Kidney Function Test (KFT)",
  heroBadge: "Creatinine, Urea, eGFR & Electrolytes | Home Collection",
  h1Lead: "Kidney Function Test (KFT) in Bangalore —",
  h1Highlight: "Protect the Organs That Silently Clean Your Blood",
  heroIntro:
    "Kidney disease whispers for years, then shouts. A Kidney Function Test at QXL Diagnostics tracks creatinine, urea, uric acid and electrolytes — catching decline while there's still time to act. Home collection (free above ₹1,000) across Bengaluru.",
  aiOverviewTitle: "What does a KFT measure?",
  aiOverview:
    "A Kidney Function Test at QXL Diagnostics measures serum creatinine, blood urea, estimated GFR (eGFR), uric acid and electrolytes (sodium, potassium, chloride, bicarbonate). It screens and monitors chronic kidney disease, dehydration effects, hypertension- and diabetes-related damage — at our NABL Accredited Bengaluru laboratory with same-day reports.",
  aiOverviewPoints: [
    "Creatinine + Urea + eGFR",
    "Electrolyte Panel Included",
    "Diabetes & BP Damage Tracking",
    "Home Collection (free above ₹1,000) in Bengaluru",
  ],
  highlights: [
    {
      icon: "activity",
      title: "eGFR — The Key Number",
      desc: "Estimated filtration rate converts creatinine into real kidney performance staging your doctor can track over years.",
    },
    {
      icon: "heart",
      title: "Diabetes & Hypertension Watch",
      desc: "These two conditions cause most kidney failure in India; periodic KFTs catch their damage early.",
    },
    {
      icon: "droplet",
      title: "Electrolyte Balance",
      desc: "Sodium and potassium imbalances cause dangerous heart-rhythm effects — included in every panel.",
    },
    {
      icon: "fileText",
      title: "Medication Safety",
      desc: "On long-term painkillers, metformin or BP medication? KFTs verify your kidneys are tolerating therapy.",
    },
  ],
  sections: [
    {
      heading: "Why Kidney Disease Is Called a Silent Epidemic",
      paragraphs: [
        "Your kidneys filter roughly 180 litres of blood daily, quietly removing waste, balancing fluids and electrolytes, and producing hormones for blood pressure and red-cell production. They compensate so well that you can lose substantial function without any symptom — many Indians discover chronic kidney disease only at advanced stages when dialysis conversations begin. Diabetes and uncontrolled hypertension account for the majority of that progression, and both conditions are exploding across urban Karnataka.",
        "The laboratory changes this story. Serum creatinine rising even within 'normal-looking' ranges, a declining eGFR trend, or protein hints in urine give years of advance warning — enough to slow or halt progression through blood-pressure control, sugar control and medication adjustments.",
      ],
    },
    {
      heading: "What Each Parameter Means",
      paragraphs: ["Your KFT report covers filtration, waste clearance and chemical balance:"],
      bullets: [
        "Serum Creatinine — muscle waste cleared by kidneys; rising values signal declining filtration",
        "Blood Urea — waste product affected by both kidney function and protein intake/hydration",
        "eGFR — calculated filtration rate; below 60 sustained suggests chronic kidney disease",
        "Uric Acid — elevated in gout, kidney impairment and metabolic syndrome",
        "Sodium & Potassium — critical electrolytes; potassium especially affects heart rhythm",
        "Chloride & Bicarbonate — acid-base balance indicators",
      ],
    },
    {
      heading: "Who Should Test Regularly?",
      paragraphs: [
        "Annual KFTs are essential if you have diabetes or hypertension — non-negotiable, since kidney damage from both begins silently. Also test regularly if you're over 60, have obesity or heart disease, a family history of kidney disease, history of kidney stones, or take long-term NSAID painkillers, metformin or certain BP medications. Symptoms like swelling around eyes/ankles, foamy urine, reduced urine output, persistent fatigue, nausea or breathlessness warrant immediate testing.",
      ],
    },
    {
      heading: "Preparation and Follow-Up",
      paragraphs: [
        "An 8-hour fast is preferred (water encouraged — hydration status affects readings). Avoid heavy meat meals and intense exercise the previous day, as both temporarily raise creatinine. Tell us about metformin or other medications when booking. If results suggest declining function, your doctor may add urine albumin-to-creatinine ratio and ultrasound imaging — our team coordinates complete workups and flags significant trends proactively.",
      ],
    },
  ],
  featureGroup: {
    title: "Included in Your KFT Panel",
    items: [
      {
        title: "Serum Creatinine",
        desc: "The fundamental filtration marker — interpreted against age, sex and muscle mass.",
      },
      {
        title: "Blood Urea / BUN",
        desc: "Complements creatinine; helps distinguish dehydration effects from true kidney decline.",
      },
      {
        title: "eGFR Calculation",
        desc: "Standardised staging number (CKD stages 1–5) enabling year-over-year tracking.",
      },
      {
        title: "Uric Acid",
        desc: "Screens gout risk and reflects metabolic health alongside kidney clearance.",
      },
      {
        title: "Electrolytes (Na, K, Cl)",
        desc: "Chemical balance affecting nerve conduction and cardiac rhythm safety.",
      },
      {
        title: "Calcium & Phosphorus (on request)",
        desc: "Bone-mineral axis markers relevant in advancing kidney disease.",
      },
    ],
  },
  steps: [
    { title: "Book Your Panel", desc: "Morning slots ideal; stay hydrated with water before collection." },
    { title: "Home Collection", desc: "Trained phlebotomy specialist draws a small sample at your doorstep." },
    { title: "NABL Lab Analysis", desc: "Automated enzymatic and ISE methods under daily quality control." },
    { title: "Report & Trends", desc: "Same-day digital report with eGFR staging and abnormal-value review." },
  ],
  faqs: [
    {
      q: "What is the KFT test price in Bangalore?",
      a: `At QXL Diagnostics, a Kidney Function Test (KFT / RFT) in Bangalore costs ${priceWithMrp("kft")}, including 10 parameters (creatinine, urea, eGFR, uric acid, electrolytes) and same-day report with home collection (free above ₹1,000). Individual serum creatinine is available at ₹${catalogueItem("creatinine").price}.`,
    },
    {
      q: "Is fasting required for a kidney function test?",
      a: "An 8-hour fast is preferred for consistent creatinine and urea values, though water should be continued — dehydration falsely elevates readings. Avoid heavy meat meals and intense exercise the day before testing.",
    },
    {
      q: "What is a normal creatinine level?",
      a: "Typically 0.7–1.3 mg/dL for men and 0.6–1.1 mg/dL for women, though interpretation depends on muscle mass and age. The eGFR calculation matters more than raw creatinine — above 90 mL/min/1.73m² is normal filtration.",
    },
    {
      q: "Can kidney damage be reversed?",
      a: "Acute injuries often recover fully with treatment. Chronic kidney disease cannot be reversed, but early detection slows or halts progression dramatically — which is why regular KFTs matter most for diabetics and hypertensives.",
    },
    {
      q: "Why is potassium important in kidney tests?",
      a: "Declining kidneys excrete potassium poorly; dangerous accumulation can trigger life-threatening heart arrhythmias before other symptoms appear. That's why electrolytes are part of every proper KFT.",
    },
    {
      q: "How often should diabetics check kidney function?",
      a: "At least annually — ideally alongside urine microalbumin testing, which detects diabetic kidney damage earlier than blood tests alone. More frequent monitoring applies if values are already trending downward, per your doctor.",
    },
  ],
  relatedLinks: [
    { label: "GLP-1 Monitoring Guide", href: "/blog/glp-1-advanced-blood-tests-monitoring-bangalore", desc: "Kidney, eGFR & cystatin C on GLP-1 therapy" },
    { label: "Liver Function Test", href: "/liver-function-test", desc: "Complete organ-function screening" },
    { label: "HbA1c Test", href: "/hba1c", desc: "Sugar control protects kidneys" },
    { label: "Urine Analysis", href: "/blood-test-bangalore", desc: "Protein detection complements KFT" },
    { label: "Full Body Checkup", href: "/full-body-checkup-bangalore", desc: "KFT included in annual panels" },
    { label: "Senior Citizen Checkup", href: "/health-checkup-packages-bangalore", desc: "Age-appropriate kidney monitoring" },
    { label: "Book a Test", href: "/book", desc: "Schedule your KFT" },
  ],
};
