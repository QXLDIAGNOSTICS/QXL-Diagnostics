import { serverApi } from "@/lib/serverApi";
import type { Speciality, SpecialityProfile } from "@/lib/api";
import fallbackSpecialities from "@/data/specialitiesFallback.json";
import { getDynamicPageData } from "@/lib/seoPages/dynamicPageResolver";

/** Name, price, report time and sample come from the test page, so a hub can never disagree with it. */
function testProfile(slug: string, name: string, tests: string): SpecialityProfile {
  const page = getDynamicPageData(slug);
  if (!page) throw new Error(`Speciality hub links to an unknown test: ${slug}`);
  return {
    name,
    tests,
    tat: page.turnaroundTime,
    sample: page.sampleType,
    price: Number(String(page.price).replace(/[^\d.]/g, "")) || null,
    href: `/${slug}`,
  };
}

const enquiry = (name: string, tests: string, sample: string, href: string): SpecialityProfile => ({
  name, tests, sample, href, tat: "Confirmed when you enquire", price: null,
});

const WHY_CHOOSE = [
  { title: "Doctor-led laboratory", desc: "Consultants in biochemistry, microbiology and pathology lead testing and reporting." },
  { title: "ISO 15189:2022 laboratories", desc: "NABL accreditation applies to the tests in each laboratory's approved scope." },
];

type Hub = Pick<Speciality, "slug" | "name" | "hero_title" | "hero_description" | "intro" | "who_should_take" | "profiles" | "clinician_notes" | "disclaimer" | "callout" | "faqs" | "seo_title" | "seo_description">
  & { imagesFrom: string };

/** Hubs the CMS does not have yet. A CMS speciality with the same slug replaces the one here. */
const HUBS: Hub[] = [
  {
    slug: "autoimmune",
    imagesFrom: "bone-disorders",
    name: "Autoimmune & Rheumatology",
    hero_title: "Autoimmune and Rheumatology Tests in Bengaluru",
    hero_description: "ANA, ENA, anti-dsDNA, anti-CCP, ANCA and complement tests, with the method and limits of each explained.",
    intro: "Autoimmune tests look for antibodies that react with the body's own tissues. They support a diagnosis made from symptoms and examination. A positive antibody alone is not a diagnosis, and a negative one does not always exclude disease.",
    who_should_take: [
      "People with joint pain, swelling or morning stiffness that a doctor is investigating",
      "People with an unexplained rash, mouth ulcers, dry eyes or colour change in the fingers",
      "People with kidney, lung or nerve problems in which a doctor suspects vasculitis",
      "Patients already diagnosed whose specialist is following disease activity",
    ],
    profiles: [
      testProfile("ana-ifa-test", "ANA by HEp-2 immunofluorescence", "First-line ANA method; reports titre and staining pattern"),
      testProfile("ana-test", "ANA screen", "Initial screen for antinuclear antibodies"),
      testProfile("ana-profile", "ANA profile", "Identifies individual antinuclear antibodies after a positive screen"),
      testProfile("ena-profile", "ENA profile", "Antibodies to extractable nuclear antigens"),
      testProfile("anti-dsdna-test", "Anti-dsDNA antibody", "Used when lupus is suspected, and in follow-up"),
      testProfile("anti-ccp-test", "Anti-CCP antibody", "Used when rheumatoid arthritis is suspected"),
      testProfile("rheumatoid-factor-test", "Rheumatoid factor", "Interpreted with anti-CCP and examination"),
      testProfile("anca-pr3-mpo-test", "ANCA with PR3 and MPO", "Used when small-vessel vasculitis is suspected"),
      testProfile("complement-c3-c4-test", "Complement C3 and C4", "May fall when immune complexes are active"),
    ],
    clinician_notes: [
      "Immunofluorescence gives a titre and pattern; immunoblot identifies specific antibodies. The two methods can disagree.",
      "Low-titre ANA is found in many healthy people, more often with age. Request ANA when the clinical picture suggests connective tissue disease, not for general tiredness.",
      "Follow anti-dsDNA and complement over time with the same method where possible.",
    ],
    disclaimer: "These tests support a doctor's assessment. Do not start or stop treatment because of an antibody result.",
    callout: null,
    faqs: [
      { q: "Does a positive ANA mean I have lupus?", a: "No. Many healthy people have a low-level positive ANA. Doctors look at the titre, pattern, symptoms and more specific antibodies before considering a diagnosis." },
      { q: "What is the difference between ANA by IFA and an ANA profile?", a: "IFA screens for antinuclear antibodies and reports a titre and pattern. The profile tests for named antibodies, usually after a positive screen." },
      { q: "Do I need to fast for autoimmune tests?", a: "Fasting is not usually needed. Tell us about your medicines, and do not stop any without your doctor's advice." },
      { q: "Which doctor should interpret the results?", a: "A rheumatologist, or the specialist who requested the tests." },
    ],
    seo_title: "Autoimmune Tests in Bengaluru: ANA, ENA, ANCA",
    seo_description: "ANA by IFA, ANA profile, ENA, anti-dsDNA, anti-CCP, ANCA and complement tests in Bengaluru, with prices, report times and what a positive result really means.",
  },
  {
    slug: "allergy-testing",
    imagesFrom: "gastroenterology",
    name: "Allergy Testing",
    hero_title: "Allergy Blood Tests in Bengaluru",
    hero_description: "Total IgE, allergen-specific IgE and allergy profile tests, and why IgG food panels do not diagnose allergy.",
    intro: "An allergy blood test measures IgE antibodies to a substance. A positive result shows sensitisation, which means the body has made the antibody. It becomes an allergy only when it matches real symptoms after exposure.",
    who_should_take: [
      "People with sneezing, wheeze or itchy eyes that follow exposure to dust, pollen or pets",
      "People with hives, swelling or vomiting soon after a particular food",
      "People who cannot stop antihistamines or have a skin condition that prevents skin testing",
    ],
    profiles: [
      testProfile("specific-ige-test", "Allergen-specific IgE", "Tests for one named allergen, chosen from your history"),
      testProfile("allergy-profile-test", "Allergy profile", "Specific IgE to a panel of common allergens"),
      testProfile("total-ige-test", "Total IgE", "Overall IgE level; does not name the allergen"),
    ],
    clinician_notes: [
      "Choose allergens from the history. Broad panels without a history produce positive results that do not matter clinically.",
      "The IgE level does not reliably predict how severe a reaction will be.",
      "Food-specific IgG reflects exposure to a food. It is not recommended for diagnosing food allergy or intolerance.",
    ],
    disclaimer: "Swelling of the tongue or throat, difficulty breathing or collapse after exposure is an emergency. Call 112. Do not wait for a test.",
    callout: null,
    faqs: [
      { q: "Can a blood test confirm a food allergy?", a: "Not alone. Specific IgE supports the diagnosis when it matches your symptoms. An allergist may advise a supervised food challenge." },
      { q: "Is an IgG food test an allergy test?", a: "No. IgG shows that you have eaten a food. It does not diagnose allergy or intolerance, and should not be used alone to remove foods from your diet." },
      { q: "Should I stop antihistamines before the blood test?", a: "Antihistamines do not usually affect IgE blood tests. They do affect skin prick tests." },
      { q: "Can allergy tests be done in children?", a: "Yes, when a doctor advises them. The choice of allergens should follow the child's symptoms." },
    ],
    seo_title: "Allergy Test in Bengaluru: Specific IgE & Profile",
    seo_description: "Allergy blood tests in Bengaluru: specific IgE, total IgE and allergy profile, with prices and report times, and why IgG food panels do not diagnose allergy.",
  },
  {
    slug: "molecular-diagnostics",
    imagesFrom: "infectious-diseases",
    name: "Molecular Diagnostics (PCR)",
    hero_title: "Molecular Diagnostics and PCR Tests in Bengaluru",
    hero_description: "PCR tests for tuberculosis, influenza, respiratory viruses and sexually transmitted infections.",
    intro: "PCR and other nucleic acid tests look for the genetic material of a germ. They can find some infections earlier than antibody tests. The right sample, taken at the right time, matters as much as the method.",
    who_should_take: [
      "People whose doctor suspects tuberculosis",
      "High-risk or seriously ill people with a respiratory infection",
      "People with symptoms of, or possible exposure to, a sexually transmitted infection",
    ],
    profiles: [
      testProfile("tb-pcr-cbnaat-test", "TB PCR / CBNAAT", "Detects tuberculosis bacteria and looks for rifampicin resistance"),
      testProfile("respiratory-multiplex-pcr-panel", "Respiratory multiplex PCR panel", "Looks for several respiratory viruses and bacteria in one swab"),
      testProfile("h1n1-pcr-test", "Influenza A (H1N1) RT-PCR", "Confirms influenza A (H1N1) early in the illness"),
    ],
    clinician_notes: [
      "A negative PCR does not exclude infection if the sample was poor, taken late or from the wrong site.",
      "PCR can stay positive after successful treatment because it detects genetic material from dead organisms.",
      "Send culture as well when antibiotic susceptibility is needed.",
    ],
    disclaimer: "Breathing difficulty, confusion or chest pain needs emergency care, not a laboratory test.",
    callout: {
      badge: "Confidential",
      note: "Sexual health",
      title: "Chlamydia and gonorrhoea PCR",
      text: "Sexually transmitted infection PCR tests have their own page, with sample types, window periods and privacy information.",
      link: "/tests/chlamydia-gonorrhea-pcr",
      link_label: "View STI PCR tests",
    },
    faqs: [
      { q: "What is a PCR test?", a: "PCR copies tiny amounts of genetic material so that a germ can be detected. It is used on swabs, sputum, urine, blood and other samples." },
      { q: "Is PCR better than an antibody test?", a: "They answer different questions. PCR looks for the germ now. Antibody tests show the immune response, which may take days or weeks to appear." },
      { q: "Can a PCR test be negative when I am infected?", a: "Yes, if the sample is taken too early, too late or from the wrong site. Your doctor may repeat it." },
    ],
    seo_title: "PCR Tests in Bengaluru: TB, Flu, Respiratory & STI",
    seo_description: "Molecular PCR tests in Bengaluru for TB, influenza, respiratory infections and STIs, with sample types, prices, report times and what a negative result means.",
  },
  {
    slug: "histopathology",
    imagesFrom: "oncology",
    name: "Histopathology & Cytology",
    hero_title: "Histopathology and Cytology in Bengaluru",
    hero_description: "Biopsy, cytology and immunohistochemistry, led by a consultant histopathologist.",
    intro: "Histopathology examines tissue under a microscope. Cytology examines cells. A doctor takes the sample. The laboratory processes it, stains it and reports what the pathologist sees.",
    who_should_take: [
      "Patients whose doctor has taken, or plans to take, a biopsy",
      "People advised to have a needle test (FNAC) for a lump",
      "Women due for cervical screening",
      "Hospitals and clinics sending surgical specimens",
    ],
    profiles: [
      enquiry("Biopsy and surgical histopathology", "Microscopic examination of tissue", "Tissue in 10% neutral buffered formalin", "/blog/biopsy-histopathology-bengaluru"),
      enquiry("Cytology, FNAC and Pap smear", "Examination of cells from a needle sample, fluid or cervical smear", "Slides or fluid, depending on the test", "/blog/cytology-fnac-pap-bengaluru"),
      enquiry("Breast immunohistochemistry panel", "Tissue markers that help guide breast cancer treatment", "Formalin-fixed, paraffin-embedded tissue block", "/blog/breast-ihc-panel-bengaluru"),
    ],
    clinician_notes: [
      "Use a leak-proof container with about ten times as much 10% neutral buffered formalin as tissue. Do not use saline for routine histology.",
      "Label the container, not only the lid, with patient name, site and side, and time of fixation.",
      "Send clinical details, imaging findings and earlier biopsy reports. Call before sending fresh or frozen tissue.",
    ],
    disclaimer: "Biopsies and needle tests are done by a doctor and are not part of home collection. Call to confirm availability and report time before sending a specimen.",
    callout: null,
    faqs: [
      { q: "Can a biopsy be collected at home?", a: "No. A doctor takes a biopsy in a clinic or hospital. The specimen is then sent to the laboratory." },
      { q: "How long does a biopsy report take?", a: "It depends on the size of the specimen and whether special stains are needed. Ask for the expected time when you send it." },
      { q: "Does having a biopsy mean I have cancer?", a: "No. Biopsies are also used for inflammation, infection and benign growths." },
      { q: "Can I ask for a second opinion?", a: "Yes. Slides and tissue blocks can usually be reviewed by another pathologist. Contact the laboratory to arrange this." },
    ],
    seo_title: "Histopathology, Biopsy & Cytology in Bengaluru",
    seo_description: "Biopsy, FNAC, Pap smear and immunohistochemistry in Bengaluru: how to send a specimen, what the report shows and how to confirm report time.",
  },
];

const cmsSnapshot = fallbackSpecialities as unknown as Speciality[];

const LOCAL_HUBS: Speciality[] = HUBS.map(({ imagesFrom, ...hub }, i) => {
  const images = cmsSnapshot.find((s) => s.slug === imagesFrom);
  return {
    ...hub,
    id: `local-${hub.slug}`,
    card_image_url: images?.card_image_url ?? null,
    hero_image_url: images?.hero_image_url ?? null,
    why_choose: WHY_CHOOSE,
    cta_title: `Ask about ${hub.name}`,
    cta_text: "Call or message us with your prescription and we will confirm the right test, sample and report time.",
    help_title: null,
    help_text: null,
    directory: null,
    is_active: true,
    sort_order: 100 + i,
  };
});

/** CMS specialities (or the bundled snapshot if the API is unreachable) plus the hubs above. */
export async function loadSpecialities(): Promise<Speciality[]> {
  const live = await serverApi.specialities.list();
  const cms = live.length > 0 ? live : cmsSnapshot;
  const known = new Set(cms.map((s) => s.slug));
  return [...cms, ...LOCAL_HUBS.filter((h) => !known.has(h.slug))];
}
