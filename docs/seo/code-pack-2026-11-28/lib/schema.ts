/**
 * lib/schema.ts
 * JSON-LD builders. Every value comes from lib/site-facts.ts, so schema can never
 * disagree with the visible page again.
 *
 * Rules:
 *  - Emit ONE <script type="application/ld+json"> per page containing an @graph.
 *  - Root layout: organization() + website().
 *  - Only call faqPage() on pages where the same Q&As are VISIBLE. Never sitewide.
 */
import {
  SITE_URL, ORG, CITY, LOCATIONS, HOME_COLLECTION_HOURS,
  type Location, type Hours,
} from "./site-facts";
import { accreditationStatement, performingLabs, type LabTestRecord } from "./test-catalogue";

type Node = Record<string, unknown>;

export const ids = {
  org: `${SITE_URL}/#organization`,
  website: `${SITE_URL}/#website`,
  location: (slug: string) => `${SITE_URL}/centers/${slug}#location`,
  person: (path: string) => `${SITE_URL}${path}#person`,
};

export function graph(...nodes: (Node | Node[] | null | undefined)[]): Node {
  return { "@context": "https://schema.org", "@graph": nodes.flat().filter(Boolean) as Node[] };
}

function openingHours(hours: Hours[]): Node[] {
  return hours.map((h) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: h.days.map((d) => `https://schema.org/${d}`),
    opens: h.opens,
    closes: h.closes,
  }));
}

function postalAddress(loc: Location): Node {
  return {
    "@type": "PostalAddress",
    ...(loc.street ? { streetAddress: loc.street } : {}),
    addressLocality: `${loc.locality}, ${CITY.name}`,
    addressRegion: CITY.region,
    ...(loc.postalCode ? { postalCode: loc.postalCode } : {}),
    addressCountry: CITY.country,
  };
}

/** Qualitify Healthtech / QXL Diagnostics as an organisation. Put in the root layout. */
export function organization(): Node {
  return {
    "@type": ["MedicalOrganization", "Organization"],
    "@id": ids.org,
    name: ORG.brand,
    alternateName: [ORG.fullName, "QXL Diagnostics Bengaluru"],
    legalName: ORG.legalName,
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: ORG.logoUrl },
    email: ORG.email,
    telephone: ORG.phoneE164,
    foundingDate: ORG.foundingYear,
    identifier: { "@type": "PropertyValue", propertyID: "CIN", value: ORG.cin },
    areaServed: { "@type": "City", name: CITY.name },
    founder: { "@id": ids.person("/dr-shantakumar-muruda") },
    subOrganization: LOCATIONS.filter((l) => l.kind === "lab").map((l) => ({ "@id": ids.location(l.slug) })),
    contactPoint: {
      "@type": "ContactPoint",
      telephone: ORG.phoneE164,
      contactType: "customer service",
      areaServed: "IN",
      availableLanguage: ["English", "Kannada", "Hindi"], // CONFIRM
    },
    ...(ORG.sameAs.length ? { sameAs: ORG.sameAs } : {}),
  };
}

export function website(): Node {
  return {
    "@type": "WebSite",
    "@id": ids.website,
    url: SITE_URL,
    name: ORG.brand,
    publisher: { "@id": ids.org },
    inLanguage: ["en-IN", "kn-IN"],
  };
}

/** A physical lab or collection centre. Use on /centers/<slug> and (for both labs) on /centers. */
export function location(loc: Location): Node {
  const node: Node = {
    "@type": ["MedicalBusiness", "DiagnosticLab"],
    "@id": ids.location(loc.slug),
    name: loc.name,
    url: `${SITE_URL}/centers/${loc.slug}`,
    parentOrganization: { "@id": ids.org },
    telephone: ORG.phoneE164,
    image: ORG.logoUrl, // CONFIRM: replace with a real photo of the centre
    medicalSpecialty: ["https://schema.org/LaboratoryScience", "https://schema.org/Pathology"],
    areaServed: { "@type": "City", name: CITY.name },
  };
  if (loc.kind !== "dispatch-hub") node.address = postalAddress(loc);
  if (loc.geo) node.geo = { "@type": "GeoCoordinates", latitude: loc.geo.lat, longitude: loc.geo.lng };
  if (loc.hours.length) node.openingHoursSpecification = openingHours(loc.hours);
  if (loc.mapsUrl) node.hasMap = loc.mapsUrl;
  if (loc.nabl) {
    node.hasCredential = {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "Accreditation",
      name: `NABL accreditation to ${loc.nabl.standard}`,
      identifier: loc.nabl.number,
      expires: loc.nabl.validUntil,
      ...(loc.nabl.scopeUrl ? { url: loc.nabl.scopeUrl } : {}),
      recognizedBy: {
        "@type": "Organization",
        name: "National Accreditation Board for Testing and Calibration Laboratories (NABL)",
        url: "https://nabl-india.org",
      },
    };
  }
  return node;
}

/** Home sample collection as a service with its real service area. Use on the home-collection page. */
export function homeCollectionService(localities: string[]): Node {
  return {
    "@type": "Service",
    "@id": `${SITE_URL}/home-blood-collection-bangalore#service`,
    name: "Home blood sample collection in Bangalore",
    serviceType: "Home sample collection for laboratory tests",
    provider: { "@id": ids.org },
    areaServed: localities.map((name) => ({ "@type": "Place", name: `${name}, ${CITY.name}` })),
    hoursAvailable: openingHours([HOME_COLLECTION_HOURS]),
    offers: { "@type": "Offer", price: 0, priceCurrency: "INR", description: "Free home collection" }, // CONFIRM: minimum order?
  };
}

/**
 * A test page: MedicalWebPage + MedicalTest + priced Service + the performing lab(s).
 * Facility accreditation lives ONLY on the lab node (hasCredential); the test is linked to a
 * lab through availableTest only where catalogue scope says performedHere = true.
 */
export function testPage(t: LabTestRecord): Node[] {
  const url = `${SITE_URL}${t.path}`;
  const statement = accreditationStatement(t);
  const testNode: Node = {
    "@type": "MedicalTest",
    "@id": `${url}#test`,
    name: t.name,
    ...(t.alternateNames.length ? { alternateName: t.alternateNames } : {}),
    description: t.answerBlock,
    relevantSpecialty: t.specialty,
    usesDevice: { "@type": "MedicalDevice", name: t.analyser, description: t.method },
    ...(t.usedToDiagnose.length
      ? { usedToDiagnose: t.usedToDiagnose.map((name) => ({ "@type": "MedicalCondition", name })) }
      : {}),
  };
  const serviceNode: Node = {
    "@type": "Service",
    "@id": `${url}#service`,
    name: `${t.name} in Bangalore`,
    serviceType: "Medical laboratory test",
    provider: { "@id": ids.org },
    areaServed: { "@type": "City", name: CITY.name },
    description: `${t.answerBlock} Sample: ${t.sample.type}. Fasting: ${t.fasting}. Report in about ${t.reportHours} hours. ${statement}`,
    offers: {
      "@type": "Offer",
      price: t.priceInr,
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url,
    },
  };
  const labNodes: Node[] = performingLabs(t).map((lab) => ({
    "@type": ["MedicalBusiness", "DiagnosticLab"],
    "@id": ids.location(lab.slug),
    name: lab.name,
    availableTest: { "@id": `${url}#test` },
  }));
  const pageNode: Node = {
    "@type": "MedicalWebPage",
    "@id": `${url}#webpage`,
    url,
    name: `${t.name} in Bangalore`,
    isPartOf: { "@id": ids.website },
    about: { "@id": `${url}#test` },
    mainEntity: { "@id": `${url}#service` },
    audience: [
      { "@type": "MedicalAudience", audienceType: "Patient" },
      { "@type": "MedicalAudience", audienceType: "Clinician" },
    ],
    reviewedBy: { "@id": ids.person(t.reviewedBy.path) },
    lastReviewed: t.lastReviewed,
    citation: t.references.map((r) => ({
      "@type": "CreativeWork",
      name: r.title,
      publisher: r.publisher,
      datePublished: String(r.year),
      url: r.url,
    })),
  };
  return [pageNode, testNode, serviceNode, ...labNodes];
}

export type Package = { path: string; name: string; parameters: number; priceInr: number; mrpInr?: number; reportHours: number };

/** /packages: an ItemList of priced services. Prices must equal what the page shows. */
export function packageList(pkgs: Package[]): Node {
  return {
    "@type": "ItemList",
    "@id": `${SITE_URL}/packages#list`,
    name: "Health checkup packages in Bangalore",
    itemListElement: pkgs.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Service",
        name: p.name,
        url: `${SITE_URL}${p.path}`,
        provider: { "@id": ids.org },
        description: `${p.parameters} parameters, report in about ${p.reportHours} hours.`,
        offers: { "@type": "Offer", price: p.priceInr, priceCurrency: "INR", url: `${SITE_URL}${p.path}` },
      },
    })),
  };
}

export function breadcrumbs(items: { name: string; path: string }[]): Node {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}${it.path}`,
    })),
  };
}

/** ONLY for Q&As that are visible on the same page. */
export function faqPage(path: string, qas: { q: string; a: string }[]): Node {
  return {
    "@type": "FAQPage",
    "@id": `${SITE_URL}${path}#faq`,
    mainEntity: qas.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

/** /for-doctors: clinician services page. */
export function clinicianServicesPage(path: string, services: { name: string; description: string }[]): Node {
  return {
    "@type": "MedicalWebPage",
    "@id": `${SITE_URL}${path}#webpage`,
    url: `${SITE_URL}${path}`,
    name: "Clinician and hospital services, QXL Diagnostics Bengaluru",
    isPartOf: { "@id": ids.website },
    audience: { "@type": "MedicalAudience", audienceType: "Clinician" },
    mainEntity: {
      "@type": "OfferCatalog",
      name: "Services for referring doctors and hospitals",
      itemListElement: services.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.name, description: s.description, provider: { "@id": ids.org } },
      })),
    },
  };
}

/** Partner hospitals and clinics (local medical partnerships). */
export function partnerList(partners: { name: string; locality: string; url?: string; relationship: string }[]): Node {
  return {
    "@type": "ItemList",
    "@id": `${SITE_URL}/partners#list`,
    name: "QXL Diagnostics partner hospitals and clinics in Bengaluru",
    itemListElement: partners.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "MedicalOrganization",
        name: p.name,
        address: { "@type": "PostalAddress", addressLocality: `${p.locality}, ${CITY.name}`, addressRegion: CITY.region, addressCountry: CITY.country },
        ...(p.url ? { url: p.url } : {}),
        description: p.relationship,
      },
    })),
  };
}

export type Doctor = { path: string; name: string; jobTitle: string; qualifications: string; knowsAbout: string[]; sameAs?: string[] };

export function doctor(d: Doctor): Node {
  return {
    "@type": "Person",
    "@id": ids.person(d.path),
    name: d.name,
    honorificPrefix: "Dr.",
    jobTitle: d.jobTitle,
    description: d.qualifications,
    url: `${SITE_URL}${d.path}`,
    worksFor: { "@id": ids.org },
    knowsAbout: d.knowsAbout,
    ...(d.sameAs?.length ? { sameAs: d.sameAs } : {}),
  };
}
