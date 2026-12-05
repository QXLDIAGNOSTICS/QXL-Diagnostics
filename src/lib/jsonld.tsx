import {
  SITE_URL,
  ORG,
  LABS,
  FOUNDER,
  CONSULTANTS,
  HOME_COLLECTION,
  type Lab,
  type Hours,
  type Doctor,
} from '@/lib/qxl-facts';

export type JsonObject = { [key: string]: unknown };

export function JsonLd({ data }: { data: JsonObject }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

export const ID = {
  company: `${SITE_URL}/#company`,
  brand: `${SITE_URL}/#organization`,
  website: `${SITE_URL}/#website`,
  homeCollection: `${SITE_URL}/#home-collection`,
  lab: (lab: Lab) => `${lab.pageUrl}#lab`,
  person: (d: Doctor) => `${d.profileUrl}#person`,
};

const nonEmpty = (xs: readonly string[]) => xs.filter((x) => x.length > 0);

export function hoursSpec(h: Hours): JsonObject {
  return {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: [...h.days],
    opens: h.opens,
    closes: h.closes,
  };
}

function nablCredential(lab: Lab): JsonObject {
  return {
    '@type': 'EducationalOccupationalCredential',
    name: `NABL accreditation ${lab.nabl.certificate} (${lab.nabl.standard}), ${lab.shortName}`,
    credentialCategory: 'Medical laboratory accreditation',
    identifier: lab.nabl.certificate,
    dateCreated: lab.nabl.issued,
    expires: lab.nabl.validUntil,
    url: lab.nabl.certificateImage,
    recognizedBy: {
      '@type': 'Organization',
      name: 'National Accreditation Board for Testing and Calibration Laboratories (NABL)',
      url: 'https://nabl-india.org',
    },
  };
}

export function labNode(lab: Lab): JsonObject {
  return {
    '@type': ['MedicalBusiness', 'DiagnosticLab'],
    '@id': ID.lab(lab),
    name: lab.name,
    url: lab.pageUrl,
    parentOrganization: { '@id': ID.brand },
    telephone: lab.phoneE164,
    email: ORG.email,
    image: ORG.logoUrl,
    address: { '@type': 'PostalAddress', ...lab.address },
    geo: { '@type': 'GeoCoordinates', latitude: lab.geo.latitude, longitude: lab.geo.longitude },
    hasMap: `https://www.google.com/maps/place/?q=place_id:${lab.googlePlaceId}`,
    openingHoursSpecification: [hoursSpec(lab.walkInHours)],
    medicalSpecialty: ['https://schema.org/LaboratoryScience', 'https://schema.org/Pathology'],
    hasCredential: nablCredential(lab),
    ...(lab.processing24x7
      ? {
          amenityFeature: {
            '@type': 'LocationFeatureSpecification',
            name: 'Sample processing 24x7 for emergency and hospital samples (walk-in hours as listed)',
            value: true,
          },
        }
      : {}),
  };
}

export function personNode(d: Doctor): JsonObject {
  return {
    '@type': 'Person',
    '@id': ID.person(d),
    name: d.name,
    ...(d.givenName ? { givenName: d.givenName } : {}),
    ...(d.familyName ? { familyName: d.familyName } : {}),
    honorificPrefix: 'Dr.',
    jobTitle: d.jobTitle,
    url: d.profileUrl,
    worksFor: { '@id': ID.brand },
    knowsAbout: d.knowsAbout,
    hasCredential: d.qualifications.map((q) => ({
      '@type': 'EducationalOccupationalCredential',
      name: q.name,
      ...(q.awardedBy ? { recognizedBy: { '@type': 'Organization', name: q.awardedBy } } : {}),
    })),
    ...(d.sameAs.length ? { sameAs: d.sameAs } : {}),
  };
}

export function breadcrumbNode(items: { name: string; url: string }[]): JsonObject {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

export function organizationGraph(): JsonObject {
  const doctors = [FOUNDER, ...CONSULTANTS];
  const company: JsonObject = {
    '@type': 'Organization',
    '@id': ID.company,
    name: ORG.legalName,
    legalName: ORG.legalName,
    identifier: { '@type': 'PropertyValue', propertyID: 'CIN', value: ORG.cin },
    url: SITE_URL,
    founder: { '@id': ID.person(FOUNDER) },
    brand: { '@id': ID.brand },
    ...(ORG.wikidata.company ? { sameAs: [ORG.wikidata.company] } : {}),
  };
  const brand: JsonObject = {
    '@type': 'DiagnosticLab',
    '@id': ID.brand,
    name: ORG.brandName,
    alternateName: [...ORG.alternateNames],
    description: ORG.description,
    url: SITE_URL,
    logo: { '@type': 'ImageObject', url: ORG.logoUrl },
    email: ORG.email,
    telephone: ORG.phoneE164,
    parentOrganization: { '@id': ID.company },
    founder: { '@id': ID.person(FOUNDER) },
    employee: doctors.map((d) => ({ '@id': ID.person(d) })),
    department: LABS.map((lab) => ({ '@id': ID.lab(lab) })),
    hasCredential: LABS.map(nablCredential),
    areaServed: { '@type': 'City', name: 'Bengaluru' },
    knowsLanguage: [...ORG.languages],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      telephone: ORG.phoneE164,
      email: ORG.email,
      availableLanguage: [...ORG.languages],
      hoursAvailable: hoursSpec(ORG.supportHours),
    },
    sameAs: nonEmpty([...ORG.socialProfiles, ORG.wikidata.brand]),
  };
  const homeCollection: JsonObject = {
    '@type': 'Service',
    '@id': ID.homeCollection,
    name: 'Home blood sample collection',
    serviceType: 'Home sample collection',
    provider: { '@id': ID.brand },
    areaServed: { '@type': 'City', name: 'Bengaluru' },
    hoursAvailable: hoursSpec(HOME_COLLECTION.hours),
    url: HOME_COLLECTION.areaCheckUrl,
  };
  const website: JsonObject = {
    '@type': 'WebSite',
    '@id': ID.website,
    url: SITE_URL,
    name: ORG.brandName,
    publisher: { '@id': ID.brand },
    inLanguage: ['en-IN', 'kn-IN'],
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [company, brand, ...LABS.map(labNode), homeCollection, ...doctors.map(personNode), website],
  };
}

export function labPageGraph(lab: Lab): JsonObject {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      labNode(lab),
      breadcrumbNode([
        { name: 'Home', url: SITE_URL },
        { name: 'Locations', url: `${SITE_URL}/locations` },
        { name: lab.shortName, url: lab.pageUrl },
      ]),
    ],
  };
}

export function profilePageGraph(d: Doctor): JsonObject {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        '@id': `${d.profileUrl}#page`,
        url: d.profileUrl,
        name: `${d.name} | ${ORG.brandName}`,
        mainEntity: { '@id': ID.person(d) },
      },
      personNode(d),
    ],
  };
}

export type TestSchemaInput = {
  url: string;
  pageName: string;
  testName: string;
  alternateNames?: string[];
  description: string;
  price: number | null;
  priceValidUntil?: string;
  usedToDiagnose?: string[];
  faqs: { q: string; a: string }[];
  breadcrumbs: { name: string; url: string }[];
  reviewedBy?: Doctor | null;
  lastReviewed?: string | null;
  areaServed?: string;
};

export function testPageGraph(t: TestSchemaInput): JsonObject {
  const testId = `${t.url}#test`;
  const where = t.areaServed ?? 'Bengaluru';
  const graph: JsonObject[] = [
    {
      '@type': 'MedicalWebPage',
      '@id': `${t.url}#page`,
      url: t.url,
      name: t.pageName,
      about: { '@id': testId },
      mainEntity: { '@id': testId },
      publisher: { '@id': ID.brand },
      inLanguage: 'en-IN',
      ...(t.reviewedBy && t.lastReviewed
        ? { reviewedBy: { '@id': ID.person(t.reviewedBy) }, lastReviewed: t.lastReviewed }
        : {}),
    },
    {
      '@type': 'MedicalTest',
      '@id': testId,
      name: t.testName,
      ...(t.alternateNames?.length ? { alternateName: t.alternateNames } : {}),
      description: t.description,
      ...(t.usedToDiagnose?.length
        ? { usedToDiagnose: t.usedToDiagnose.map((name) => ({ '@type': 'MedicalCondition', name })) }
        : {}),
    },
    {
      '@type': 'Service',
      '@id': `${t.url}#service`,
      name: `${t.testName} in ${where}`,
      serviceType: 'Medical laboratory test',
      provider: { '@id': ID.brand },
      areaServed: { '@type': 'Place', name: where },
      ...(t.price != null
        ? {
            offers: {
              '@type': 'Offer',
              price: t.price,
              priceCurrency: 'INR',
              availability: 'https://schema.org/InStock',
              url: t.url,
              ...(t.priceValidUntil ? { priceValidUntil: t.priceValidUntil } : {}),
            },
          }
        : {}),
    },
    breadcrumbNode(t.breadcrumbs),
  ];
  if (t.reviewedBy && t.lastReviewed) graph.push(personNode(t.reviewedBy));
  if (t.faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${t.url}#faq`,
      mainEntity: t.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

