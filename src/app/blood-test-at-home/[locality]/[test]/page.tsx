// /blood-test-at-home/<locality>/<test>  -  test x locality
// Targets: "<test> price in <area>", "<test> at home <area>", "full body checkup at home <area> price".
import { notFound } from 'next/navigation';
import { TESTS, TEST_BY_SLUG } from '@/home-collection/data/tests';
import { SITE } from '@/home-collection/data/site';
import { testFaqs, packageFaqs, prepFaqs, localityFaqs } from '@/home-collection/lib/faqs';
import { pageMetadata, graph, labsJsonLd, homeCollectionServiceJsonLd, faqJsonLd, breadcrumbJsonLd, webPageJsonLd, testJsonLd } from '@/home-collection/lib/seo';
import { PAGE_LOCALITIES, LOCALITY_BY_SLUG, ZONE_BY_ID, neighbours, spellings } from '@/home-collection/lib/content';
import { isTestLocalityIndexable, PRIORITY_LOCALITIES } from '@/home-collection/lib/indexing';
import { priceText, cap } from '@/home-collection/lib/format';
import { routes } from '@/home-collection/lib/routes';
import { Breadcrumbs, Hero, SlotStrip, TestSummary, PrepList, HowItWorks, Trust, FaqBlock, AreaLinks, JsonLd, SafetyNote } from '@/home-collection/components/home-collection';

type Props = { params: Promise<{ locality: string; test: string }> };

// Pre-build only the priority localities (about 40 x 19 pages). The other ~4,700 combinations render
// on first request and are then cached, so the build does not grow by thousands of pages.
// Unknown slugs still 404 (notFound() below).
export const dynamicParams = true;
export const revalidate = 86400;
export function generateStaticParams() {
  return PAGE_LOCALITIES.filter((l) => PRIORITY_LOCALITIES.has(l.slug)).flatMap((l) => TESTS.map((t) => ({ locality: l.slug, test: t.slug })));
}

export async function generateMetadata({ params }: Props) {
  const { locality, test } = await params;
  const loc = LOCALITY_BY_SLUG[locality];
  const t = TEST_BY_SLUG[test];
  if (!loc || !t) return {};
  const price = t.price != null ? ` – ₹${t.price}` : '';
  return pageMetadata({
    path: routes.testLocality(loc.slug, t.slug),
    title: `${cap(t.searchName)} Price in ${loc.name}, Bangalore${price} | Home Collection from 6 AM | QXL`,
    description: `${t.name} at home in ${loc.name}: ${priceText(t)}. Sample collected 6 AM to 9 PM, all 7 days. ${t.fasting}. Tested at QXL's NABL-accredited lab.`,
    index: isTestLocalityIndexable(loc, t),
  });
}

export default async function Page({ params }: Props) {
  const { locality, test } = await params;
  const loc = LOCALITY_BY_SLUG[locality];
  const t = TEST_BY_SLUG[test];
  if (!loc || !t) notFound();
  const zone = ZONE_BY_ID[loc.zone];
  const near = neighbours(loc, 10);
  const path = routes.testLocality(loc.slug, t.slug);
  const title = `${t.name} at Home in ${loc.name}, Bangalore`;
  const own = t.kind === 'package' ? packageFaqs(t, loc.name) : testFaqs(t, loc.name);
  const faqs = [...own, localityFaqs(loc, zone, near)[0], prepFaqs()[1], prepFaqs()[4]];
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Blood test at home, Bangalore', path: routes.cityHub() },
    { name: loc.name, path: routes.locality(loc.slug) },
    { name: t.name, path },
  ];

  return (
    <main className="hc-page">
      <JsonLd data={graph(webPageJsonLd(path, title), labsJsonLd(), testJsonLd(t, path, loc.name), homeCollectionServiceJsonLd(path, [loc]), faqJsonLd(faqs), breadcrumbJsonLd(crumbs))} />
      <Breadcrumbs items={crumbs} />
      <Hero
        h1={title}
        answer={`${t.name} price in ${loc.name}${spellings(loc)}: ${priceText(t)}, with the sample collected at your home ${SITE.homeCollection.label} (first slot ${SITE.homeCollection.earliestSlot}). ${t.fasting}. Tested at QXL Diagnostics' NABL-accredited lab.`}
      />
      <TestSummary t={t} place={loc.name} />
      <PrepList t={t} />
      <SlotStrip place={loc.name} />
      <HowItWorks />
      <AreaLinks heading={`${cap(t.searchName)} at home near ${loc.name}`} areas={near} testSlug={t.slug} />
      <Trust />
      <FaqBlock faqs={faqs} heading={`${cap(t.searchName)} in ${loc.name}: FAQs`} />
      <SafetyNote />
    </main>
  );
}
