// /home-test-price/<test>  -  test x Bangalore
// Targets: "<test> price in Bangalore", "<test> at home Bangalore", "thyroid test at home",
// "vitamin D test at home", "full body checkup price Bangalore".
import { notFound } from 'next/navigation';
import { TESTS, TEST_BY_SLUG } from '@/home-collection/data/tests';
import { SITE } from '@/home-collection/data/site';
import { testFaqs, packageFaqs, prepFaqs, chooseLabFaq } from '@/home-collection/lib/faqs';
import { pageMetadata, graph, labsJsonLd, homeCollectionServiceJsonLd, faqJsonLd, breadcrumbJsonLd, webPageJsonLd, testJsonLd } from '@/home-collection/lib/seo';
import { PAGE_LOCALITIES } from '@/home-collection/lib/content';
import { isTestCityIndexable, PRIORITY_LOCALITIES } from '@/home-collection/lib/indexing';
import { priceText, cap } from '@/home-collection/lib/format';
import { routes } from '@/home-collection/lib/routes';
import { Breadcrumbs, Hero, SlotStrip, TestSummary, PrepList, HowItWorks, Trust, FaqBlock, AreaLinks, JsonLd, SafetyNote } from '@/home-collection/components/home-collection';

type Props = { params: Promise<{ test: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return TESTS.map((t) => ({ test: t.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { test } = await params;
  const t = TEST_BY_SLUG[test];
  if (!t) return {};
  const price = t.price != null ? ` – ₹${t.price}` : '';
  return pageMetadata({
    path: routes.testCity(t.slug),
    title: `${cap(t.searchName)} Price in Bangalore${price} | Home Sample Collection 6 AM–9 PM | QXL`,
    description: `${t.name} at home in Bangalore: ${priceText(t)}. Home collection 6 AM to 9 PM, all 7 days, free above ₹1,000. ${t.fasting}. NABL-accredited QXL lab.`,
    index: isTestCityIndexable(t),
  });
}

export default async function Page({ params }: Props) {
  const { test } = await params;
  const t = TEST_BY_SLUG[test];
  if (!t) notFound();
  const path = routes.testCity(t.slug);
  const title = `${t.name} at Home in Bangalore`;
  const own = t.kind === 'package' ? packageFaqs(t, 'Bangalore') : testFaqs(t, 'Bangalore');
  const faqs = [...own, ...prepFaqs().slice(0, 3), chooseLabFaq()];
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Blood test at home, Bangalore', path: routes.cityHub() },
    { name: t.name, path },
  ];
  const areas = PAGE_LOCALITIES.filter((l) => PRIORITY_LOCALITIES.has(l.slug));

  return (
    <main className="hc-page">
      <JsonLd data={graph(webPageJsonLd(path, title), labsJsonLd(), testJsonLd(t, path, 'Bangalore'), homeCollectionServiceJsonLd(path, 'city'), faqJsonLd(faqs), breadcrumbJsonLd(crumbs))} />
      <Breadcrumbs items={crumbs} />
      <Hero
        h1={title}
        answer={`${t.name} price in Bangalore: ${priceText(t)}, including home sample collection ${SITE.homeCollection.label} (first slot ${SITE.homeCollection.earliestSlot}). ${t.fasting}. Tested at QXL Diagnostics' NABL-accredited labs.`}
      />
      <TestSummary t={t} place="Bangalore" />
      <PrepList t={t} />
      <SlotStrip place="Bangalore" />
      <HowItWorks />
      <AreaLinks heading={`${cap(t.searchName)} at home in your area`} areas={areas} testSlug={t.slug} />
      <Trust />
      <FaqBlock faqs={faqs} heading={`${cap(t.searchName)} in Bangalore: FAQs`} />
      <SafetyNote />
    </main>
  );
}
