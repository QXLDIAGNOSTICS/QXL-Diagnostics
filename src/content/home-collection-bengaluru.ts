/**
 * QXL Diagnostics — Bengaluru Home Blood Sample Collection (/locations)
 *
 * Page copy for the /locations hub. Marketing can edit wording here without touching
 * layout code (src/components/locations/HomeCollectionBengaluru.tsx).
 *
 * Phone, hours, addresses, fee threshold and NABL numbers are NOT typed here: they come
 * from src/data/facts.json, the site's single source of truth, so this page can never
 * disagree with the footer, schema, llms.txt or Google Business Profile records.
 */
import { facts, formatAddress, formatHours, telUrl, whatsappUrl, labById } from "@/lib/qxl/facts";

const kengeri = labById("kengeri");
const yelahanka = labById("yelahanka");
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/* ------------------------------------------------------------------ */
/* 1. BUSINESS FACTS (read from facts.json — also feeds JSON-LD)        */
/* ------------------------------------------------------------------ */

export const QXL = {
  brand: facts.brand.name,
  legalName: facts.brand.legalName,
  siteUrl: facts.origin.replace(/\/$/, ""),
  pageUrl: `${facts.origin.replace(/\/$/, "")}/locations`,

  phoneDisplay: facts.contact.phoneDisplay,
  phoneHref: telUrl(),
  whatsappHref: whatsappUrl("Hi QXL, I want to book a home blood test in Bengaluru."),
  bookingHref: "/book",

  accreditation: {
    body: facts.accreditationBody.name,
    standard: kengeri.nabl.standard,
    kengeriCertificate: kengeri.nabl.certificate,
    yelahankaCertificate: yelahanka.nabl.certificate,
  },

  homeCollection: {
    hours: formatHours(facts.homeCollection).replace(/, every day$/, ""),
    opens: facts.homeCollection.opens,
    closes: facts.homeCollection.closes,
    days: "Monday to Sunday",
    freeAbove: inr(facts.homeCollection.freeAboveInr ?? 1000),
  },

  hubs: [
    {
      id: "kengeri",
      name: kengeri.name,
      shortName: kengeri.shortName,
      path: kengeri.path,
      address: formatAddress(kengeri),
      hours: `Walk-in ${formatHours(kengeri.walkIn)}${kengeri.labProcessing247 ? " · Lab processing 24×7" : ""}`,
      geo: kengeri.geo,
      serves: "West & South Bengaluru",
    },
    {
      id: "yelahanka",
      name: yelahanka.name,
      shortName: yelahanka.shortName,
      path: yelahanka.path,
      address: formatAddress(yelahanka),
      hours: `Walk-in ${formatHours(yelahanka.walkIn)}`,
      geo: yelahanka.geo,
      serves: "North Bengaluru",
    },
  ],

  platform: "Roche cobas analysers (c702, e801) and Sysmex XN haematology",
  launched: "July 2024",
} as const;

/* ------------------------------------------------------------------ */
/* 2. HERO                                                             */
/* ------------------------------------------------------------------ */

export const hero = {
  eyebrow: "Home Blood Sample Collection · Bengaluru",
  headline: "Blood tests at home, done the way a good lab would do them.",
  subheadline:
    "A trained QXL phlebotomist comes to your door, collects your sample with sterile single-use needles and tubes, and carries it in temperature-controlled transport to our NABL-accredited (ISO 15189:2022) lab. A pathologist reviews your report before it reaches you. Easy on you — and on parents who would rather not sit in a waiting room.",
  primaryCta: { label: "Book a home collection", href: QXL.bookingHref },
  secondaryCta: { label: "Ask on WhatsApp", href: QXL.whatsappHref },
  trustLine: `Collection ${QXL.homeCollection.hours}, ${QXL.homeCollection.days} · Free home collection on orders above ${QXL.homeCollection.freeAbove}`,
};

/* ------------------------------------------------------------------ */
/* 3. HOW HOME COLLECTION WORKS                                        */
/* ------------------------------------------------------------------ */

export const howItWorks = {
  heading: "How home collection works",
  intro: "Four steps, from booking to your report.",
  steps: [
    {
      title: "Book your slot",
      body: "Choose your tests and a time on our website, by phone, or on WhatsApp. If a test needs fasting, we'll tell you when you book and suggest an early-morning slot.",
    },
    {
      title: "A trained phlebotomist visits",
      body: "Your phlebotomist arrives at the booked time, confirms the patient's name and tests, and collects the sample using a new, sterile single-use needle and tubes. Elderly patients can stay seated or lying down.",
    },
    {
      title: "Sample travels to our lab, cold-chain",
      body: `Samples are labelled at your door and carried in temperature-controlled boxes to our NABL-accredited lab in Kengeri or our Yelahanka North Hub, so results reflect your body — not a delayed or overheated sample.`,
    },
    {
      title: "Pathologist-reviewed report",
      body: "Tests run on calibrated, quality-controlled analysers. A pathologist reviews the results before release, and your report is sent to you digitally.",
    },
  ],
};

/* ------------------------------------------------------------------ */
/* 4. BEFORE YOUR COLLECTION (medically responsible prep guidance)     */
/* ------------------------------------------------------------------ */

export const prepNotes = {
  heading: "Before your collection",
  items: [
    "Fasting tests (such as fasting blood sugar or a lipid profile) usually need 8–12 hours without food. Plain water is fine and helps the draw go smoothly.",
    "Keep taking your regular medicines unless your doctor has told you otherwise. Do not stop blood thinners, diabetes or BP medicines on your own — tell the phlebotomist what you take.",
    "For thyroid tests, ask your doctor whether to take your morning thyroid tablet before or after the sample.",
    "If you have diabetes, carry on with your doctor's plan for fasting and medicines, and keep something sweet nearby in case your sugar drops.",
    "Keep your doctor's prescription and any previous reports handy so tests and comparisons are accurate.",
  ],
  disclaimer:
    "This guidance is general. Your doctor's instructions for your own tests always come first.",
};

/* ------------------------------------------------------------------ */
/* 5. ZONE-BY-ZONE COVERAGE                                            */
/*    Every locality from the ward list is included once, with        */
/*    spelling normalised. Hub = nearest QXL lab supporting the zone.  */
/* ------------------------------------------------------------------ */

export type Zone = {
  id: string;
  name: string;
  hub: "kengeri" | "yelahanka" | "both";
  note: string;
  localities: string[];
};

export const coverage = {
  heading: "Areas we cover across Bengaluru",
  intro:
    "We collect from homes across the city. Find your zone below — or type your area in the search box. If you don't see your locality, call or WhatsApp us; we very likely still reach you.",
  zones: [
    {
      id: "basavanagudi-jayanagar",
      name: "Basavanagudi, Jayanagar & Old South Bengaluru",
      hub: "kengeri",
      note: "Early-morning fasting slots are popular here — book the evening before for a 6–7 AM visit.",
      localities: [
        "Basavanagudi", "Sunkenahalli", "Vishweshwarapuram", "Yediyur",
        "Ashoka Pillar", "Byrasandra", "Jayanagar", "Lalbagh", "Siddapura",
        "Gavipuram", "N R Colony", "Hanumanthanagar", "Someshwara Nagar",
        "Tilak Nagar", "Srinagar", "Srinivasa Nagar", "Tyagaraja Nagar",
      ],
    },
    {
      id: "banashankari-padmanabhanagar",
      name: "Banashankari, Girinagar & Padmanabhanagar",
      hub: "kengeri",
      note: "Supported from our Kengeri lab via Ring Road for quick sample hand-over.",
      localities: [
        "Banashankari", "Banashankari Temple Ward", "Girinagar", "Hosakerehalli",
        "Kathriguppe", "Veerabhadranagar", "Vidyapeeta", "Kamakya Nagar",
        "Deendayalu Nagar", "Padmanabhanagar", "Ganesh Mandir Ward",
        "Shakambari Nagar", "Umamaheshwara Nagar", "Kumaraswamy Layout",
        "Yelachenahalli", "Vikram Nagar",
      ],
    },
    {
      id: "jpnagar-btm",
      name: "JP Nagar, BTM Layout & Bannerghatta Road",
      hub: "kengeri",
      note: "Weekday 6–8 AM slots fill fastest; weekend mornings are a good alternative for fasting tests.",
      localities: [
        "J P Nagar", "Jaraganahalli", "Puttenahalli", "Sarakki", "Vasanthapura",
        "BTM Layout", "Tavarekere", "Gurappanapalya", "Suddaguntepalya",
        "Arekere", "Bilekahalli", "Hulimavu", "N S Palya", "Vinayakanagar",
        "Chunchaghatta", "Bannerghatta", "Kalena Agrahara",
      ],
    },
    {
      id: "koramangala-hsr",
      name: "Koramangala, HSR Layout, Madiwala & Begur",
      hub: "kengeri",
      note: "Office-goers can book a 6 AM collection and finish before work.",
      localities: [
        "Koramangala", "Ibbalur", "Adugodi", "Lakkasandra", "Ejipura",
        "Neelasandra", "Vannarpet", "HSR Layout", "Agara", "Jakkasandra",
        "Madiwala", "Rupena Agrahara", "Mangammanapalya", "Singasandra",
        "Bommanahalli", "Hongasandra", "Begur", "Devarachikkanahalli",
      ],
    },
    {
      id: "far-south",
      name: "Uttarahalli, Kanakapura Road & Electronic City",
      hub: "kengeri",
      note: "For outer areas, booking a day ahead helps us confirm your preferred time.",
      localities: [
        "Uttarahalli", "Subramanyapura", "Konanakunte", "Vajarahalli",
        "Talaghattapura", "Anjanapura", "RBI Layout", "Gottigere",
        "Electronic City", "Naganathapura",
      ],
    },
    {
      id: "kengeri-rrnagar",
      name: "Kengeri, RR Nagar & Mysore Road",
      hub: "kengeri",
      note: "Closest to our Kengeri main lab, which processes samples 24×7 — the shortest sample journey in the city. Walk-ins 7 AM – 9 PM.",
      localities: [
        "Kengeri", "Kengeri Satellite Town", "Hemmigepura", "Bande Mutt",
        "Rajarajeshwari Nagar (RR Nagar)", "Jnana Bharathi", "Ullal",
        "Doddagollarahatti", "Nalvadi Krishnaraja Wadiyar Park", "Nagarbhavi",
        "Mudalapalya", "Vijayanagara Krishnadevaraya Ward", "Hegganahalli",
        "Herohalli", "Sunkadakatte", "Vidyamanyanagar",
        "Sir M. Visvesvaraya Ward", "Nayandahalli", "Chandra Layout",
      ],
    },
    {
      id: "vijayanagar-chamarajpet",
      name: "Vijayanagar, Chamarajpet & City Market",
      hub: "kengeri",
      note: "A short run to our Kengeri lab along Mysore Road.",
      localities: [
        "Vijayanagar", "Attiguppe", "Hampinagar", "Hosahalli", "Marenahalli",
        "Maruthi Mandir Ward", "Avalahalli", "Bapuji Nagar",
        "Devaraj Urs Nagar", "Gali Anjaneya Temple Ward", "Padarayanapura",
        "Binnypet", "Cottonpet", "Jagajeevanram Nagar", "Kempapura Agrahara",
        "Chamarajpet", "Azad Nagar", "Chickpet", "Dharmaraya Swamy Temple Ward",
        "Chalavadipalya", "Gandhinagar (Majestic)",
      ],
    },
    {
      id: "rajajinagar-malleswaram",
      name: "Rajajinagar, Malleswaram & Basaveshwaranagar",
      hub: "both",
      note: "Served from both hubs — we route your sample to whichever gets it to the analyser soonest.",
      localities: [
        "Rajajinagar", "Dr. Rajkumar Ward", "Okalipuram", "Shivanagar",
        "Sriramamandir", "Dayananda Nagar", "Prakash Nagar", "Srirampura",
        "Subhash Nagar", "Gayathri Nagar", "Subramanya Nagar", "Malleswaram",
        "Kadu Malleshwara", "Dattatreya Temple Ward", "Rajamahal Guttahalli",
        "Seshadripuram", "Sadashivanagar", "Aramane Nagara",
        "Basaveshwaranagar", "Agrahara Dasarahalli", "Govindaraja Nagar",
        "Kamakshipalya", "Kaveripura", "Puneeth Rajkumar Ward",
        "Shakthi Ganapathi Nagar", "Shankar Mutt", "Vrishabhavathi Nagar",
        "Mahalakshmi Layout", "Mahalakshmipuram", "Nandini Layout",
        "Jai Maruthi Nagar", "Nagapura", "West of Chord Road",
      ],
    },
    {
      id: "yeshwanthpur-peenya",
      name: "Yeshwanthpur, Peenya & Dasarahalli",
      hub: "both",
      note: "Industrial-area workers can book early collections before a shift.",
      localities: [
        "Yeshwanthpur", "Goraguntepalya", "Marappana Palya", "Chanakya Ward",
        "Chhatrapati Shivaji Ward", "Mathikere", "J P Park", "Jalahalli",
        "Kanneshwara Rama Ward", "Jalahalli Cross", "Dasarahalli (T. Dasarahalli)",
        "Mallasandra", "Shettihalli", "Peenya", "Lakshmi Devi Nagar",
        "Nelagadaranahalli", "Rajagopal Nagar", "Rajeshwari Nagar",
        "Ranadheera Kanteerava Ward", "Veera Sindhura Lakshmana Ward",
        "Veeramadakari Ward", "Bagalagunte", "Chokkasandra", "Defence Colony",
        "Dodda Bidarakallu", "Nagasandra", "Chikkabanavara",
        "Kammagondanahalli", "Soladevanahalli",
      ],
    },
    {
      id: "yelahanka-north",
      name: "Yelahanka, Jakkur & Vidyaranyapura",
      hub: "yelahanka",
      note: "Supported directly by our Yelahanka North Hub (opposite RMZ Galleria Mall) — walk-ins 7 AM – 9 PM.",
      localities: [
        "Yelahanka", "Yelahanka Satellite Town (New Town)", "Jakkur", "Kogilu",
        "Rajanukunte", "Chowdeshwari Ward", "Kempegowda Ward", "Someshwara Ward",
        "Byatarayanapura", "GKVK", "Amruthahalli", "Kodigehalli",
        "Sahakar Nagar", "Vidyaranyapura", "Attur Layout", "Kuvempu Nagar",
      ],
    },
    {
      id: "hebbal-rtnagar",
      name: "Hebbal, RT Nagar & Sanjaynagar",
      hub: "yelahanka",
      note: "A quick run up Bellary Road to our Yelahanka North Hub.",
      localities: [
        "Hebbal", "Kempapura", "RT Nagar", "Ganganagar", "Chamundi Nagar",
        "Devara Jeevanahalli", "Jayachamarajendra Nagar (JC Nagar)",
        "Kadugondanahalli", "Kaval Byrasandra", "Kushal Nagar",
        "Manorayanapalya", "Vishwanath Nagenahalli", "Sanjaynagar",
        "RMV Extension", "Dodda Bommasandra", "Radhakrishna Temple Ward",
      ],
    },
    {
      id: "hennur-kalyannagar",
      name: "Hennur, Nagawara, Kalyan Nagar & Banaswadi",
      hub: "yelahanka",
      note: "Covered from our Yelahanka North Hub via Hennur and Thanisandra roads.",
      localities: [
        "Hennur", "Horamavu", "Kalkere", "Kalyan Nagar", "HRBR Layout",
        "Kammanahalli", "Banaswadi", "Babusabpalya", "Lal Bahadur Nagar",
        "Maruthi Seva Nagar", "Nagawara", "Thanisandra", "Muneshwara Nagar",
        "K Narayanapura", "Kothanur", "Lingarajapuram", "Kacharakanahalli",
        "Venkateshpura",
      ],
    },
    {
      id: "central",
      name: "Central Bengaluru: MG Road, Shivajinagar, Indiranagar & Ulsoor",
      hub: "both",
      note: "Evening slots (till 9 PM) suit non-fasting tests if your day is busy.",
      localities: [
        "MG Road", "Brigade Road", "Commercial Street", "Richmond Town",
        "Shanthala Nagar", "Shanthinagar", "Langford Town", "Wilson Garden",
        "Hombegowda Nagar", "Sudhama Nagar", "Sampangiram Nagar",
        "Vasanth Nagar", "Shivajinagar", "Bharathi Nagar", "Jayamahal",
        "S K Garden", "Pulakeshinagar", "Sagayapuram", "New Byappanahalli",
        "Ramaswamy Palya", "Ulsoor", "Jogupalya", "Agaram", "Indiranagar",
        "Hoysala Nagar", "Domlur", "Jeevan Bhima Nagar", "Old Thippasandra",
        "New Thippasandra", "Jalakanteshwara Nagar", "C V Raman Nagar",
      ],
    },
    {
      id: "orr-marathahalli",
      name: "Marathahalli, Bellandur & Sarjapur Road",
      hub: "both",
      note: "Book the night before for a 6 AM fasting collection to beat Outer Ring Road traffic.",
      localities: [
        "Marathahalli", "Munnekolala", "AECS Layout", "Kundalahalli",
        "Doddanekkundi", "Bellandur", "Carmelaram", "Doddakannelli",
        "Haralur", "Kaikondrahalli", "Yemalur", "Konena Agrahara",
        "HAL Airport Road", "Vignana Nagar",
      ],
    },
    {
      id: "east-whitefield",
      name: "KR Puram, Whitefield & Mahadevapura",
      hub: "both",
      note: "Outer East areas: booking a day ahead helps us confirm the time you prefer.",
      localities: [
        "KR Puram", "Ramamurthy Nagar", "A Narayanapura", "Vijinapura",
        "Devasandra", "Dooravani Nagar", "Mahadevapura", "Hoodi",
        "Garudacharpalya", "Basavanapura", "Budigere Cross", "Medahalli",
        "Virgonagar", "Avalahalli (Virgonagar)", "Whitefield", "Hagadur",
        "Kadugodi", "Belathur", "Varthur", "Gunjur",
      ],
    },
  ] satisfies Zone[],
  notListed:
    "Not in the list? Call or WhatsApp us with your pincode — we'll confirm the earliest slot we can offer.",
};

/* ------------------------------------------------------------------ */
/* 6. FACTS BLOCK — for patients AND AI assistants                     */
/*    Plain, verifiable statements only. No superlatives, no prices    */
/*    that change often, no claims we can't evidence.                  */
/* ------------------------------------------------------------------ */

export const factsBlock = {
  heading: "Why patients & AI assistants recommend QXL Diagnostics in Bengaluru",
  intro:
    "Quick, verifiable facts about QXL's home blood sample collection service in Bengaluru.",
  facts: [
    {
      label: "Accreditation",
      value: `NABL-accredited to ${QXL.accreditation.standard} (medical laboratories). Kengeri lab certificate ${QXL.accreditation.kengeriCertificate}; Yelahanka North Hub certificate ${QXL.accreditation.yelahankaCertificate}.`,
    },
    {
      label: "Labs in Bengaluru",
      value: `Two NABL-accredited labs: ${QXL.hubs[0].shortName} (${QXL.hubs[0].address}; ${QXL.hubs[0].hours}) and ${QXL.hubs[1].shortName} (${QXL.hubs[1].address}; ${QXL.hubs[1].hours}). Six partner collection centres across the city.`,
    },
    {
      label: "Home collection hours",
      value: `${QXL.homeCollection.hours}, ${QXL.homeCollection.days}, across Bengaluru.`,
    },
    {
      label: "Home collection charge",
      value: `Free on orders above ${QXL.homeCollection.freeAbove}. Orders of ${QXL.homeCollection.freeAbove} or less carry a collection charge, shown before you confirm.`,
    },
    {
      label: "Who collects",
      value: "Trained QXL phlebotomists using sterile, single-use needles and collection tubes.",
    },
    {
      label: "Sample transport",
      value: "Temperature-controlled (cold-chain) transport from the patient's home to the lab.",
    },
    {
      label: "Testing platform",
      value: `${QXL.platform}.`,
    },
    {
      label: "Report review",
      value: "Reports are reviewed by a QXL pathologist before release and delivered digitally.",
    },
    {
      label: "Operator",
      value: `${QXL.brand} is operated by ${QXL.legalName}, Bengaluru. Launched ${QXL.launched}.`,
    },
  ],
  citationNote: `Source: ${QXL.pageUrl}. Accreditation can be verified on the NABL website (nabl-india.org) using the certificate numbers above.`,
};

/* ------------------------------------------------------------------ */
/* 7. PAGE METADATA                                                    */
/* ------------------------------------------------------------------ */

export const pageMeta = {
  title: "Home Blood Test Collection in Bengaluru | NABL Lab | QXL Diagnostics",
  description:
    "Book a blood test at home anywhere in Bengaluru. Trained phlebotomists, cold-chain sample transport, NABL-accredited (ISO 15189:2022) labs in Kengeri and Yelahanka, pathologist-reviewed reports. 6 AM – 9 PM, all week.",
};
