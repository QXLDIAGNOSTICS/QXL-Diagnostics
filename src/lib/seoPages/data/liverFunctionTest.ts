import type { SeoLandingData } from "../types";
import { catalogueItem, priceWithMrp } from "../cataloguePrice";

export const liverFunctionTest: SeoLandingData = {
  slug: "/liver-function-test",
  breadcrumbLabel: "Liver Function Test",
  pageType: "test",
  price: catalogueItem("lft").price,
  medicalTestName: "Liver Function Test (LFT)",
  heroBadge: "Complete LFT Panel | Fatty Liver & Jaundice Screening",
  h1Lead: "Liver Function Test (LFT) in Bangalore —",
  h1Highlight: "Detect Fatty Liver Before It Becomes Disease",
  heroIntro:
    "Your liver silently filters, digests and detoxifies — until it can't. A Liver Function Test at QXL Diagnostics measures enzymes, bilirubin and proteins to catch fatty liver, hepatitis and drug effects early. Home collection across Bengaluru.",
  aiOverviewTitle: "What does an LFT include?",
  aiOverview:
    "A Liver Function Test at QXL Diagnostics measures SGPT (ALT), SGOT (AST), ALP, GGT, total and direct bilirubin, plus total protein, albumin and globulin with A/G ratio. It screens fatty liver disease, alcohol-related injury, viral hepatitis, jaundice and medication effects — processed at our NABL Accredited Bengaluru laboratory with same-day reports.",
  aiOverviewPoints: [
    "Enzymes + Bilirubin + Proteins",
    "Fatty Liver & Hepatitis Screening",
    "Home Collection (free above ₹1,000) in Bengaluru",
    "Same-Day Digital Report",
  ],
  highlights: [
    {
      icon: "activity",
      title: "Enzyme Elevation Patterns",
      desc: "SGPT/SGOT versus ALP/GGT patterns point toward different diagnoses — hepatocyte injury versus bile-duct problems.",
    },
    {
      icon: "droplet",
      title: "Jaundice Workup",
      desc: "Fractionated bilirubin distinguishes liver-origin jaundice from haemolysis and obstruction.",
    },
    {
      icon: "shield",
      title: "Silent Disease Detection",
      desc: "Fatty liver and early hepatitis often show zero symptoms — LFT is how they're caught while reversible.",
    },
    {
      icon: "fileText",
      title: "Medication Safety Monitoring",
      desc: "On long-term statins, TB treatment or other hepatotoxic drugs? Periodic LFTs protect you.",
    },
  ],
  sections: [
    {
      heading: "India's Fatty Liver Problem Is Everyone's Problem",
      paragraphs: [
        "Non-alcoholic fatty liver disease now affects roughly a third of urban Indian adults — driven by refined carbohydrates, abdominal obesity, diabetes and sedentary living. Its danger lies in silence: fat accumulates for years without symptoms, quietly progressing toward inflammation (NASH), fibrosis and eventually cirrhosis in a subset of patients. The earliest warning sign is usually nothing more than a mildly elevated SGPT on a routine LFT — which is precisely why the test matters so much.",
        "The encouraging truth: fatty liver in its early stages is fully reversible through weight reduction, dietary change and exercise. But you can't reverse what you haven't detected. An annual LFT — ideally within a full body checkup alongside HbA1c and lipids — is the practical answer.",
      ],
    },
    {
      heading: "What Each Parameter Tells Your Doctor",
      paragraphs: ["The panel reads like a story across three categories:"],
      bullets: [
        "SGPT (ALT) & SGOT (AST) — leak from injured liver cells; AST>SGOT ratio hints alcohol-related injury",
        "GGT & ALP — rise with bile-duct obstruction and certain medications; GGT also reflects alcohol use",
        "Total & Direct Bilirubin — the jaundice pigment; fractionation localises the problem (liver vs blood vs ducts)",
        "Total Protein, Albumin & Globulin — the liver's synthetic output; low albumin signals chronic damage",
        "A/G Ratio — shifts in chronic liver disease",
      ],
    },
    {
      heading: "Who Should Get Regular LFTs?",
      paragraphs: [
        "Prioritise testing if you have obesity, diabetes, high triglycerides or metabolic syndrome; drink alcohol regularly; take long-term medications known to stress the liver (statins, anti-TB drugs, some antiepileptics); have had jaundice, hepatitis contact or abnormal previous LFTs; or experience symptoms like persistent fatigue, right-upper-abdomen discomfort, nausea, dark urine, yellowing eyes/skin or unexplained itching. Family history of liver disease also justifies periodic screening.",
      ],
    },
    {
      heading: "Preparation and Interpretation Notes",
      paragraphs: [
        "An overnight fast of 8–12 hours is preferred since food and exercise can shift enzyme values modestly. Avoid alcohol for at least 24 hours before testing. Mild isolated elevations are common and often transient — vigorous gym sessions the previous day can raise SGOT/SGOT alone. Our reports flag abnormalities clearly, and significant patterns are reviewed by our clinical biochemistry team before release, with your doctor receiving interpretable context rather than raw numbers.",
      ],
    },
  ],
  featureGroup: {
    title: "Common Reasons Doctors Order an LFT",
    items: [
      {
        title: "Routine Annual Screening",
        desc: "Especially with metabolic risk factors — catches fatty liver at its reversible stage.",
      },
      {
        title: "Before Starting Statins",
        desc: "Baseline liver function documents safety before cholesterol therapy begins.",
      },
      {
        title: "Jaundice Evaluation",
        desc: "Fractionated bilirubin plus enzymes rapidly narrows the cause of yellowing.",
      },
      {
        title: "Alcohol-Related Concerns",
        desc: "Pattern recognition (AST/SGOT ratio, GGT) helps identify alcohol-associated liver injury.",
      },
      {
        title: "Medication Monitoring",
        desc: "Periodic checks during hepatotoxic drug courses prevent silent cumulative damage.",
      },
      {
        title: "Digestive & General Symptoms",
        desc: "Persistent nausea, appetite loss, itching or fatigue often warrant hepatic evaluation.",
      },
    ],
  },
  steps: [
    { title: "Book Your LFT", desc: "Fast overnight if possible; morning home slots available city-wide." },
    { title: "Sample Collection", desc: "Standard venous draw by trained phlebotomy specialist at home or centre." },
    { title: "Biochemistry Analysis", desc: "Automated spectrophotometric assays under NABL quality control." },
    { title: "Report & Context", desc: "Same-day digital report with pattern-based flags your doctor can act on." },
  ],
  faqs: [
    {
      q: "What is the LFT test price in Bangalore?",
      a: `At QXL Diagnostics, a Liver Function Test (LFT) in Bangalore costs ${priceWithMrp("lft")}, including 11 parameters (SGPT, SGOT, Bilirubin, ALP, GGT, Proteins, Albumin, Globulin, A/G Ratio) and same-day digital report with home collection (free above ₹1,000).`,
    },
    {
      q: "Is fasting required for a liver function test?",
      a: "Fasting 8–12 hours is preferred for consistency, as recent meals and intense exercise can slightly alter enzyme levels. Water is fine. Avoid alcohol for 24 hours before the test.",
    },
    {
      q: "Can fatty liver be cured?",
      a: "Early fatty liver is reversible — sustained weight loss of 7–10%, reduced sugar/refined carbs, regular exercise and managing diabetes can normalise liver enzymes and reduce fat. The key is detecting it early through tests like LFT before fibrosis develops.",
    },
    {
      q: "What does high SGPT mean?",
      a: "Elevated SGPT (ALT) indicates liver cell injury — most commonly fatty liver disease in India, but also viral hepatitis, alcohol, medications or intense recent exercise. Persistently elevated values need medical evaluation to identify the cause.",
    },
    {
      q: "How often should I test my liver function?",
      a: "Annually if you have metabolic risk factors (obesity, diabetes, high triglycerides) or drink regularly; every 4–12 weeks when monitoring hepatotoxic medications, per your doctor's instructions.",
    },
    {
      q: "Do I need an ultrasound too?",
      a: "Blood tests and ultrasound answer different questions: LFT shows liver chemistry and injury; ultrasound shows structure and fat. For fatty liver screening, doctors commonly order both — we can coordinate both through your doctor's referral.",
    },
  ],
  relatedLinks: [
    { label: "Kidney Function Test", href: "/kidney-function-test", desc: "The other vital filtration organ" },
    { label: "Lipid Profile Test", href: "/lipid-profile", desc: "Triglycerides drive fatty liver" },
    { label: "HbA1c Test", href: "/hba1c", desc: "Diabetes and liver disease travel together" },
    { label: "Full Body Checkup", href: "/full-body-checkup-bangalore", desc: "LFT included in annual panels" },
    { label: "Health Checkup Packages", href: "/health-checkup-packages-bangalore", desc: "Metabolic-focused packages" },
    { label: "Book a Test", href: "/book", desc: "Schedule your LFT" },
  ],
};
