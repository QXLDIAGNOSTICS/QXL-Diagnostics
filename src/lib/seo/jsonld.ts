/**
 * JSON-LD builders for test pages (all ~160), plus helpers for any page.
 * Project path: lib/seo/jsonld.ts  (next to lib/seo/page-copy.ts)
 *
 * Rules that keep this honest:
 * - Everything here must also be visible on the page: price, report time, FAQs, reviewer.
 * - reviewedBy / lastReviewed appear only when review.status is 'done'. While a page still says
 *   "Doctor review in progress", pass { status: 'pending' } and no reviewer is claimed.
 * - One <JsonLd> per page carrying one @graph. Remove any older JSON-LD the page already prints,
 *   so search engines don't see two different versions of the same facts.
 */
import {
  type CatalogueData,
  type Faq,
  type TestCopy,
  testAnswer,
  testDescription,
  testTitle,
} from './page-copy';

export const SITE = 'https://qxldiagnostics.com';
export const ORG_ID = `${SITE}/#organization`;
const WEBSITE_ID = `${SITE}/#website`;
const CITY = { '@type': 'City', name: 'Bengaluru', sameAs: 'https://www.wikidata.org/wiki/Q1355' };

export type Json = { [key: string]: unknown };

/** Doctors who can sign off pages. Keys match the ids used on /team in site-graph.json. */
export const REVIEWERS = {
  'shantakumar-muruda': { name: 'Shantakumar Muruda', jobTitle: 'Clinical Biochemist', degree: 'MD (Medical Biochemistry)' },
  'pritilata-rout': { name: 'Pritilata Rout', jobTitle: 'Senior Consultant Histopathologist', degree: 'MD (Pathology)' },
  'ajitha-pillai': { name: 'Ajitha Pillai', jobTitle: 'Senior Consultant Microbiologist', degree: 'MD (Microbiology)' },
  'naveen-kumar-n': { name: 'Naveen Kumar N', jobTitle: 'Consultant Pathologist', degree: 'DNB (Pathology)' },
} as const;

export type ReviewerId = keyof typeof REVIEWERS;

export type Review =
  | { status: 'done'; reviewer: ReviewerId; date: string } // date as YYYY-MM-DD
  | { status: 'pending' };

export type TestPageData = CatalogueData & {
  /** The one URL you keep for this test, e.g. '/hba1c-test-bangalore'. */
  path: string;
  /** YYYY-MM-DD the page content or price last changed (not the build date). */
  updatedAt: string;
  review: Review;
  /** Every FAQ shown on the page: the ones you keep plus TestCopy.faqs. */
  faqs: Faq[];
  /** As shown on the page, e.g. 'EDTA whole blood (2 mL)'. */
  sampleType?: string;
};

export const orgStub = (): Json => ({
  '@type': 'MedicalOrganization',
  '@id': ORG_ID,
  name: 'QXL Diagnostics',
  url: SITE,
});

export function breadcrumb(path: string, trail: Array<[name: string, path: string]>): Json {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${SITE}${path}#breadcrumb`,
    itemListElement: trail.map(([name, p], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: `${SITE}${p}`,
    })),
  };
}

export function faqPage(path: string, faqs: Faq[]): Json | null {
  if (faqs.length === 0) return null;
  return {
    '@type': 'FAQPage',
    '@id': `${SITE}${path}#faq`,
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

function reviewer(id: ReviewerId): Json {
  const r = REVIEWERS[id];
  return {
    '@type': 'Person',
    '@id': `${SITE}/team#${id}`,
    name: r.name,
    honorificPrefix: 'Dr.',
    jobTitle: r.jobTitle,
    hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: r.degree },
    worksFor: { '@id': ORG_ID },
  };
}

/** Full @graph for one test page. */
export function testPageGraph(t: TestCopy, d: TestPageData): Json {
  const url = `${SITE}${d.path}`;
  const details = [
    d.sampleType ? `Sample: ${d.sampleType}.` : '',
    t.preparation,
    `Report time: ${d.reportTime}.`,
  ].filter(Boolean).join(' ');

  const test: Json = {
    '@type': 'MedicalTest',
    '@id': `${url}#test`,
    name: t.name,
    alternateName: t.alternateName,
    description: testAnswer(t, d),
    usedToDiagnose: t.usedToDiagnose.map((name) => ({ '@type': 'MedicalCondition', name })),
    relevantSpecialty: `https://schema.org/${t.specialty}`,
  };

  const service: Json = {
    '@type': 'Service',
    '@id': `${url}#service`,
    name: `${t.name} at QXL Diagnostics, Bengaluru`,
    serviceType: 'Diagnostic laboratory test',
    category: { '@id': `${url}#test` },
    description: details,
    provider: { '@id': ORG_ID },
    areaServed: CITY,
    availableChannel: [
      { '@type': 'ServiceChannel', name: 'Home sample collection (free above ₹1,000)', serviceUrl: `${SITE}/book` },
      {
        '@type': 'ServiceChannel',
        name: 'Walk-in, Kengeri main lab',
        serviceLocation: { '@id': `${SITE}/locations/kengeri-main-lab#lab` },
      },
      {
        '@type': 'ServiceChannel',
        name: 'Walk-in, North Hub Yelahanka',
        serviceLocation: { '@id': `${SITE}/locations/yelahanka-north-hub#lab` },
      },
    ],
    offers: {
      '@type': 'Offer',
      price: String(d.price),
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      url,
    },
  };

  const page: Json = {
    '@type': 'MedicalWebPage',
    '@id': `${url}#webpage`,
    url,
    name: testTitle(t, d),
    description: testDescription(t, d),
    inLanguage: 'en-IN',
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': ORG_ID },
    about: [{ '@id': `${url}#test` }, { '@id': `${url}#service` }],
    mainEntity: { '@id': `${url}#test` },
    specialty: `https://schema.org/${t.specialty}`,
    dateModified: d.updatedAt,
    breadcrumb: { '@id': `${url}#breadcrumb` },
  };

  const nodes: Array<Json | null> = [
    orgStub(),
    page,
    test,
    service,
    breadcrumb(d.path, [['Home', '/'], ['Tests', '/tests'], [t.h1, d.path]]),
    faqPage(d.path, d.faqs),
  ];

  if (d.review.status === 'done') {
    page.reviewedBy = { '@id': `${SITE}/team#${d.review.reviewer}` };
    page.lastReviewed = d.review.date;
    nodes.push(reviewer(d.review.reviewer));
  }

  return { '@context': 'https://schema.org', '@graph': nodes.filter((n): n is Json => n !== null) };
}
