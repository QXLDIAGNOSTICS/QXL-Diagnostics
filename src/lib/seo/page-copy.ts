/**
 * Page copy from the QXL Fixer pack (checked against the live site on 3 Dec 2026).
 * Project path: lib/seo/page-copy.ts
 * Each page: <title>, meta description, H1, the answer block (first paragraph under the H1)
 * and FAQs to show on the page. FAQs feed FAQPage schema, so only add FAQs you also show.
 * Test pages take price and report time from your catalogue, so titles never go stale.
 */

export type Faq = { q: string; a: string };

export type PageCopy = {
  path: string;
  title: string;
  description: string;
  h1: string;
  answer: string;
  faqs: Faq[];
};

export const PAGES: Record<string, PageCopy> = {
  "home": {
    path: "/",
    title: "QXL Diagnostics | NABL Diagnostic Lab in Bengaluru",
    description: "Doctor-led NABL lab in Kengeri and Yelahanka. Home blood collection (free above ₹1,000) across Bengaluru, 6 AM–9 PM. Most routine reports the same day.",
    h1: "Doctor-led, NABL-accredited diagnostic lab in Bengaluru",
    answer: "QXL Diagnostics is a doctor-led medical laboratory in Bengaluru, accredited by NABL to ISO 15189:2022. Walk in at the Kengeri main lab on Mysore Road (7 AM–9 PM, with 24×7 lab processing) or the Yelahanka North Hub (7 AM–9 PM), or book home sample collection (free above ₹1,000) from 6 AM to 9 PM. Most routine reports reach you the same day on WhatsApp.",
    faqs: [
      { q: "Is QXL Diagnostics NABL accredited?", a: "Yes. The Kengeri main lab holds NABL certificate NABLM1126KA10694 (valid until 22 November 2030) and the Yelahanka North Hub holds MC-10025 (valid until 1 April 2030), both to ISO 15189:2022. Accreditation covers the tests in each certificate's scope." },
      { q: "Is home sample collection free?", a: "Yes. Home collection is free for orders above ₹1,000, anywhere in Bengaluru, every day from 6 AM to 9 PM. Smaller orders carry a collection charge, shown before you confirm. Book online, call or WhatsApp +91 9964 639 639." },
      { q: "How quickly will I get my report?", a: "Most routine tests, such as CBC, HbA1c, thyroid and lipid profiles, are reported the same day. Specialised tests take longer, and each test page shows its own report time." },
      { q: "Who checks my report?", a: "QXL's doctors: Dr. Shantakumar Muruda, MD (Biochemistry); Dr. Pritilata Rout, MD (Pathology); Dr. Ajitha Pillai, MD (Microbiology); and Dr. Naveen Kumar N, DCP, DNB (Pathology)." },
    ],
  },
  "facts": {
    path: "/about/facts",
    title: "QXL Diagnostics: Official Facts and NABL Accreditation",
    description: "Official facts about QXL Diagnostics, Bengaluru: legal entity, founder, NABL certificates for Kengeri and Yelahanka, addresses, hours and contact.",
    h1: "QXL Diagnostics at a glance",
    answer: "QXL Diagnostics (QXL Diagnostics Super Speciality Lab) is a doctor-led medical laboratory in Bengaluru, run by Qualitify Healthtech Private Limited and founded by Dr. Shantakumar Muruda, MD (Biochemistry). It has NABL-accredited labs in Kengeri and Yelahanka, offers home sample collection (free above ₹1,000), and provides reference testing and hospital laboratory management to 190+ hospital and lab clients.",
    faqs: [
      { q: "Who owns QXL Diagnostics?", a: "QXL Diagnostics is run by Qualitify Healthtech Private Limited, a Bengaluru company founded by Dr. Shantakumar Muruda, a clinical biochemist and NABL Lead Assessor." },
      { q: "How many QXL labs are there?", a: "Two walk-in labs: the Kengeri main lab on Mysore Road (Bengaluru 560060) and the North Hub in Yelahanka (Bengaluru 560064). Home collection covers 60+ Bengaluru localities." },
      { q: "How do I contact QXL Diagnostics?", a: "Call or WhatsApp +91 9964 639 639 (staffed 24×7), or email info@qxldiagnostics.com." },
    ],
  },
  "team": {
    path: "/team",
    title: "QXL Diagnostics Doctors and Consultants, Bengaluru",
    description: "Meet QXL's doctors: Dr. Shantakumar Muruda (MD Biochemistry, NABL Lead Assessor), Dr. Pritilata Rout, Dr. Ajitha Pillai and Dr. Naveen Kumar N.",
    h1: "Doctors and consultants at QXL Diagnostics, Bengaluru",
    answer: "QXL Diagnostics' reports are overseen by four specialists: founder Dr. Shantakumar Muruda, MD (Biochemistry), an NABL Lead Assessor with 150+ assessments; Dr. Pritilata Rout, MD (Pathology), with a neuropathology fellowship from NIMHANS; Dr. Ajitha Pillai, MD (Microbiology), who leads microbiology; and Dr. Naveen Kumar N, DCP, DNB (Pathology).",
    faqs: [
    ],
  },
  "packages": {
    path: "/packages",
    title: "Health Checkup Packages in Bangalore | QXL Diagnostics",
    description: "Full body, diabetes, heart, arthritis and cancer-marker packages in Bengaluru from ₹1,770. Home collection (free above ₹1,000), doctor-reviewed reports, NABL lab.",
    h1: "Health checkup packages in Bengaluru",
    answer: "QXL Diagnostics has seven standard health packages in Bengaluru, from Quick Fit (80 parameters, ₹1,770) to Ultra Full Body Checkup – Master (117 parameters, ₹4,999), plus diabetes, heart, arthritis and cancer-marker panels. Home sample collection is free above ₹1,000, and 42 doctor-directed speciality panels are available on request.",
    faqs: [
      { q: "Which health package should I choose?", a: "For a yearly check, start with Quick Fit (80 parameters). For a broader check, choose Q-Master Health Pro (92) or Ultra Full Body Checkup – Master (117). If you have diabetes or high blood pressure, Q-Screen Diabetes or the Hypertension and Cardiovascular Risk package is more focused. Your doctor can help you choose." },
      { q: "Do I need to fast before a health package?", a: "For most packages, yes: they include fasting blood sugar and a lipid profile, so fast for 10–12 hours overnight. Water is fine, and keep taking your regular medicines unless your doctor says otherwise." },
      { q: "Can I book a package for my parents at home?", a: "Yes. Book online or on WhatsApp with their address, and a phlebotomist will collect the sample at home free of charge between 7 AM and 9 PM. Reports go to the WhatsApp number you give." },
    ],
  },
  "full-body": {
    path: "/full-body-checkup-bangalore",
    title: "Full Body Checkup in Bangalore from ₹1,770 | QXL",
    description: "Full body checkups in Bengaluru: 80 to 117 parameters from ₹1,770, home sample collection (free above ₹1,000), NABL-accredited lab and reports in about 6 hours.",
    h1: "Full body checkup in Bangalore",
    answer: "A full body checkup at QXL Diagnostics in Bengaluru costs ₹1,770 for 80 parameters (Quick Fit), ₹4,600 for 92 (Q-Master Health Pro) or ₹4,999 for 117 (Ultra Full Body Checkup – Master). Each includes home sample collection (free above ₹1,000), testing at a NABL-accredited lab and a doctor-reviewed report, usually within about 6 hours.",
    faqs: [
      { q: "What does a full body checkup include?", a: "Usually blood count, blood sugar and HbA1c, lipid profile, liver and kidney function, thyroid, vitamins and urine tests, with more markers in the larger packages. The table on this page shows exactly what each QXL package includes." },
      { q: "How often should I get a full body checkup?", a: "Most adults do one once a year. If you have diabetes, high blood pressure, thyroid disease or a family history of heart disease, your doctor may suggest some tests more often." },
      { q: "Do I need to fast?", a: "Yes. Fast for 10–12 hours overnight; water is fine. Book an early home-collection slot so you can eat soon after." },
      { q: "Can the sample be collected at home?", a: "Yes, anywhere in Bengaluru, from 6 AM to 9 PM every day, and free for orders above ₹1,000." },
    ],
  },
  "home-collection": {
    path: "/home-blood-collection-bangalore",
    title: "Blood Test at Home in Bangalore: Collection (free above ₹1,000) | QXL",
    description: "Home blood sample collection (free above ₹1,000) across Bengaluru, 6 AM–9 PM every day. Trained phlebotomists, cold-chain transport to a NABL lab, reports on WhatsApp.",
    h1: "Blood test at home in Bengaluru",
    answer: "QXL Diagnostics collects blood samples at home across Bengaluru every day from 6 AM to 9 PM, free for orders above ₹1,000. A trained phlebotomist comes at your chosen slot, the sample travels in temperature-controlled boxes to our NABL-accredited lab, and your doctor-reviewed report arrives on WhatsApp, usually the same day.",
    faqs: [
      { q: "Is home collection really free?", a: "Yes, within serviceable Bengaluru PIN codes. You pay only for the tests." },
      { q: "What time can the phlebotomist come?", a: "Any slot from 6 AM to 9 PM, every day. For fasting tests, choose an early-morning slot." },
      { q: "Which areas do you cover?", a: "60+ Bengaluru localities, including JP Nagar, Kengeri, Yelahanka, HSR Layout, Indiranagar, Whitefield, RR Nagar and Koramangala. Enter your PIN code when booking to confirm." },
      { q: "How will I get my report?", a: "On WhatsApp, and under My Reports on the website, usually the same day for routine tests." },
    ],
  },
  "kengeri": {
    path: "/locations/kengeri-main-lab",
    title: "Diagnostic Lab in Kengeri, Mysore Road | QXL Diagnostics",
    description: "QXL's NABL-accredited main lab: 3rd Floor, SLN Complex, Mysore Road, Kengeri. Walk in 7 AM–9 PM daily; lab runs 24×7. Home collection (free above ₹1,000).",
    h1: "QXL Diagnostics Kengeri Main Lab, Mysore Road",
    answer: "QXL Diagnostics' main laboratory is on the 3rd floor of SLN Complex, Mysore Road, Kengeri, Bengaluru 560060, opposite Kengeri Bus Terminal. Walk in for blood tests from 7 AM to 9 PM, Monday to Sunday; the lab processes samples and emergency tests 24×7. It holds NABL certificate NABLM1126KA10694 (ISO 15189:2022), valid until 22 November 2030.",
    faqs: [
      { q: "Is there a lab open 24 hours in Kengeri?", a: "QXL's Kengeri lab processes samples and emergency tests 24×7. Walk-in sample collection runs from 7 AM to 9 PM; for an urgent test outside those hours, call +91 9964 639 639 first." },
      { q: "How do I reach the Kengeri lab?", a: "It's on Mysore Road opposite Kengeri Bus Terminal, on the 3rd floor of SLN Complex. Kengeri Bus Terminal metro station on the Purple Line is nearby." },
      { q: "Do I need an appointment?", a: "No. Walk-ins are welcome from 7 AM to 9 PM, or you can book online or on WhatsApp first." },
    ],
  },
  "yelahanka": {
    path: "/locations/yelahanka-north-hub",
    title: "Diagnostic Lab in Yelahanka | QXL North Hub",
    description: "QXL North Hub, North City Specialities L Square, R D, BB Rd, opposite RMZ Galleria Mall, Ambedkar Colony, Yelahanka. NABL MC-10025. Walk in 7 AM–9 PM daily, or book home collection (free above ₹1,000).",
    h1: "QXL Diagnostics North Hub, Yelahanka",
    answer: "QXL Diagnostics' North Hub is at North City Specialities L Square, opposite RMZ Galleria Mall, Yelahanka, Bengaluru 560064. Walk in for blood tests from 7 AM to 9 PM, Monday to Sunday, or book home sample collection (free above ₹1,000) in north Bengaluru. The lab holds NABL certificate MC-10025 (ISO 15189:2022), valid until 1 April 2030.",
    faqs: [
      { q: "Where is QXL's Yelahanka lab?", a: "at North City Specialities L Square, opposite RMZ Galleria Mall, Yelahanka, Bengaluru 560064." },
      { q: "Is the Yelahanka lab NABL accredited?", a: "Yes. It holds certificate MC-10025 to ISO 15189:2022, valid until 1 April 2030. Accreditation covers the tests in the certificate's scope." },
      { q: "What are the timings?", a: "Walk-in 7 AM to 9 PM, Monday to Sunday. Home collection runs from 6 AM to 9 PM." },
    ],
  },
  "hlm": {
    path: "/hospital-laboratory-management",
    title: "Hospital Lab Management in Bangalore & Karnataka | QXL",
    description: "QXL runs onsite hospital laboratories in Bengaluru and Karnataka: test menu, staff, quality control, NABL readiness and reference testing. 190+ clients.",
    h1: "Hospital laboratory management in Bengaluru and Karnataka",
    answer: "QXL Diagnostics runs onsite hospital laboratories in Bengaluru and Karnataka under a hospital laboratory management (HLM) model. It designs the test menu, staffs and supervises the lab, runs quality control towards NABL accreditation, and sends specialised tests to its NABL-accredited reference lab in Kengeri. QXL serves 190+ hospital and lab clients.",
    faqs: [
    ],
  },
};

/** schema.org MedicalSpecialty values used below. */
export type Specialty = 'Hematologic' | 'Endocrine' | 'Cardiovascular' | 'Gastroenterologic' | 'Renal';

export type TestCopy = {
  key: string;
  /** Display name used in the title, e.g. 'HbA1c Test'. */
  name: string;
  alternateName: string[];
  /** Every live URL for this test. Keep one, 301 the rest (see 01-redirects). */
  cluster: string[];
  /** The URL to keep, or null until find-canonical.mjs has picked it. */
  canonical: string | null;
  titleOverride?: string;
  /** Templates: {price} and {tat} are filled from your catalogue. */
  descriptionTemplate: string;
  h1: string;
  answerTemplate: string;
  preparation: string;
  /** New FAQs. Show them on the page with any existing FAQs you keep. */
  faqs: Faq[];
  specialty: Specialty;
  usedToDiagnose: string[];
};

export const TESTS: TestCopy[] = [
  {
    key: "cbc",
    name: "CBC Test",
    alternateName: ["Complete blood count", "Complete haemogram", "CBC with platelet count"],
    cluster: ["/cbc-test-bangalore"],
    canonical: "/cbc-test-bangalore",
    descriptionTemplate: "Complete blood count (CBC) with platelet count for ₹{price} in Bengaluru. No fasting, home collection (free above ₹1,000), report in {tat} from a NABL lab.",
    h1: "CBC test in Bangalore",
    answerTemplate: "A CBC (complete blood count) measures your red cells, haemoglobin, white cells and platelets. Doctors use it to check for anaemia, infection, and low platelets in fevers such as dengue. At QXL Diagnostics in Bengaluru it costs ₹{price}, needs no fasting, and the report is ready in about {tat}.",
    preparation: "No fasting needed. Eat and drink normally.",
    faqs: [
      { q: "Can a CBC confirm dengue?", a: "No. A CBC can show the low platelet and white cell counts that are common in dengue, but confirming dengue needs an NS1 antigen test in the first few days of fever, or an IgM antibody test from about day 5. Doctors often repeat the CBC daily to watch the platelet count." },
      { q: "What is a normal platelet count?", a: "In adults it is roughly 1.5 to 4.5 lakh per microlitre, but each lab sets its own reference range, which is printed on your report. A low count alone doesn't show the cause; your doctor reads it with your symptoms." },
      { q: "What does low haemoglobin mean?", a: "It suggests anaemia. In India the commonest cause is iron deficiency, but low vitamin B12 or folate, blood loss and inherited conditions such as thalassaemia trait can also cause it. Your doctor may add iron studies or a vitamin B12 test." },
    ],
    specialty: "Hematologic",
    usedToDiagnose: ["Anaemia", "Infection", "Thrombocytopenia"],
  },
  {
    key: "hba1c",
    name: "HbA1c Test",
    alternateName: ["Glycated haemoglobin", "Glycosylated haemoglobin", "A1C"],
    cluster: ["/hba1c-test-bangalore", "/hba1c"],
    canonical: "/hba1c-test-bangalore",
    descriptionTemplate: "HbA1c shows your average blood sugar over 2–3 months. ₹{price} in Bengaluru, no fasting, home collection (free above ₹1,000), report in {tat} from a NABL lab.",
    h1: "HbA1c test in Bangalore",
    answerTemplate: "An HbA1c test shows your average blood sugar over the past 2 to 3 months. Below 5.7% is normal, 5.7–6.4% suggests prediabetes, and 6.5% or above is in the diabetes range. At QXL Diagnostics in Bengaluru it costs ₹{price}, needs no fasting, and the report is ready in about {tat}.",
    preparation: "No fasting needed. Tell us if you have anaemia, a haemoglobin variant such as thalassaemia trait, or are pregnant.",
    faqs: [
      { q: "Do I need to fast for HbA1c?", a: "No. HbA1c reflects the past 2–3 months, so a meal before the test doesn't change it. If your doctor has also asked for fasting blood sugar, come fasting for that test." },
      { q: "When can HbA1c be misleading?", a: "Anything that changes red-cell lifespan or haemoglobin can shift the result: iron-deficiency anaemia, haemoglobin variants such as thalassaemia trait or HbE, recent blood loss or transfusion, pregnancy and advanced kidney disease. Your doctor may then rely on glucose tests instead." },
      { q: "How often should I test HbA1c?", a: "The American Diabetes Association advises at least twice a year if your diabetes is stable and on target, and every 3 months if your treatment has changed or you aren't at your goal." },
    ],
    specialty: "Endocrine",
    usedToDiagnose: ["Diabetes mellitus", "Prediabetes"],
  },
  {
    key: "thyroid",
    name: "Thyroid Test",
    alternateName: ["Thyroid profile", "Thyroid function test", "T3 T4 TSH test"],
    cluster: ["/thyroid-test", "/thyroid-test-bangalore", "/thyroid-profile"],
    canonical: "/thyroid-test",
    titleOverride: "Thyroid Test in Bangalore: T3, T4, TSH ₹{price} | QXL",
    descriptionTemplate: "Thyroid profile (total T3, T4 and TSH) for ₹{price} in Bengaluru. No fasting, home collection (free above ₹1,000), same-day report. Free T3/T4 profile available.",
    h1: "Thyroid test (T3, T4, TSH) in Bangalore",
    answerTemplate: "A thyroid profile measures TSH, total T3 and total T4 to check whether your thyroid is underactive or overactive. At QXL Diagnostics in Bengaluru it costs ₹{price}, needs no fasting, and is reported the same day. A free T3/free T4 profile and anti-TPO antibodies are available if your doctor asks for them.",
    preparation: "No fasting needed. If you take a thyroid tablet, give the sample before your morning dose. If you take biotin supplements, pause them for a few days first if your doctor agrees, because biotin can upset thyroid results.",
    faqs: [
      { q: "Should I take my thyroid tablet before the test?", a: "Give the sample before your morning levothyroxine dose, or at least 12 hours after the last one, so TSH shows your steady level. Take the tablet straight after the sample." },
      { q: "Can biotin affect my thyroid test?", a: "Yes. High-dose biotin, common in hair and nail supplements, can interfere with the immunoassays used for TSH, T3 and T4 and give falsely high or low results. Tell us if you take it, and pause it for a few days before the test if your doctor agrees." },
    ],
    specialty: "Endocrine",
    usedToDiagnose: ["Hypothyroidism", "Hyperthyroidism"],
  },
  {
    key: "vitamin-d",
    name: "Vitamin D Test",
    alternateName: ["25-hydroxyvitamin D", "25-OH vitamin D", "Vitamin D total"],
    cluster: ["/vitamin-d-test-bangalore", "/vitamin-d-test", "/vitamin-d"],
    canonical: "/vitamin-d-test-bangalore",
    descriptionTemplate: "25-OH vitamin D test for ₹{price} in Bengaluru. No fasting, home collection (free above ₹1,000), report in {tat} from QXL's NABL-accredited lab.",
    h1: "Vitamin D test in Bangalore",
    answerTemplate: "The vitamin D test measures 25-hydroxyvitamin D, the best marker of your body's vitamin D stores. Low levels are common in India despite the sunshine and can contribute to bone pain, muscle weakness and osteoporosis. At QXL Diagnostics in Bengaluru it costs ₹{price}, needs no fasting, and the report is ready in about {tat}.",
    preparation: "No fasting needed. Tell your doctor about any vitamin D tablets, sachets or injections you take.",
    faqs: [
      { q: "What vitamin D level is low?", a: "Guidelines differ. The US National Academy of Medicine treats 20 ng/mL or more as adequate for bone health in most people and below 12 ng/mL as deficient, while the Endocrine Society's 2011 guideline aimed for 30 ng/mL or more. Your doctor interprets your result with your symptoms and bone health." },
      { q: "Who should get a vitamin D test?", a: "People with bone pain, repeated fractures or osteoporosis, long-term steroid or anti-epileptic use, gut conditions that limit absorption, or very little sun exposure. Routine testing isn't always needed in healthy adults, so ask your doctor." },
      { q: "When should I retest after starting supplements?", a: "Usually after about 3 months, because levels take weeks to settle. Your doctor will advise the timing." },
    ],
    specialty: "Endocrine",
    usedToDiagnose: ["Vitamin D deficiency"],
  },
  {
    key: "vitamin-b12",
    name: "Vitamin B12 Test",
    alternateName: ["Cobalamin test", "Serum vitamin B12"],
    cluster: ["/vitamin-b12-test-bangalore", "/vitamin-b12-test", "/vitamin-b12"],
    canonical: null,
    descriptionTemplate: "Vitamin B12 test for ₹{price} in Bengaluru, useful for tiredness, tingling, vegetarians and metformin users. Home collection (free above ₹1,000), report in {tat}.",
    h1: "Vitamin B12 test in Bangalore",
    answerTemplate: "The vitamin B12 test measures the B12 in your blood. Low B12 can cause tiredness, anaemia, tingling or numbness and memory problems, and is common in vegetarians and in people taking metformin or long-term acid-reducing tablets. At QXL Diagnostics in Bengaluru it costs ₹{price}, and the report is ready in about {tat}.",
    preparation: "No fasting is usually needed. Tell us if you take B12 tablets or injections.",
    faqs: [
      { q: "Why are vegetarians at risk of low B12?", a: "Vitamin B12 comes almost entirely from animal foods such as milk, curd, eggs, fish and meat. Vegetarians who eat little dairy, and vegans, often run low, which is one reason B12 deficiency is common in India." },
      { q: "Can metformin lower B12?", a: "Yes. Long-term metformin can reduce B12 absorption, so the American Diabetes Association advises checking B12 from time to time in people on metformin, especially if they have numbness, tingling or anaemia." },
      { q: "What if my B12 result is borderline?", a: "A borderline result doesn't always mean deficiency. Your doctor may repeat the test or add homocysteine or methylmalonic acid to confirm." },
    ],
    specialty: "Hematologic",
    usedToDiagnose: ["Vitamin B12 deficiency", "Megaloblastic anaemia"],
  },
  {
    key: "lipid",
    name: "Lipid Profile Test",
    alternateName: ["Lipid panel", "Cholesterol test"],
    cluster: ["/lipid-profile-test-bangalore", "/lipid-profile-test", "/lipid-profile"],
    canonical: null,
    descriptionTemplate: "Lipid profile (cholesterol, triglycerides, HDL, LDL) for ₹{price} in Bengaluru. Home collection (free above ₹1,000), report in {tat} from QXL's NABL lab.",
    h1: "Lipid profile test in Bangalore",
    answerTemplate: "A lipid profile measures total cholesterol, triglycerides, HDL ('good') and LDL ('bad') cholesterol to estimate your risk of heart disease and stroke. At QXL Diagnostics in Bengaluru it costs ₹{price}, and the report is ready in about {tat}. Fast for 10–12 hours unless your doctor has asked for a non-fasting test.",
    preparation: "Fast 10–12 hours overnight (water is fine) unless your doctor has asked for a non-fasting sample. Avoid alcohol and very fatty meals the day before.",
    faqs: [
      { q: "Do I need to fast for a lipid profile?", a: "Many guidelines now accept a non-fasting sample for routine screening. A 10–12 hour fast is still advised if your triglycerides were high before, or if your doctor wants a fasting result to compare. Follow your doctor's instruction." },
      { q: "Should I also test Lp(a)?", a: "Lipoprotein(a) is a mostly inherited heart-risk marker that a standard lipid profile doesn't include. The European Atherosclerosis Society (2022) advises measuring it at least once in adult life, especially if heart disease runs in your family." },
    ],
    specialty: "Cardiovascular",
    usedToDiagnose: ["Dyslipidaemia"],
  },
  {
    key: "lft",
    name: "Liver Function Test (LFT)",
    alternateName: ["LFT", "Liver panel", "Liver function tests"],
    cluster: ["/liver-function-test-bangalore", "/liver-function-test"],
    canonical: null,
    descriptionTemplate: "Liver function test (LFT) for ₹{price} in Bengaluru: bilirubin, liver enzymes and proteins. Home collection (free above ₹1,000), report in {tat}, NABL lab.",
    h1: "Liver function test (LFT) in Bangalore",
    answerTemplate: "A liver function test (LFT) measures bilirubin, liver enzymes such as ALT, AST and ALP, and proteins such as albumin to show how your liver is working. Doctors use it for jaundice, fatty liver, hepatitis, alcohol use and medicine side effects. At QXL Diagnostics in Bengaluru it costs ₹{price} and is reported in about {tat}.",
    preparation: "Fasting isn't usually needed for an LFT alone. If it's booked with fasting tests such as a lipid profile or fasting sugar, fast 10–12 hours.",
    faqs: [
      { q: "Can an LFT detect fatty liver?", a: "Raised ALT or AST can point to fatty liver, but many people with fatty liver have normal LFT results. An ultrasound or other scan is usually needed, and your doctor will decide." },
      { q: "Do medicines affect LFT results?", a: "Yes. Some medicines, including certain TB drugs, statins, anti-epileptics and high doses of paracetamol, can raise liver enzymes. Tell your doctor everything you take, including herbal remedies." },
    ],
    specialty: "Gastroenterologic",
    usedToDiagnose: ["Liver disease", "Jaundice", "Fatty liver disease"],
  },
  {
    key: "kft",
    name: "Kidney Function Test (KFT)",
    alternateName: ["KFT", "Renal function test", "RFT"],
    cluster: ["/kidney-function-test-bangalore", "/kidney-function-test"],
    canonical: null,
    descriptionTemplate: "Kidney function test (KFT) for ₹{price} in Bengaluru: creatinine, urea and eGFR. Advised for diabetes and high BP. Home collection (free above ₹1,000), report in {tat}.",
    h1: "Kidney function test (KFT) in Bangalore",
    answerTemplate: "A kidney function test (KFT) checks how well your kidneys filter blood, using creatinine, urea and an estimated GFR (eGFR). It's advised regularly for people with diabetes or high blood pressure, the two commonest causes of kidney disease. At QXL Diagnostics in Bengaluru it costs ₹{price}, and the report is ready in about {tat}.",
    preparation: "No fasting needed unless it's booked with fasting tests. Avoid strenuous exercise the day before, as it can raise creatinine slightly.",
    faqs: [
      { q: "What is eGFR?", a: "eGFR estimates how much blood your kidneys filter each minute, worked out from your creatinine, age and sex. A value of 90 or more is normal; below 60 for three months or longer suggests chronic kidney disease." },
      { q: "Why should people with diabetes test their kidneys?", a: "Diabetes is a leading cause of kidney disease in India, and early damage has no symptoms. The American Diabetes Association advises checking eGFR and the urine albumin-to-creatinine ratio (UACR) at least once a year." },
    ],
    specialty: "Renal",
    usedToDiagnose: ["Chronic kidney disease", "Acute kidney injury"],
  },
];

/** Live values from your test catalogue (the same data as /api/tests-catalogue). */
export type CatalogueData = {
  /** Selling price in rupees, as shown on the page. */
  price: number;
  /** Report time as shown on the page, e.g. '6 hours' or 'same day'. */
  reportTime: string;
};

export const inr = (n: number): string => n.toLocaleString('en-IN');

export function fill(template: string, d: CatalogueData): string {
  return template.split('{price}').join(inr(d.price)).split('{tat}').join(d.reportTime);
}

const titleCase = (s: string): string => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** <title> for a test page: the longest pattern that fits in 60 characters. */
export function testTitle(t: TestCopy, d: CatalogueData): string {
  if (t.titleOverride) return fill(t.titleOverride, d);
  const price = inr(d.price);
  const options = [
    `${t.name} in Bangalore: ₹${price}, Report in ${titleCase(d.reportTime)} | QXL`,
    `${t.name} in Bangalore: ₹${price} | QXL Diagnostics`,
    `${t.name} in Bangalore: ₹${price} | QXL`,
  ];
  return options.find((o) => o.length <= 60) ?? options[options.length - 1];
}

export const testDescription = (t: TestCopy, d: CatalogueData): string => fill(t.descriptionTemplate, d);
export const testAnswer = (t: TestCopy, d: CatalogueData): string => fill(t.answerTemplate, d);
export const findTest = (key: string): TestCopy | undefined => TESTS.find((t) => t.key === key);
