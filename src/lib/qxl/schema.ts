/**
 * schema.org JSON-LD for QXL Diagnostics.
 *
 * Site-wide (root layout): siteGraph()  -> MedicalOrganization, WebSite, both labs, the five doctors.
 * Test page:               testPageGraph(...) -> MedicalWebPage, MedicalTest + Offer, BreadcrumbList, FAQPage.
 * Lab page:                labPageGraph('kengeri' | 'yelahanka').
 * Any medical article:     medicalPageGraph(...).
 *
 * reviewedBy and lastReviewed are added only for pages a doctor has actually signed off
 * (status "approved" with a date in the review register).
 */
import { absoluteUrl, facts, isPlaceholder, labById, ORIGIN, type CollectionCentre, type Lab, type NablCertificate } from './facts';
import { doctor, DOCTORS, splitCredentials, type DoctorId } from './doctors';
import { getReviewRecord, isMedicallyReviewed, normalizePath } from './review';
import { canonicalTestPath, testForPath } from './canonical';

export type JsonLdNode = Record<string, unknown>;

export const schemaIds = {
  organization: `${ORIGIN}/#organization`,
  website: `${ORIGIN}/#website`,
  lab: (lab: Lab) => `${absoluteUrl(lab.path)}#lab`,
  doctor: (id: DoctorId) => `${absoluteUrl(DOCTORS[id].path)}#person`,
  webpage: (path: string) => `${absoluteUrl(path)}#webpage`,
  test: (path: string) => `${absoluteUrl(path)}#test`,
  breadcrumb: (path: string) => `${absoluteUrl(path)}#breadcrumb`,
  faq: (path: string) => `${absoluteUrl(path)}#faq`,
};

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const SPECIALTIES = [
  'https://schema.org/LaboratoryScience',
  'https://schema.org/Pathology',
  'https://schema.org/Hematologic',
  'https://schema.org/Infectious',
  'https://schema.org/Oncologic',
  'https://schema.org/Endocrine',
  'https://schema.org/Neurologic',
  'https://schema.org/Rheumatologic',
];

export function graph(nodes: JsonLdNode[]): JsonLdNode {
  return { '@context': 'https://schema.org', '@graph': nodes };
}

function nablCredential(n: NablCertificate, lab: Lab): JsonLdNode {
  return {
    '@type': 'EducationalOccupationalCredential',
    credentialCategory: 'Accreditation',
    name: `NABL accreditation to ${n.standard} (${n.field}), ${lab.shortName}`,
    identifier: n.certificate,
    dateCreated: n.issued,
    expires: n.validUntil,
    recognizedBy: { '@type': 'Organization', name: facts.accreditationBody.name, url: facts.accreditationBody.url },
  };
}

function postalAddress(lab: Lab): JsonLdNode {
  return {
    '@type': 'PostalAddress',
    streetAddress: lab.businessStreetAddress ?? lab.streetAddress,
    addressLocality: lab.locality,
    addressRegion: lab.region,
    postalCode: lab.postalCode,
    addressCountry: lab.country,
  };
}

export function organizationNode(): JsonLdNode {
  const gbp = facts.labs.map((l) => l.googleBusinessProfileUrl).filter((u) => !isPlaceholder(u));
  const node: JsonLdNode = {
    '@type': 'MedicalOrganization',
    '@id': schemaIds.organization,
    name: facts.brand.name,
    alternateName: facts.brand.alternateNames,
    legalName: facts.brand.legalName,
    url: `${ORIGIN}/`,
    description: facts.brand.description,
    telephone: facts.contact.phoneE164,
    email: facts.contact.email,
    foundingDate: facts.brand.launched,
    founder: { '@id': schemaIds.doctor('muruda') },
    identifier: { '@type': 'PropertyValue', propertyID: 'CIN', value: facts.brand.cin },
    sameAs: [...facts.sameAs, ...gbp],
    medicalSpecialty: SPECIALTIES,
    hasCredential: facts.labs.map((l) => nablCredential(l.nabl, l)),
    department: facts.labs.map((l) => ({ '@id': schemaIds.lab(l) })),
    areaServed: { '@type': 'City', name: 'Bengaluru' },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: facts.contact.phoneE164,
        contactType: 'customer service',
        areaServed: 'IN',
        availableLanguage: ['English', 'Kannada'],
      },
    ],
  };
  if (!isPlaceholder(facts.brand.logoUrl)) node.logo = { '@type': 'ImageObject', url: facts.brand.logoUrl };
  if (!isPlaceholder(facts.brand.defaultImageUrl)) node.image = facts.brand.defaultImageUrl;
  return node;
}

export function websiteNode(): JsonLdNode {
  return {
    '@type': 'WebSite',
    '@id': schemaIds.website,
    url: `${ORIGIN}/`,
    name: facts.brand.name,
    publisher: { '@id': schemaIds.organization },
    inLanguage: ['en-IN', 'kn-IN'],
  };
}

export function labNode(labId: string): JsonLdNode {
  const lab = labById(labId);
  const hours = [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: DAYS,
      opens: lab.walkIn.opens,
      closes: lab.walkIn.closes,
    },
  ];
  const node: JsonLdNode = {
    '@type': ['DiagnosticLab', 'MedicalBusiness'],
    '@id': schemaIds.lab(lab),
    name: lab.displayName ?? lab.name,
    url: absoluteUrl(lab.path),
    parentOrganization: { '@id': schemaIds.organization },
    telephone: facts.contact.phoneE164,
    email: facts.contact.email,
    address: postalAddress(lab),
    openingHoursSpecification: hours,
    hasCredential: nablCredential(lab.nabl, lab),
    medicalSpecialty: SPECIALTIES,
    areaServed: { '@type': 'City', name: 'Bengaluru' },
    priceRange: '₹₹',
    description: lab.labProcessing247
      ? `Walk-in sample collection ${lab.walkIn.opens}-${lab.walkIn.closes} every day. Laboratory processing runs 24x7.`
      : `Walk-in sample collection ${lab.walkIn.opens}-${lab.walkIn.closes} every day.`,
  };
  // Coordinates are emitted only after they are checked against the Google Business Profile pin.
  if (lab.geo && !lab.geo.confirm) {
    node.geo = { '@type': 'GeoCoordinates', latitude: lab.geo.lat, longitude: lab.geo.lng };
  }
  if (!isPlaceholder(lab.googleBusinessProfileUrl)) {
    node.hasMap = lab.googleBusinessProfileUrl;
    node.sameAs = [lab.googleBusinessProfileUrl];
  }
  if (!isPlaceholder(facts.brand.defaultImageUrl)) node.image = facts.brand.defaultImageUrl;
  return node;
}

/** Partner collection centre, on its locality page. Carries no NABL credential: testing happens at the labs. */
export function collectionPointNode(c: CollectionCentre): JsonLdNode {
  return {
    '@type': 'MedicalBusiness',
    '@id': `${absoluteUrl(c.areaPath)}#collection-point`,
    name: `QXL Diagnostics Collection Centre, ${c.area}`,
    description: `QXL Diagnostics sample collection centre at ${c.host}, ${c.area}. Samples are tested at QXL's NABL-accredited laboratories.`,
    url: absoluteUrl(c.areaPath),
    parentOrganization: { '@id': schemaIds.organization },
    telephone: facts.contact.phoneE164,
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${c.host}, ${c.area}`,
      addressLocality: 'Bengaluru',
      addressRegion: 'Karnataka',
      postalCode: c.postalCode,
      addressCountry: 'IN',
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: DAYS,
        opens: facts.collectionCentreHours.opens,
        closes: facts.collectionCentreHours.closes,
      },
    ],
  };
}

export function doctorNode(id: DoctorId): JsonLdNode {
  const d = doctor(id);
  return {
    '@type': 'Person',
    '@id': schemaIds.doctor(id),
    name: d.name.replace(/^Dr\.?\s+/i, ''),
    honorificPrefix: 'Dr.',
    jobTitle: d.role,
    url: absoluteUrl(d.path),
    worksFor: { '@id': schemaIds.organization },
    knowsAbout: d.knowsAbout,
    hasCredential: splitCredentials(d.credentials).map((c) => ({
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: 'degree',
      name: c,
    })),
  };
}

/** Put this once in the root layout. */
export function siteGraph(): JsonLdNode {
  return graph([
    organizationNode(),
    websiteNode(),
    ...facts.labs.map((l) => labNode(l.id)),
    ...(Object.keys(DOCTORS) as DoctorId[]).map(doctorNode),
  ]);
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbNode(pagePath: string, crumbs: Crumb[]): JsonLdNode {
  return {
    '@type': 'BreadcrumbList',
    '@id': schemaIds.breadcrumb(normalizePath(pagePath)),
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

export interface FaqItem {
  question: string;
  answer: string;
}

/** Only for questions and answers that are visible on the page. */
export function faqNode(pagePath: string, items: FaqItem[]): JsonLdNode {
  return {
    '@type': 'FAQPage',
    '@id': schemaIds.faq(normalizePath(pagePath)),
    mainEntity: items.map((q) => ({
      '@type': 'Question',
      name: q.question,
      acceptedAnswer: { '@type': 'Answer', text: q.answer },
    })),
  };
}

export interface MedicalPageInput {
  path: string;
  title: string;
  description?: string;
  locale?: 'en' | 'kn';
  datePublished?: string;
  dateModified?: string;
  breadcrumbs?: Crumb[];
  pageType?: 'MedicalWebPage' | 'WebPage';
  /** Blog posts: the writer. One of the five doctors, or a named writer. Defaults to QXL Diagnostics. */
  author?: { doctorId?: DoctorId; name?: string; url?: string };
}

export function medicalWebPageNode(input: MedicalPageInput): JsonLdNode {
  const path = normalizePath(input.path);
  const rec = getReviewRecord(path);
  const node: JsonLdNode = {
    '@type': input.pageType ?? 'MedicalWebPage',
    '@id': schemaIds.webpage(path),
    url: absoluteUrl(path),
    name: input.title,
    inLanguage: input.locale === 'kn' ? 'kn-IN' : 'en-IN',
    isPartOf: { '@id': schemaIds.website },
    publisher: { '@id': schemaIds.organization },
    author: { '@id': schemaIds.organization },
  };
  if (input.author?.doctorId) node.author = { '@id': schemaIds.doctor(input.author.doctorId) };
  else if (input.author?.name) {
    node.author = { '@type': 'Person', name: input.author.name, ...(input.author.url ? { url: absoluteUrl(input.author.url) } : {}) };
  }
  if (input.description) node.description = input.description;
  if (input.datePublished) node.datePublished = input.datePublished;
  if (input.dateModified) node.dateModified = input.dateModified;
  if ((input.pageType ?? 'MedicalWebPage') === 'MedicalWebPage') node.medicalAudience = { '@type': 'Patient' };
  if (isMedicallyReviewed(rec)) {
    node.reviewedBy = { '@id': schemaIds.doctor(rec.reviewer) };
    node.lastReviewed = rec.reviewedOn;
  }
  const test = testForPath(path);
  if (test && test.canonical === path) node.mainEntity = { '@id': schemaIds.test(path) };
  if (input.breadcrumbs?.length) node.breadcrumb = { '@id': schemaIds.breadcrumb(path) };
  return node;
}

export interface MedicalTestInput {
  path: string;
  name?: string;
  alternateNames?: string[];
  description?: string;
  priceInr?: number;
  mrpInr?: number;
  turnaround?: string; // "6 hours (same day)"
  sampleType?: string; // "EDTA whole blood, 2 mL"
  fasting?: string; // "Not required"
  normalRange?: string;
  usedToDiagnose?: string[];
}

export function medicalTestNode(i: MedicalTestInput): JsonLdNode {
  const path = canonicalTestPath(i.path);
  const entry = testForPath(path);
  const node: JsonLdNode = {
    '@type': ['MedicalTest', 'Product'],
    '@id': schemaIds.test(path),
    name: i.name ?? entry?.name ?? path,
    url: absoluteUrl(path),
    brand: { '@type': 'Brand', name: facts.brand.name },
  };
  if (i.alternateNames?.length) node.alternateName = i.alternateNames;
  if (i.description) node.description = i.description;
  if (i.normalRange) node.normalRange = i.normalRange;
  if (i.usedToDiagnose?.length) node.usedToDiagnose = i.usedToDiagnose.map((n) => ({ '@type': 'MedicalCondition', name: n }));
  const props: JsonLdNode[] = [];
  if (i.turnaround) props.push({ '@type': 'PropertyValue', name: 'Turnaround time', value: i.turnaround });
  if (i.sampleType) props.push({ '@type': 'PropertyValue', name: 'Sample type', value: i.sampleType });
  if (i.fasting) props.push({ '@type': 'PropertyValue', name: 'Fasting', value: i.fasting });
  if (props.length) node.additionalProperty = props;
  if (typeof i.priceInr === 'number') {
    const offer: JsonLdNode = {
      '@type': 'Offer',
      price: i.priceInr.toFixed(2),
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      url: absoluteUrl(path),
      seller: { '@id': schemaIds.organization },
    };
    if (typeof i.mrpInr === 'number' && i.mrpInr > i.priceInr) {
      offer.priceSpecification = {
        '@type': 'UnitPriceSpecification',
        price: i.mrpInr.toFixed(2),
        priceCurrency: 'INR',
        priceType: 'https://schema.org/ListPrice',
      };
    }
    node.offers = offer;
  }
  return node;
}

/** Graph for any medical article or guide. */
export function medicalPageGraph(page: MedicalPageInput, extra: JsonLdNode[] = []): JsonLdNode {
  const nodes: JsonLdNode[] = [medicalWebPageNode(page)];
  if (page.breadcrumbs?.length) nodes.push(breadcrumbNode(page.path, page.breadcrumbs));
  return graph([...nodes, ...extra]);
}

/** Graph for a test page: page, test with price, breadcrumbs and visible FAQs. */
export function testPageGraph(page: MedicalPageInput, test: MedicalTestInput, faqs: FaqItem[] = []): JsonLdNode {
  const extra: JsonLdNode[] = [medicalTestNode({ ...test, path: page.path })];
  if (faqs.length) extra.push(faqNode(page.path, faqs));
  return medicalPageGraph(page, extra);
}

/** Graph for /locations/kengeri-main-lab and /locations/yelahanka-north-hub. */
export function labPageGraph(labId: string, title: string): JsonLdNode {
  const lab = labById(labId);
  return graph([
    labNode(labId),
    {
      '@type': 'WebPage',
      '@id': schemaIds.webpage(lab.path),
      url: absoluteUrl(lab.path),
      name: title,
      isPartOf: { '@id': schemaIds.website },
      about: { '@id': schemaIds.lab(lab) },
      breadcrumb: { '@id': schemaIds.breadcrumb(lab.path) },
    },
    breadcrumbNode(lab.path, [
      { name: 'Home', path: '/' },
      { name: 'Centres', path: '/centers' },
      { name: lab.shortName, path: lab.path },
    ]),
  ]);
}

/**
 * One item for /api/tests-catalogue. Fixes two problems in the current feed:
 * every url is the canonical page (the feed now links aliases), and turnaround time, sample
 * and fasting are structured fields instead of free text.
 */
export function catalogueItem(i: MedicalTestInput, position: number): JsonLdNode {
  const { '@id': _id, ...rest } = medicalTestNode(i);
  void _id;
  return { '@type': 'ListItem', position, item: rest };
}

export interface HomeCollectionServiceInput {
  /** Page path, e.g. "/locations/jayanagar". The node id is `${url}#home-collection`. */
  path: string;
  name: string;
  /** Plain place names. Service areas only: never turn one into a clinic, address or map pin. */
  areaServed: string[];
}

/**
 * Home sample collection as a Service. Provider, phone and hours come from facts.json, the same
 * records the visible page uses. References the site-wide Organization node rather than redefining it.
 */
export function homeCollectionServiceNode(i: HomeCollectionServiceInput): JsonLdNode {
  const url = absoluteUrl(normalizePath(i.path));
  return {
    '@type': 'Service',
    '@id': `${url}#home-collection`,
    name: i.name,
    url,
    serviceType: 'Home blood sample collection',
    provider: { '@id': schemaIds.organization },
    areaServed: i.areaServed.map((name) => ({ '@type': 'Place', name })),
    hoursAvailable: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: DAYS,
      opens: facts.homeCollection.opens,
      closes: facts.homeCollection.closes,
    },
    availableChannel: {
      '@type': 'ServiceChannel',
      serviceUrl: absoluteUrl('/book'),
      servicePhone: {
        '@type': 'ContactPoint',
        telephone: facts.contact.phoneE164,
        contactType: 'Bookings',
      },
    },
  };
}
