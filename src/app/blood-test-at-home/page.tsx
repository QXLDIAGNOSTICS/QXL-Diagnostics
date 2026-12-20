// /blood-test-at-home  -  Bangalore city hub
// Targets: "blood test at home Bangalore", "home sample collection Bangalore",
// "lab test at home Bangalore", "best lab in Bangalore", "early morning blood test at home".
import { TESTS } from '@/home-collection/data/tests';
import { ZONES } from '@/home-collection/data/localities';
import { SITE } from '@/home-collection/data/site';
import { coreFaqs, prepFaqs, chooseLabFaq } from '@/home-collection/lib/faqs';
import { pageMetadata, graph, labsJsonLd, homeCollectionServiceJsonLd, faqJsonLd, breadcrumbJsonLd, webPageJsonLd } from '@/home-collection/lib/seo';
import { zoneAreas } from '@/home-collection/lib/content';
import { routes } from '@/home-collection/lib/routes';
import { Breadcrumbs, Hero, SlotStrip, PriceTable, HowItWorks, Trust, FaqBlock, AreaLinks, JsonLd, SafetyNote } from '@/home-collection/components/home-collection';

const path = routes.cityHub();
const title = 'Blood Test at Home in Bangalore | Home Collection 6 AM–9 PM | QXL Diagnostics';
const description =
  'Book a blood test at home anywhere in Bangalore. Home sample collection 6 AM to 9 PM, all 7 days, free above ₹1,000. NABL-accredited QXL labs at Kengeri and Yelahanka. See test prices.';

export const metadata = pageMetadata({ title, description, path, index: true });

export default function Page() {
  const faqs = [chooseLabFaq(), ...coreFaqs(), ...prepFaqs()];
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Blood test at home, Bangalore', path }];
  return (
    <main className="hc-page">
      <JsonLd data={graph(webPageJsonLd(path, title), labsJsonLd(), homeCollectionServiceJsonLd(path, 'city'), faqJsonLd(faqs), breadcrumbJsonLd(crumbs))} />
      <Breadcrumbs items={crumbs} />
      <Hero
        h1="Blood Test at Home in Bangalore"
        answer={`QXL Diagnostics collects blood and urine samples at your home anywhere in Bengaluru, ${SITE.homeCollection.label}, starting at ${SITE.homeCollection.earliestSlot}. Samples are tested at our own NABL-accredited labs in Kengeri and Yelahanka, and home collection is free on orders above ₹1,000.`}
        kannada={`ಬೆಂಗಳೂರಿನಾದ್ಯಂತ ಮನೆಯಲ್ಲೇ ರಕ್ತ ಪರೀಕ್ಷೆ - ${SITE.homeCollection.labelKn}`}
      />
      <SlotStrip place="Bangalore" />
      <PriceTable tests={TESTS} heading="Blood test prices in Bangalore with home collection" />
      <HowItWorks />
      {ZONES.map((z) => (
        <AreaLinks key={z.id} heading={`Home collection in ${z.label}`} areas={zoneAreas(z.id)} />
      ))}
      <Trust />
      <FaqBlock faqs={faqs} heading="Blood test at home in Bangalore: your questions answered" />
      <SafetyNote />
    </main>
  );
}
