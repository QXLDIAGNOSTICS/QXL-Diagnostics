// /blood-test-at-home/<locality>  -  one page per real Bangalore area
// Targets: "blood test at home in <area>", "home sample collection <area>",
// "lab test near me" (local intent), "best lab in <area>", "full body checkup at home <area>".
import { notFound } from 'next/navigation';
import { TESTS } from '@/home-collection/data/tests';
import { SITE } from '@/home-collection/data/site';
import { localityFaqs, prepFaqs, coreFaqs } from '@/home-collection/lib/faqs';
import { pageMetadata, graph, labsJsonLd, homeCollectionServiceJsonLd, faqJsonLd, breadcrumbJsonLd, webPageJsonLd } from '@/home-collection/lib/seo';
import { PAGE_LOCALITIES, LOCALITY_BY_SLUG, ZONE_BY_ID, neighbours, spellings } from '@/home-collection/lib/content';
import Link from 'next/link';
import { isLocalityIndexable, EXISTING_LOCATION_PAGE } from '@/home-collection/lib/indexing';
import { routes } from '@/home-collection/lib/routes';
import { Breadcrumbs, Hero, SlotStrip, PriceTable, HowItWorks, Trust, FaqBlock, AreaLinks, TestLinks, JsonLd, SafetyNote } from '@/home-collection/components/home-collection';

type Props = { params: Promise<{ locality: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return PAGE_LOCALITIES.map((l) => ({ locality: l.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { locality } = await params;
  const loc = LOCALITY_BY_SLUG[locality];
  if (!loc) return {};
  return pageMetadata({
    path: routes.locality(loc.slug),
    title: `Blood Test at Home in ${loc.name}, Bangalore | 6 AM–9 PM | QXL Diagnostics`,
    description: `Home blood sample collection in ${loc.name}${spellings(loc)}, Bangalore from 6 AM to 9 PM, all 7 days. Free above ₹1,000. Test prices, fasting advice and NABL-accredited reports.`,
    index: isLocalityIndexable(loc),
  });
}

export default async function Page({ params }: Props) {
  const { locality } = await params;
  const loc = LOCALITY_BY_SLUG[locality];
  if (!loc) notFound();
  const zone = ZONE_BY_ID[loc.zone];
  const near = neighbours(loc, 12);
  const path = routes.locality(loc.slug);
  const title = `Blood Test at Home in ${loc.name}, Bangalore`;
  const faqs = [...localityFaqs(loc, zone, near), ...prepFaqs().slice(0, 4), coreFaqs(loc.name)[4]];
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Blood test at home, Bangalore', path: routes.cityHub() },
    { name: loc.name, path },
  ];
  const packages = TESTS.filter((t) => t.kind === 'package');
  const tests = TESTS.filter((t) => t.kind === 'test');

  return (
    <main className="hc-page">
      <JsonLd data={graph(webPageJsonLd(path, title), labsJsonLd(), homeCollectionServiceJsonLd(path, [loc, ...near]), faqJsonLd(faqs), breadcrumbJsonLd(crumbs))} />
      <Breadcrumbs items={crumbs} />
      <Hero
        h1={title}
        answer={`Yes - QXL Diagnostics collects blood and urine samples at home in ${loc.name}${spellings(loc)}, ${SITE.homeCollection.label}. The first slot is at ${SITE.homeCollection.earliestSlot}, so fasting tests can be done before breakfast. Samples are tested at QXL's own NABL-accredited lab, and collection is free above ₹1,000.`}
        kannada={`${loc.name} - ಮನೆಯಲ್ಲೇ ರಕ್ತ ಪರೀಕ್ಷೆ, ${SITE.homeCollection.labelKn}`}
      />
      {EXISTING_LOCATION_PAGE[loc.slug] && (
        <p className="hc-note">
          Our main page for this area: <Link href={EXISTING_LOCATION_PAGE[loc.slug]}>QXL Diagnostics in {loc.name}</Link>.
        </p>
      )}
      <SlotStrip place={loc.name} />
      <PriceTable tests={packages} locality={loc} heading={`Full body checkup at home in ${loc.name}: packages and prices`} />
      <PriceTable tests={tests} locality={loc} heading={`Blood test prices in ${loc.name} with home collection`} />
      <HowItWorks />
      <AreaLinks heading={`Also serving areas near ${loc.name} (${zone.label})`} areas={near} />
      <TestLinks heading={`Popular tests at home in ${loc.name}`} locality={loc} />
      <Trust />
      <FaqBlock faqs={faqs} heading={`Home blood test in ${loc.name}: FAQs`} />
      <SafetyNote />
    </main>
  );
}
