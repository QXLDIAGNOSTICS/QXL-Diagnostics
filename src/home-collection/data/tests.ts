import { MASTER_CATALOGUE } from '@/lib/masterCatalogue';

/**
 * Tests and packages that get "test × locality" and "test × Bangalore" pages.
 *
 * PRICES: `price` is null until QXL fills it in. A page with a null price shows
 * "Price shared at booking", carries NO Offer schema, and is kept noindex by
 * lib/indexing.ts - competitors win "<test> price in <area>" searches because
 * the number is on the page, so fill prices before go-live.
 *
 * Clinical text below is written for patients and must be signed off by the
 * QXL clinical panel before publishing (see README > Medical review).
 */
export type LabTest = {
  slug: string; // URL part, matches the search phrase
  name: string; // display name
  searchName: string; // how people type it: "<searchName> price in Jayanagar"
  aka: string[]; // other names people search
  kind: 'test' | 'package';
  category: 'routine' | 'diabetes' | 'thyroid' | 'heart' | 'vitamins' | 'infection' | 'women' | 'package';
  price: number | null; // ₹ QXL selling price - TODO
  mrp: number | null; // ₹ optional strike-through price - TODO
  parameters: number | null; // number of parameters / tests included - TODO for packages
  sample: string;
  fasting: string; // shown verbatim
  reportTat: string | null; // TODO, null = "shared at booking"
  checks: string; // what it measures, one or two sentences
  whoFor: string[];
  prep: string[]; // preparation steps (home-collection specific)
  includes?: string[]; // packages only - TODO
};

const NO_FAST = 'No fasting needed';

const RAW_TESTS: LabTest[] = [
  {
    slug: 'cbc-test',
    name: 'Complete Blood Count (CBC)',
    searchName: 'CBC test',
    aka: ['complete blood count', 'CBC with ESR', 'haemogram', 'hemogram'],
    kind: 'test', category: 'routine', price: null, mrp: null, parameters: null,
    sample: 'Blood (EDTA tube)', fasting: NO_FAST, reportTat: null,
    checks: 'Counts red cells, white cells and platelets and measures haemoglobin. It is the first test for anaemia, infection, fatigue and many fevers.',
    whoFor: ['Tiredness, weakness or breathlessness', 'Fever or suspected infection', 'Routine yearly check-up', 'Before surgery'],
    prep: ['No fasting needed - any time from 6 AM to 9 PM works', 'Drink water as usual', 'Wear a loose or short-sleeved top'],
  },
  {
    slug: 'thyroid-profile-test',
    name: 'Thyroid Profile (T3, T4, TSH)',
    searchName: 'thyroid test',
    aka: ['thyroid profile', 'T3 T4 TSH', 'thyroid function test', 'TFT'],
    kind: 'test', category: 'thyroid', price: null, mrp: null, parameters: 3,
    sample: 'Blood (serum)', fasting: 'No fasting needed; an early-morning sample is preferred', reportTat: null,
    checks: 'Measures thyroid hormones T3 and T4 and the pituitary signal TSH to detect an under-active or over-active thyroid.',
    whoFor: ['Weight change, hair fall, tiredness or feeling cold', 'Irregular periods or planning pregnancy', 'Already on thyroid tablets (monitoring)'],
    prep: [
      'Book an early-morning slot (6 AM onwards) for the most consistent result',
      'If you take a thyroid tablet, give the sample before that day\'s dose unless your doctor says otherwise',
      'Tell us if you take biotin (hair/skin supplements) - high doses can affect hormone results',
    ],
  },
  {
    slug: 'tsh-test',
    name: 'TSH (Thyroid Stimulating Hormone)',
    searchName: 'TSH test',
    aka: ['TSH', 'thyroid stimulating hormone', 'ultrasensitive TSH'],
    kind: 'test', category: 'thyroid', price: null, mrp: null, parameters: 1,
    sample: 'Blood (serum)', fasting: 'No fasting needed; an early-morning sample is preferred', reportTat: null,
    checks: 'The single best screening test for thyroid disease and for adjusting thyroid tablet doses.',
    whoFor: ['Thyroid screening', 'Monitoring thyroid tablets', 'Pregnancy planning'],
    prep: ['Early-morning slot preferred', 'Give the sample before the day\'s thyroid tablet unless told otherwise', 'Mention biotin supplements'],
  },
  {
    slug: 'hba1c-test',
    name: 'HbA1c (Glycated Haemoglobin)',
    searchName: 'HbA1c test',
    aka: ['HbA1c', 'glycosylated hemoglobin', 'A1c', '3 month sugar test'],
    kind: 'test', category: 'diabetes', price: null, mrp: null, parameters: 1,
    sample: 'Blood (EDTA tube)', fasting: NO_FAST, reportTat: null,
    checks: 'Shows your average blood sugar over roughly the last 2 to 3 months. Used to diagnose and monitor diabetes.',
    whoFor: ['Diabetes monitoring every 3 months', 'Diabetes screening', 'Family history of diabetes'],
    prep: ['No fasting needed', 'Usually booked with fasting sugar - if so, follow the fasting advice for that test'],
  },
  {
    slug: 'fasting-blood-sugar-test',
    name: 'Fasting Blood Sugar (FBS)',
    searchName: 'sugar test',
    aka: ['fasting blood sugar', 'FBS', 'blood glucose fasting', 'diabetes test'],
    kind: 'test', category: 'diabetes', price: null, mrp: null, parameters: 1,
    sample: 'Blood (fluoride tube)', fasting: '8 to 12 hours fasting (water allowed)', reportTat: null,
    checks: 'Measures blood glucose after an overnight fast to screen for and monitor diabetes.',
    whoFor: ['Diabetes screening', 'Monitoring diabetes treatment', 'Excess thirst or frequent urination'],
    prep: [
      'Fast 8 to 12 hours - book the 6 AM to 8 AM slot so you do not wait hungry',
      'Plain water is fine; no tea, coffee, juice or chewing gum',
      'If you take diabetes tablets or insulin, ask your doctor how to time them on a fasting morning',
    ],
  },
  {
    slug: 'lipid-profile-test',
    name: 'Lipid Profile',
    searchName: 'lipid profile test',
    aka: ['cholesterol test', 'lipid panel', 'triglycerides test', 'HDL LDL test'],
    kind: 'test', category: 'heart', price: null, mrp: null, parameters: null,
    sample: 'Blood (serum)', fasting: '10 to 12 hours fasting is usual (water allowed); ask your doctor if a non-fasting sample is fine', reportTat: null,
    checks: 'Measures total cholesterol, HDL, LDL and triglycerides to assess heart and stroke risk.',
    whoFor: ['Age 30+ routine check', 'High BP, diabetes or family history of heart disease', 'On cholesterol medicines'],
    prep: ['Book an early-morning slot after an overnight fast', 'Avoid alcohol and a very fatty meal the evening before', 'Water is fine'],
  },
  {
    slug: 'lft-test',
    name: 'Liver Function Test (LFT)',
    searchName: 'LFT test',
    aka: ['liver function test', 'LFT', 'liver panel', 'SGOT SGPT test'],
    kind: 'test', category: 'routine', price: null, mrp: null, parameters: null,
    sample: 'Blood (serum)', fasting: 'Usually not required; if booked with sugar or lipid tests, follow their fasting', reportTat: null,
    checks: 'Checks liver enzymes (SGOT/AST, SGPT/ALT, ALP), bilirubin and proteins.',
    whoFor: ['Fatty liver or alcohol use', 'Jaundice', 'On long-term medicines'],
    prep: ['Avoid alcohol for 24 hours before', 'Tell us about medicines you take'],
  },
  {
    slug: 'kft-test',
    name: 'Kidney Function Test (KFT / RFT)',
    searchName: 'KFT test',
    aka: ['kidney function test', 'renal function test', 'RFT', 'creatinine test', 'urea creatinine'],
    kind: 'test', category: 'routine', price: null, mrp: null, parameters: null,
    sample: 'Blood (serum)', fasting: 'Not required', reportTat: null,
    checks: 'Measures urea, creatinine, uric acid and electrolytes to check how well the kidneys filter blood.',
    whoFor: ['Diabetes or high blood pressure', 'Swelling of feet or reduced urine', 'Elderly parents on regular medicines'],
    prep: ['Avoid a heavy meat meal and hard exercise the day before', 'Drink water as usual'],
  },
  {
    slug: 'vitamin-d-test',
    name: 'Vitamin D (25-OH)',
    searchName: 'vitamin D test',
    aka: ['vitamin D3 test', '25 hydroxy vitamin D', 'vit D test'],
    kind: 'test', category: 'vitamins', price: null, mrp: null, parameters: 1,
    sample: 'Blood (serum)', fasting: NO_FAST, reportTat: null,
    checks: 'Measures 25-hydroxy vitamin D, the best marker of the body\'s vitamin D stores.',
    whoFor: ['Bone or joint pain, tiredness', 'Indoor work, little sun exposure', 'On vitamin D supplements'],
    prep: ['No fasting needed', 'Tell us if you take vitamin D supplements and the dose'],
  },
  {
    slug: 'vitamin-b12-test',
    name: 'Vitamin B12',
    searchName: 'vitamin B12 test',
    aka: ['B12 test', 'cobalamin test', 'vit B12'],
    kind: 'test', category: 'vitamins', price: null, mrp: null, parameters: 1,
    sample: 'Blood (serum)', fasting: 'Not required', reportTat: null,
    checks: 'Measures vitamin B12, low levels of which cause anaemia, tingling and memory problems.',
    whoFor: ['Vegetarian diet', 'Tingling or numbness', 'On metformin or acid-reducing medicines'],
    prep: ['Tell us if you take B12 tablets or injections'],
  },
  {
    slug: 'crp-test',
    name: 'C-Reactive Protein (CRP)',
    searchName: 'CRP test',
    aka: ['CRP', 'C reactive protein', 'inflammation test'],
    kind: 'test', category: 'infection', price: null, mrp: null, parameters: 1,
    sample: 'Blood (serum)', fasting: NO_FAST, reportTat: null,
    checks: 'A marker of inflammation or infection in the body; used to follow fevers and inflammatory conditions.',
    whoFor: ['Fever or infection', 'Joint pain and swelling', 'Monitoring treatment response'],
    prep: ['No fasting needed'],
  },
  {
    slug: 'esr-test',
    name: 'ESR (Erythrocyte Sedimentation Rate)',
    searchName: 'ESR test',
    aka: ['ESR', 'sed rate'],
    kind: 'test', category: 'infection', price: null, mrp: null, parameters: 1,
    sample: 'Blood', fasting: NO_FAST, reportTat: null,
    checks: 'A general marker of inflammation, often done with CBC.',
    whoFor: ['Long-standing fever', 'Joint pain', 'Routine check with CBC'],
    prep: ['No fasting needed'],
  },
  {
    slug: 'urine-routine-test',
    name: 'Urine Routine & Microscopy',
    searchName: 'urine test',
    aka: ['urine routine', 'urine R/M', 'urine analysis', 'urine test at home'],
    kind: 'test', category: 'routine', price: null, mrp: null, parameters: null,
    sample: 'Urine (sterile container we provide)', fasting: NO_FAST, reportTat: null,
    checks: 'Checks urine for infection, sugar, protein, blood and crystals.',
    whoFor: ['Burning or frequent urination', 'Diabetes or kidney check', 'Routine check-up, pregnancy'],
    prep: ['First urine of the morning is best', 'Collect midstream into the sterile container the phlebotomist gives you', 'Women: avoid testing during periods unless advised'],
  },
  {
    slug: 'iron-profile-test',
    name: 'Iron Profile',
    searchName: 'iron test',
    aka: ['iron studies', 'serum iron', 'ferritin test', 'TIBC'],
    kind: 'test', category: 'vitamins', price: null, mrp: null, parameters: null,
    sample: 'Blood (serum)', fasting: 'Morning sample preferred', reportTat: null,
    checks: 'Measures serum iron, TIBC, transferrin saturation (and ferritin where included) to find the cause of anaemia.',
    whoFor: ['Anaemia or low haemoglobin', 'Heavy periods', 'Pregnancy planning'],
    prep: ['Book an early-morning slot', 'If you take iron tablets, ask your doctor whether to skip that morning\'s dose'],
  },
  {
    slug: 'dengue-ns1-test',
    name: 'Dengue NS1 Antigen',
    searchName: 'dengue test',
    aka: ['dengue NS1', 'dengue test at home', 'dengue antigen'],
    kind: 'test', category: 'infection', price: null, mrp: null, parameters: 1,
    sample: 'Blood (serum)', fasting: NO_FAST, reportTat: null,
    checks: 'Detects dengue virus protein in the blood; most useful in the first days of fever. Usually done with CBC to follow platelets.',
    whoFor: ['Sudden high fever with body ache or headache', 'Fever during the monsoon season'],
    prep: [
      'No fasting needed - book the earliest slot',
      'Go to a hospital at once, without waiting for the report, if there is severe stomach pain, repeated vomiting, bleeding, drowsiness or cold hands and feet',
    ],
  },
  {
    slug: 'beta-hcg-test',
    name: 'Beta hCG (Pregnancy Blood Test)',
    searchName: 'beta hCG test',
    aka: ['pregnancy blood test', 'serum beta hCG', 'quantitative hCG'],
    kind: 'test', category: 'women', price: null, mrp: null, parameters: 1,
    sample: 'Blood (serum)', fasting: NO_FAST, reportTat: null,
    checks: 'Measures the pregnancy hormone hCG in blood. More sensitive than a urine kit and gives a number your doctor can follow.',
    whoFor: ['Missed period', 'Following an early pregnancy as advised by your doctor'],
    prep: ['No fasting needed', 'Repeat tests are best done at the same lab'],
  },
  {
    slug: 'full-body-checkup',
    name: 'Full Body Checkup',
    searchName: 'full body checkup',
    aka: ['full body test', 'health checkup package', 'master health checkup', 'complete body checkup'],
    kind: 'package', category: 'package', price: null, mrp: null, parameters: null,
    sample: 'Blood and urine', fasting: '10 to 12 hours fasting (water allowed)', reportTat: null,
    checks: 'A bundle of routine tests covering blood count, sugar, cholesterol, liver, kidney and thyroid, at one price.',
    whoFor: ['Yearly check-up for adults', 'Corporate or pre-employment check', 'No recent tests'],
    prep: ['Book the 6 AM to 8 AM slot after an overnight fast', 'Keep the first morning urine for the container we bring', 'Water is fine; take BP tablets as usual unless told otherwise'],
    includes: [], // TODO list the tests in QXL's package
  },
  {
    slug: 'senior-citizen-health-checkup',
    name: 'Senior Citizen Health Checkup (for Parents)',
    searchName: 'senior citizen health checkup',
    aka: ['health checkup for parents', 'elderly health checkup', 'blood test for parents at home'],
    kind: 'package', category: 'package', price: null, mrp: null, parameters: null,
    sample: 'Blood and urine', fasting: '10 to 12 hours fasting (water allowed)', reportTat: null,
    checks: 'Tests chosen for people over 60: sugar, kidney, liver, thyroid, cholesterol, blood count, vitamin levels.',
    whoFor: ['Parents aged 60+', 'People with diabetes, BP or heart disease', 'Children booking for parents living in another area'],
    prep: ['Book the earliest slot so parents are not kept fasting long', 'Keep their medicine list ready', 'Diabetes tablets or insulin: ask the doctor how to time them on the test morning'],
    includes: [], // TODO
  },
  {
    slug: 'womens-health-checkup',
    name: "Women's Health Checkup",
    searchName: "women's health checkup",
    aka: ['women health package', 'female health checkup', 'PCOS profile'],
    kind: 'package', category: 'women', price: null, mrp: null, parameters: null,
    sample: 'Blood and urine', fasting: '10 to 12 hours fasting (water allowed)', reportTat: null,
    checks: 'Routine tests plus iron, thyroid and vitamins that matter most for women.',
    whoFor: ['Tiredness, hair fall, irregular periods', 'Yearly check-up', 'Before planning pregnancy'],
    prep: ['Book an early-morning slot after an overnight fast', 'Hormone tests: your doctor may ask for a particular day of your cycle'],
    includes: [], // TODO
  },
];

/**
 * Prices, MRP, parameter counts and report times come from the master catalogue
 * (src/lib/masterCatalogue.ts), the same source as test pages, search, /book and checkout,
 * so these pages can never show a third price list (audit A02). Slugs without a confirmed
 * master entry keep price null: they show "Price shared at booking" and stay noindex.
 */
const MASTER_ID_BY_SLUG: Record<string, string> = {
  'cbc-test': 'cbc',
  'thyroid-profile-test': 'thyroid-profile',
  'tsh-test': 'tsh',
  'hba1c-test': 'hba1c',
  'fasting-blood-sugar-test': 'fbs',
  'lipid-profile-test': 'lipid-profile',
  'lft-test': 'lft',
  'kft-test': 'kft',
  'vitamin-d-test': 'vitamin-d',
  'vitamin-b12-test': 'vitamin-b12',
  'crp-test': 'crp',
  'esr-test': 'esr',
  'urine-routine-test': 'urine-routine',
  'iron-profile-test': 'iron-profile',
  'dengue-ns1-test': 'dengue-ns1',
  'beta-hcg-test': 'beta-hcg',
  // 'full-body-checkup', 'senior-citizen-health-checkup', 'womens-health-checkup':
  // map to a master package id once QXL confirms which package each page sells.
};

export const TESTS: LabTest[] = RAW_TESTS.map((t) => {
  const id = MASTER_ID_BY_SLUG[t.slug];
  const m = id ? MASTER_CATALOGUE.find((x) => x.id === id) : undefined;
  if (!m) return t;
  return {
    ...t,
    price: m.price,
    mrp: m.mrp > m.price ? m.mrp : null,
    parameters: m.parametersCount || t.parameters,
    reportTat: m.tat ? `Usually ${m.tat.toLowerCase()} after the sample reaches the lab` : t.reportTat,
  };
});

export const TEST_BY_SLUG = Object.fromEntries(TESTS.map((t) => [t.slug, t]));
