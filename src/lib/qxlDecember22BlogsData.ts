// Patient guides added 22 December 2026. Each covers a question no other QXL post answers.
// Every post stays `review_pending: true` until the named clinical lead signs it off in
// src/data/review-register.json: never mark one reviewed on a doctor's behalf.
import type { BlogPost } from "./blogsData";

const IMG = "https://res.cloudinary.com/btjglif5/image/upload/f_auto,q_auto";
const ABOUT_LAB = `${IMG}/v1784150083/Assets-QXL/legacy-assets/image/about_lab.jpg`;
const IMMUNITY = `${IMG}/v1784150328/Assets-QXL/legacy-assets/image/slide_immunity_test_new.jpg`;
const KIDNEY = `${IMG}/v1784150333/Assets-QXL/legacy-assets/image/slide_liver_kidney.jpg`;
const ROUTINE = `${IMG}/v1784150388/Assets-QXL/legacy-assets/image/slide_lifestyle_routine.jpg`;

const MURUDA = { reviewer: "Dr. Shantakumar Muruda", reviewer_title: "MD (Medical Biochemistry), Founder & CEO, QXL Diagnostics" };
const PILLAI = { reviewer: "Dr. Ajitha Pillai", reviewer_title: "MD (Microbiology), Senior Consultant Microbiologist, QXL Diagnostics" };

const post = (p: Omit<BlogPost, "author" | "canonical_url" | "date" | "created_at">): BlogPost => ({
  ...p,
  canonical_url: `https://qxldiagnostics.com/blog/${p.slug}`,
  review_pending: true,
  author: "QXL Diagnostics Medical Editorial Team",
  date: "December 22, 2026",
  created_at: "2026-12-22T09:00:00+05:30",
  image_width: 1200,
  image_height: 675,
});

const GETTING_TESTED = `Samples can be collected at our laboratories in Kengeri and Yelahanka, or at home through [home sample collection](/home-blood-collection-bangalore), 6 AM to 9 PM every day. Home collection is free on orders above ₹1,000.`;

export const qxlDecember22Blogs: BlogPost[] = [
  post({
    id: "qxl-dec22-01",
    slug: "is-home-blood-test-accurate-as-lab",
    title: "Is a Blood Test at Home as Accurate as One at the Lab?",
    seo_title: "Is a Home Blood Test as Accurate as at the Lab? | QXL",
    meta_description: "A home blood sample is as reliable as one taken at the lab when it is drawn, labelled and transported correctly. What to check, and which tests need a lab visit.",
    category: "Preventive Health",
    ...MURUDA,
    keywords: ["is home blood test accurate", "home blood collection accuracy", "blood test at home Bangalore", "home sample collection safe", "phlebotomist at home Bengaluru"],
    excerpt: "The analyser does not know where your sample was drawn. What matters is how it is collected, labelled, stored and moved. Here is what to check during a home visit and which tests are better done at the lab.",
    image: ABOUT_LAB,
    image_alt: "Laboratory analyser processing home-collected blood samples at QXL Diagnostics Bengaluru",
    faqs: [
      { question: "Is a home-collected blood sample as accurate as one taken at the lab?", answer: "Yes, for most routine tests, provided a trained phlebotomist uses the right tubes, labels them in front of you and the sample reaches the laboratory in time and at the right temperature. The same analysers test both." },
      { question: "Which tests are better done at the laboratory?", answer: "Tests with very short sample stability, timed or stimulation tests that need supervision, and samples such as biopsies or spinal fluid. Ask before booking if your request includes a specialised test." },
      { question: "What should I check during a home visit?", answer: "Check the phlebotomist's identity, that needles and tubes are sealed and opened in front of you, and that every tube is labelled with your name before the phlebotomist leaves." },
      { question: "What happens if a sample is damaged on the way?", answer: "A sample that is clotted, haemolysed or insufficient should be rejected and collected again. A repeat request protects you from a wrong result." },
    ],
    content: `> **Quick answer:** **Yes. For most routine blood tests, a sample taken at home is as reliable as one taken at the lab**, because the same analysers test both. Accuracy depends on **how the sample is drawn, labelled, stored and transported**, not on the room you sit in. A few tests with short stability, timed sampling or special procedures are better done at the laboratory.

## What decides accuracy

Many laboratory errors happen **before** the sample reaches the analyser. These steps matter most:

| Step | What good practice looks like |
|---|---|
| Identity | Your name and age are confirmed, and tubes are labelled beside you |
| Tubes | The correct tube for each test, filled in the right order and to the mark |
| Drawing | Tourniquet not left on too long; tubes gently inverted, not shaken |
| Transport | An insulated carrier, with the time of collection recorded |
| Checks at the lab | Clotted, haemolysed or short samples are rejected, not reported |

## Tests that travel well, and tests that need care

**Usually suitable at home:** [CBC](/cbc-test-bangalore), [HbA1c](/hba1c), [thyroid profile](/thyroid-profile), [lipid profile](/lipid-profile), [vitamin D](/vitamin-d), [vitamin B12](/vitamin-b12), [liver](/liver-function-test) and [kidney function](/kidney-function-test).

**Need extra care:** glucose and potassium change if blood sits unseparated for a long time, and [ACTH](/acth-test) needs chilled, rapid handling. Ask how these will be transported.

**Better at a centre or hospital:** supervised hormone stimulation tests, spinal fluid and biopsies.

## Five things to check during your home visit

1. The phlebotomist shows identification.
2. The needle and tubes are sealed and opened in front of you.
3. Your name is on every tube before they leave.
4. You are asked about fasting, medicines and biotin supplements.
5. You are told when to expect the report.

## Why two results can differ slightly

Small differences between two samples are normal. Meals, exercise, time of day and the method used all have an effect. Compare results from the same laboratory where you can, and read our guide on [reference ranges and flags](/blog/how-to-read-blood-test-report-reference-ranges-flags).

## Getting tested with QXL Diagnostics

${GETTING_TESTED} See [blood tests at home by area](/blood-test-at-home).

## Sources

- [MedlinePlus: How to prepare for a lab test](https://medlineplus.gov/lab-tests/how-to-prepare-for-a-lab-test/)
- [MedlinePlus: How to understand your lab results](https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/)
`,
  }),
  post({
    id: "qxl-dec22-02",
    slug: "low-platelet-count-causes-when-to-worry",
    title: "Low Platelet Count: Causes, Levels and When to Worry",
    seo_title: "Low Platelet Count: Causes & When to Worry | QXL",
    meta_description: "What a low platelet count means, common causes including dengue, why a machine count can be falsely low, and the bleeding signs that need emergency care.",
    category: "Haematology",
    ...MURUDA,
    keywords: ["low platelet count", "platelet count normal range", "thrombocytopenia causes", "dengue platelet count", "platelet count test Bangalore"],
    excerpt: "A low platelet count can follow a viral fever, a medicine or simple clumping in the tube. The number matters, but bleeding, the trend and the cause matter more.",
    image: IMMUNITY,
    image_alt: "Platelet count measured as part of a complete blood count in Bengaluru",
    faqs: [
      { question: "What is a normal platelet count?", answer: "Most adult laboratories use about 1.5 to 4.1 lakh per microlitre (150,000 to 410,000). Use the range printed on your own report." },
      { question: "At what platelet count does bleeding become likely?", answer: "Serious spontaneous bleeding is uncommon until counts are very low, often below 10,000 to 20,000 per microlitre, but fever, infection, medicines and other illness change the risk. A doctor must judge this, not the number alone." },
      { question: "Can a low platelet count be a false result?", answer: "Yes. In some people platelets clump in the EDTA tube, so the machine counts too few. A peripheral smear, or a repeat sample in a citrate tube, can show this." },
      { question: "Do papaya leaf or other home remedies raise platelets?", answer: "Do not rely on them in place of medical care. In dengue, platelets usually recover on their own as the illness settles; fluids, monitoring and watching for warning signs matter most." },
    ],
    content: `> **Quick answer:** A normal adult platelet count is about **1.5–4.1 lakh per µL**. A mildly low count is common after **viral infections** and often recovers. **Dengue, medicines, liver disease, immune conditions, vitamin B12 or folate deficiency and bone marrow disorders** are other causes. Go to hospital for **bleeding, black stools, severe headache, drowsiness or severe abdominal pain, whatever the count**.

## What platelets do

Platelets are small blood cells that help seal injured vessels. They are counted in a [complete blood count (CBC)](/cbc-test-bangalore). A low count is called **thrombocytopenia**.

## How to read the number

| Platelet count (per µL) | What it may mean |
|---|---|
| 1.5–4.1 lakh | Usual adult range |
| 1–1.5 lakh | Mildly low; usually repeated and explained |
| 50,000–1 lakh | Needs a medical review; tell your doctor before surgery or dental work |
| Below 50,000 | Prompt medical assessment |
| Below 20,000 | Urgent hospital assessment |

These bands are a guide. **A falling trend, fever or bleeding matters more than one value.**

## Common causes

- **Infections:** dengue, malaria, other viral fevers and severe bacterial infection
- **Medicines:** heparin, some antibiotics, anti-seizure medicines and chemotherapy
- **Immune thrombocytopenia (ITP)** and lupus
- **Liver disease** or an enlarged spleen
- **Vitamin B12 or folate deficiency**, or alcohol excess
- **Pregnancy**, usually mild, but it always needs review
- **Bone marrow disorders**, especially if red or white cells are abnormal too

## Could the result be false?

Yes. Platelets can **clump in the EDTA tube** and be counted as too few. If the count does not fit how you feel, ask about a [peripheral smear](/blog/cbc-peripheral-smear-bengaluru) or a repeat sample before worrying.

## Low platelets in dengue

Platelets often fall between days 3 and 7, around the time the fever drops. This is also when warning signs appear. Testing depends on the day of illness: see [NS1, IgM or PCR](/blog/dengue-ns1-igm-pcr-when-to-test). **Avoid aspirin and ibuprofen** unless your doctor advises them, as they can increase bleeding.

## Go to a hospital now if there is

- Bleeding from the nose or gums that does not stop, or blood in urine, stool or vomit
- Severe headache, confusion or drowsiness
- Severe abdominal pain or repeated vomiting
- New widespread pinpoint red spots or large bruises
- Cold, clammy skin or fainting

## Getting tested with QXL Diagnostics

A platelet count is part of the [CBC](/cbc-test-bangalore). ${GETTING_TESTED} Do not wait for a home visit if you have any sign above.

## Source

- [MedlinePlus: Platelet tests](https://medlineplus.gov/lab-tests/platelet-tests/)
`,
  }),
  post({
    id: "qxl-dec22-03",
    slug: "esr-vs-crp-test-difference",
    title: "ESR vs CRP: What Is the Difference and Which Test Do You Need?",
    seo_title: "ESR vs CRP Test: Difference & Which You Need | QXL",
    meta_description: "ESR and CRP both show inflammation. CRP rises and falls within days; ESR changes over weeks and is affected by anaemia, age and pregnancy. When doctors use each.",
    category: "Preventive Health",
    ...MURUDA,
    keywords: ["ESR vs CRP", "difference between ESR and CRP", "high ESR meaning", "high CRP meaning", "CRP test Bangalore", "ESR test Bangalore"],
    excerpt: "Both tests show that inflammation is present, but neither says where or why. CRP reacts quickly and ESR slowly, which is why doctors sometimes ask for both.",
    image: IMMUNITY,
    image_alt: "ESR and CRP blood tests compared for inflammation, QXL Diagnostics Bengaluru",
    faqs: [
      { question: "Which is better, ESR or CRP?", answer: "Neither is better for everyone. CRP follows recent infection or inflammation more closely. ESR can help in some long-running conditions, such as polymyalgia rheumatica and giant cell arteritis. Doctors sometimes request both." },
      { question: "Can ESR be high and CRP normal?", answer: "Yes. Anaemia, older age, pregnancy, kidney disease and raised blood proteins can increase ESR without active inflammation. A doctor may check haemoglobin or protein tests." },
      { question: "Does a high CRP mean cancer?", answer: "Not by itself. Infection, injury, surgery and inflammatory disease are far more common causes. CRP cannot diagnose or exclude cancer." },
      { question: "Is hs-CRP the same as CRP?", answer: "It measures the same protein at much lower levels. hs-CRP is used to help estimate heart risk in people who are otherwise well, not to follow an infection." },
    ],
    content: `> **Quick answer:** **CRP rises within hours and falls within days**, so it follows recent infection or inflammation. **ESR changes slowly over days to weeks** and is also affected by **anaemia, age and pregnancy**. Both show that inflammation may be present. **Neither shows the cause.**

## ESR and CRP side by side

| | CRP | ESR |
|---|---|---|
| What it measures | A protein made by the liver | How fast red cells settle in one hour |
| Starts to rise | Within about 6–12 hours | Over one to several days |
| Returns to normal | Days after the cause settles | Often weeks |
| Affected by | Obesity, smoking, liver function | Anaemia, age, pregnancy, blood proteins, red cell shape |
| Usual unit | mg/L | mm in the first hour |
| Fasting | Not needed | Not needed |

Check the unit on your report: some laboratories report CRP in mg/dL, and 1 mg/dL equals 10 mg/L.

## When doctors ask for each test

- **Suspected or treated infection:** [CRP](/crp), often with a [CBC](/cbc-test-bangalore)
- **Joint pain and stiffness:** both, with [rheumatoid factor](/rheumatoid-factor-test) and [anti-CCP](/anti-ccp-test) when indicated
- **New headache or scalp tenderness after 50:** urgent ESR and CRP, because giant cell arteritis can threaten sight
- **Heart risk in a well person:** [hs-CRP](/hs-crp), not standard CRP

## Why the two can disagree

**High CRP, normal ESR:** often an early infection, because ESR has not caught up.

**High ESR, normal CRP:** recovery from an illness, anaemia, pregnancy, older age or raised immunoglobulins. If it persists without explanation, a doctor may consider [serum protein electrophoresis](/spep).

## What these tests cannot tell you

They cannot name an infection, tell viral from bacterial illness with certainty, or diagnose arthritis or cancer. A normal result does not rule out disease. Results need your symptoms and examination.

## Getting tested with QXL Diagnostics

Book an [ESR](/erythrocyte-sedimentation-rate) or [CRP](/crp) test. ${GETTING_TESTED}

## Sources

- [MedlinePlus: C-reactive protein (CRP) test](https://medlineplus.gov/lab-tests/c-reactive-protein-crp-test/)
- [MedlinePlus: Erythrocyte sedimentation rate (ESR)](https://medlineplus.gov/lab-tests/erythrocyte-sedimentation-rate-esr/)
`,
  }),
  post({
    id: "qxl-dec22-04",
    slug: "sodium-potassium-electrolyte-test-high-low-meaning",
    title: "Electrolyte Test: What High or Low Sodium and Potassium Mean",
    seo_title: "Electrolyte Test: High or Low Sodium, Potassium | QXL",
    meta_description: "Normal sodium and potassium ranges, common causes of high and low results, why potassium can be falsely high, and symptoms that need emergency care.",
    category: "Liver & Kidney",
    ...MURUDA,
    keywords: ["electrolyte test", "low sodium meaning", "high potassium causes", "sodium potassium normal range", "serum electrolytes test Bangalore"],
    excerpt: "Sodium and potassium keep nerves, muscles and the heart working. Many abnormal results come from medicines, dehydration or kidney problems, and some come from the sample itself.",
    image: KIDNEY,
    image_alt: "Serum electrolyte test for sodium and potassium, QXL Diagnostics Bengaluru",
    faqs: [
      { question: "What is the normal range for sodium and potassium?", answer: "Typical adult ranges are 135 to 145 mmol/L for sodium and about 3.5 to 5.0 mmol/L for potassium. Laboratories differ slightly, so use the range on your report." },
      { question: "Can potassium be high because of the sample?", answer: "Yes. Red cells contain a lot of potassium. If they break during collection or transport, or if the sample waits too long, the result can be falsely high. An unexpected value is often repeated." },
      { question: "Should I eat more salt if my sodium is low?", answer: "Not without medical advice. Low sodium is often a problem of too much water, a medicine or another illness, and correcting it too quickly can be dangerous." },
      { question: "Do I need to fast for an electrolyte test?", answer: "Fasting is not usually needed for electrolytes alone. Follow the instructions for any other test booked with it, and keep drinking water normally." },
    ],
    content: `> **Quick answer:** Typical adult ranges are **sodium 135–145 mmol/L** and **potassium 3.5–5.0 mmol/L**. Common causes of abnormal results are **vomiting, diarrhoea, blood pressure medicines, kidney disease and dehydration**. Potassium can also be **falsely high** if red cells break in the tube. **Confusion, fits, severe weakness, fainting or palpitations need emergency care.**

## What the electrolyte panel measures

| Electrolyte | Typical adult range | Main role |
|---|---|---|
| Sodium | 135–145 mmol/L | Water balance, nerve function |
| Potassium | 3.5–5.0 mmol/L | Heart rhythm, muscle function |
| Chloride | 98–107 mmol/L | Fluid and acid balance |

The [electrolyte panel](/electrolytes) is often requested with a [kidney function test](/kidney-function-test).

## Low sodium (hyponatraemia)

**Common causes:** water tablets (especially thiazides), some antidepressants and anti-seizure medicines, vomiting or diarrhoea, heart, liver or kidney disease, and drinking far more water than the body can clear.

**Symptoms:** nausea, headache, tiredness and unsteadiness. Severe cases cause confusion, fits or drowsiness.

## High sodium (hypernatraemia)

Usually a sign of **too little water**, especially in older adults, infants and people who cannot drink freely.

## Low potassium (hypokalaemia)

**Common causes:** diarrhoea, vomiting, water tablets, and low [magnesium](/magnesium). With high blood pressure, a doctor may check the [aldosterone-renin ratio](/aldosterone-renin-ratio-test).

**Symptoms:** muscle weakness, cramps, constipation and palpitations.

## High potassium (hyperkalaemia)

**Common causes:** kidney disease, ACE inhibitors, ARBs, spironolactone, potassium supplements and **potassium-based salt substitutes**.

It may cause **no symptoms** until it affects the heart. A clearly raised value should be discussed with a doctor **the same day**.

### Could it be a false high?

Yes. Broken red cells, repeated fist clenching during the draw, or delay in separating the sample can all raise potassium. The laboratory may comment on haemolysis and ask for a repeat.

## Before the test

- Do not stop prescribed medicines on your own.
- Tell the phlebotomist about water tablets, blood pressure medicines and supplements.
- Mention recent vomiting, diarrhoea or IV fluids.

## Go to a hospital now for

Confusion, a fit, fainting, severe weakness, chest pain, an irregular heartbeat, or very little urine.

## Getting tested with QXL Diagnostics

${GETTING_TESTED}

## Sources

- [MedlinePlus: Sodium blood test](https://medlineplus.gov/lab-tests/sodium-blood-test/)
- [MedlinePlus: Potassium blood test](https://medlineplus.gov/lab-tests/potassium-blood-test/)
- [MedlinePlus: Electrolyte panel](https://medlineplus.gov/lab-tests/electrolyte-panel/)
`,
  }),
  post({
    id: "qxl-dec22-05",
    slug: "24-hour-urine-collection-how-to-collect",
    title: "How to Collect a 24-Hour Urine Sample Correctly: Step by Step",
    seo_title: "24-Hour Urine Collection: Step-by-Step Guide | QXL",
    meta_description: "How to collect a 24-hour urine sample: discard the first morning urine, collect everything for 24 hours, store it cool, and what to do if you miss one.",
    category: "Liver & Kidney",
    ...MURUDA,
    keywords: ["24 hour urine collection", "how to collect 24 hour urine", "24 hour urine protein test", "24 hour urine test Bangalore", "urine collection instructions"],
    excerpt: "A 24-hour urine test is only as good as the collection. One missed sample can make the result wrong. Follow these steps, and start again if you miss one.",
    image: ROUTINE,
    image_alt: "Step-by-step 24-hour urine collection guide, QXL Diagnostics Bengaluru",
    faqs: [
      { question: "Do I include the first morning urine?", answer: "Not on day one. Empty your bladder, discard that urine and note the time. On day two, pass urine at the same time and add it to the container. That completes 24 hours." },
      { question: "What if I miss one sample?", answer: "Tell the laboratory and start again with a new container on another day. A missed sample makes the total too low." },
      { question: "Can I collect during my period?", answer: "It is better to wait if the test allows it, because blood can affect protein results. Ask your doctor if the test is urgent." },
      { question: "Do I have to stay at home for 24 hours?", answer: "It is easier. Choose a day when you will be at home, or carry a clean collection jug and keep the container cool." },
    ],
    content: `> **Quick answer:** On day one, **pass urine, throw it away and note the time**. From then on, **collect every drop for 24 hours**. On day two, **pass urine at the same time and add it**. Keep the closed container **cool**. If you miss one, **start again**.

## Before you start

- Collect the container from the laboratory. **Some tests need a preservative**, so do not use your own bottle unless told to.
- If the container has a preservative, **do not rinse it, touch it or pass urine directly into it**. It may be an acid.
- Ask whether you should avoid any food, medicine or supplement. Do not stop prescribed medicines on your own.
- Choose a day at home, and drink your usual amount.

## Step by step

1. **Day 1, on waking (for example 7 AM):** empty your bladder into the toilet. Write down the time. This is the start.
2. **For the rest of the day and night:** collect **all** urine in a clean jug and pour it into the container.
3. **Before passing stool:** pass urine into the jug first, so none is lost.
4. Keep the container closed and in a **refrigerator or a cool box with ice packs**, unless told otherwise.
5. **Day 2, at the same time (7 AM):** empty your bladder and **add this urine**. This is the end.
6. Write your name, and the start and finish date and time, on the label.
7. Send it to the laboratory the same day.

## Common mistakes

| Mistake | Effect |
|---|---|
| Including the first morning urine on day 1 | Total too high |
| Missing one sample | Total too low |
| Collecting for more or less than 24 hours | Unreliable result |
| Leaving the container warm | Some substances break down |
| Using the wrong container | Sample may be rejected |

Laboratories often measure [24-hour urine creatinine](/24-hour-urine-creatinine) to judge whether the collection was complete.

## Is a 24-hour collection always needed?

No. For protein or albumin, a **spot urine ratio** is often enough and much easier. Ask your doctor whether a [urine albumin-creatinine ratio](/urine-microalbumin) would answer the question. A timed collection is still used for kidney stone risk, some hormones and selected protein tests.

## What it is used for

- Protein loss: [24-hour urine protein/creatinine ratio](/24-hour-urine-protein-creatinine-ratio)
- Kidney stone risk: [24-hour urine oxalate](/24-hour-urine-oxalate)
- More in our [kidney and urine test guides](/test-guides/kidney)

## Getting tested with QXL Diagnostics

Call [+91 9964 639 639](tel:+919964639639) before you start, so we can confirm the right container and pick-up time. ${GETTING_TESTED}

## Source

- [MedlinePlus: Protein in urine](https://medlineplus.gov/lab-tests/protein-in-urine/)
`,
  }),
  post({
    id: "qxl-dec22-06",
    slug: "malaria-test-smear-vs-rapid-antigen-bengaluru",
    title: "Malaria Test: Blood Smear vs Rapid Antigen, and When to Repeat It",
    seo_title: "Malaria Test: Smear vs Rapid Antigen Test | QXL",
    meta_description: "Fever after travel? How malaria blood smears and rapid antigen tests differ, why one negative test may not be enough, and signs that need hospital care.",
    category: "Infectious Diseases",
    ...PILLAI,
    keywords: ["malaria test", "malaria smear vs rapid test", "malaria test Bangalore", "malaria parasite test", "fever after travel test"],
    excerpt: "Malaria is treatable, but some types become severe quickly. A smear shows the parasite, a rapid test finds its proteins, and one negative result does not always end the search.",
    image: IMMUNITY,
    image_alt: "Malaria parasite blood test in Bengaluru, QXL Diagnostics",
    faqs: [
      { question: "When should I get a malaria test?", answer: "As soon as possible if you have fever and live in, or recently travelled to, an area with malaria. Do not wait for the fever to follow a pattern." },
      { question: "Can a malaria test be negative when I have malaria?", answer: "Yes, especially early in the illness or after some treatment. If suspicion remains, doctors usually repeat blood smears every 12 to 24 hours, for a total of three sets." },
      { question: "Is a rapid test enough?", answer: "It gives a quick answer, but it does not measure how many parasites are present. A blood smear is used to confirm the type and count, which guide treatment." },
      { question: "Do I need to fast for a malaria test?", answer: "No. The sample can be taken at any time, and testing should not be delayed." },
    ],
    content: `> **Quick answer:** Get tested **the same day** if you have **fever after being in a malaria area**. A **blood smear** shows the parasite, its type and how many there are. A **rapid antigen test** is faster but gives less detail. **One negative test does not always rule malaria out**: if suspicion remains, it is repeated every 12–24 hours.

## Smear and rapid test compared

| | Blood smear (microscopy) | Rapid antigen test |
|---|---|---|
| Looks for | The parasite itself | Parasite proteins |
| Shows the type | Yes, with an experienced reader | Partly |
| Shows how many parasites | Yes | No |
| After treatment | Follows clearance | Some tests stay positive for weeks |
| Main limit | Depends on skill and parasite number | Can miss low counts and some types |

## Who should be tested

- Fever with chills, sweating, headache or body ache **and** travel to or residence in an area with malaria
- Fever **weeks or months** after such travel, because *Plasmodium vivax* can relapse
- Unexplained fever in pregnancy or in a young child after possible exposure

## Malaria, dengue or typhoid?

Early symptoms overlap, so doctors often request more than one test:

- [Malaria parasite test](/malaria-parasite)
- [Dengue NS1 antigen](/dengue-ns1-antigen) in the first days of fever: see [which dengue test and when](/blog/dengue-ns1-igm-pcr-when-to-test)
- [CBC](/cbc-test-bangalore), as platelets may be low in both malaria and dengue
- Blood culture for suspected typhoid: see [typhoid testing](/blog/typhoid-fever-testing-bangalore-widal-vs-typhidot-blood-culture)

## If the test is positive

Contact a doctor **immediately**. Treatment depends on the type of malaria, its severity, pregnancy and other conditions. Some medicines need a **G6PD test** first. Do not treat yourself with leftover tablets.

## Go to a hospital now for

- Confusion, drowsiness or a fit
- Difficulty breathing
- Yellow eyes, dark urine or very little urine
- Repeated vomiting or being unable to drink
- Fever in pregnancy or in an infant

## Prevention

Use mosquito nets and repellent, empty standing water, and ask a doctor about preventive medicine **before** travelling to a high-risk area.

## Getting tested with QXL Diagnostics

Book a [malaria parasite test](/malaria-parasite). ${GETTING_TESTED} If you have a danger sign, go to a hospital first.

## Source

- [MedlinePlus: Malaria tests](https://medlineplus.gov/lab-tests/malaria-tests/)
`,
  }),
];
