import { fitTitle } from "@/lib/seo/title";
import { fitDescription } from "@/lib/seo/description";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from 'next';
import { SITE } from '../data/site';
import type { Locality } from '../data/localities';
import type { LabTest } from '../data/tests';
import type { Faq } from './faqs';
import { absUrl } from './format';
import { labNode } from '@/lib/qxl/schema';

export function pageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  index: boolean;
}): Metadata {
  const url = absUrl(opts.path);
  const title = fitTitle(opts.title);
  const description = fitDescription(opts.description);
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: opts.index ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { images: [DEFAULT_OG_IMAGE], title, description, url, siteName: SITE.brand, locale: 'en_IN', type: 'website' },
  };
}

const orgId = absUrl('/#organization');

/** Lab locations: the site's own DiagnosticLab nodes (src/lib/qxl/schema.ts), so these pages
 *  reference the same @id, name, address and NABL credential as the rest of qxldiagnostics.com
 *  instead of creating duplicate lab entities. */
export function labsJsonLd() {
  return SITE.labs.map((l) => labNode(l.id));
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** The home-collection service, with the areas it covers and its 6 AM-9 PM hours. */
export function homeCollectionServiceJsonLd(path: string, areas: Locality[] | 'city') {
  return {
    '@type': 'Service',
    '@id': absUrl(path + '#service'),
    name: 'Home blood sample collection',
    serviceType: 'Home sample collection for laboratory tests',
    provider: { '@id': orgId },
    areaServed:
      areas === 'city'
        ? { '@type': 'City', name: 'Bengaluru', alternateName: 'Bangalore' }
        : areas.map((a) => ({ '@type': 'Place', name: `${a.name}, Bengaluru` })),
    hoursAvailable: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS, opens: SITE.homeCollection.opens, closes: SITE.homeCollection.closes }],
    offers: {
      '@type': 'Offer',
      description: `Free home collection on orders above ₹${SITE.homeCollection.freeAbove}`,
      eligibleTransactionVolume: { '@type': 'PriceSpecification', minPrice: SITE.homeCollection.freeAbove, priceCurrency: 'INR' },
      price: 0,
      priceCurrency: 'INR',
    },
  };
}

/** A test with an Offer - only emitted when a real price exists. */
export function testJsonLd(t: LabTest, path: string, place: string) {
  const base: Record<string, unknown> = {
    '@type': 'MedicalTest',
    '@id': absUrl(path + '#test'),
    name: t.name,
    alternateName: t.aka,
    description: t.checks,
  };
  if (t.price == null) return base;
  return {
    ...base,
    offers: {
      '@type': 'Offer',
      price: t.price,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      areaServed: { '@type': 'Place', name: `${place}, Bengaluru` },
      seller: { '@id': orgId },
      url: absUrl(path),
    },
  };
}

export function faqJsonLd(faqs: Faq[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absUrl(it.path) })),
  };
}

export function webPageJsonLd(path: string, name: string) {
  return {
    '@type': 'MedicalWebPage',
    '@id': absUrl(path),
    url: absUrl(path),
    name,
    inLanguage: 'en-IN',
    lastReviewed: SITE.lastReviewed,
    reviewedBy: { '@type': 'Person', name: SITE.reviewedByName, honorificPrefix: 'Dr.', jobTitle: SITE.reviewedByCredential },
    publisher: { '@id': orgId },
  };
}

export function graph(...nodes: unknown[]) {
  return { '@context': 'https://schema.org', '@graph': nodes.flat() };
}
