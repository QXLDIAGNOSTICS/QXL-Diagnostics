// /home-test-price - every catalogue test with its price, server-rendered.
// Targets: "blood test price list Bangalore", "lab test price Bangalore".
import Link from 'next/link';
import { MASTER_CATALOGUE } from '@/lib/masterCatalogue';
import { formatINR } from '@/lib/formatINR';
import { resolveRedirect } from '@/lib/qxl/canonical';
import { SITE } from '@/home-collection/data/site';
import { coreFaqs, prepFaqs } from '@/home-collection/lib/faqs';
import { pageMetadata, graph, labsJsonLd, faqJsonLd, breadcrumbJsonLd, webPageJsonLd } from '@/home-collection/lib/seo';
import { Breadcrumbs, Hero, HowItWorks, Trust, FaqBlock, JsonLd, SafetyNote } from '@/home-collection/components/home-collection';

const path = '/home-test-price';
const title = 'Blood Test Price List in Bangalore | QXL Diagnostics';
const tests = MASTER_CATALOGUE.filter((m) => m.kind === 'test');
const categories = [...new Set(tests.map((t) => t.category))];

export const metadata = pageMetadata({
  path,
  title,
  description: `Prices of ${tests.length} blood and urine tests in Bangalore, with sample type, fasting and report time for each. NABL-accredited QXL labs, home collection 6 AM to 9 PM.`,
  index: true,
});

export default function Page() {
  const faqs = [...coreFaqs(), ...prepFaqs()];
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Test price list', path }];
  const sample = ['cbc', 'hba1c', 'lipid-profile'].flatMap((id) => tests.filter((t) => t.id === id));
  return (
    <main className="hc-page">
      <JsonLd data={graph(webPageJsonLd(path, title), labsJsonLd(), faqJsonLd(faqs), breadcrumbJsonLd(crumbs))} />
      <Breadcrumbs items={crumbs} />
      <Hero
        h1="Blood Test Price List in Bangalore"
        answer={`QXL Diagnostics lists ${tests.length} tests below with their current prices in Bangalore. For example, ${sample.map((t) => `${t.name} is ${formatINR(t.price)}`).join(', ')}. Home collection runs ${SITE.homeCollection.label} and is free on orders above ₹1,000.`}
      />
      {categories.map((category) => (
        <section className="hc-section" key={category}>
          <h2>{category} test prices</h2>
          <div style={{ overflowX: 'auto' }}>
            <table className="hc-table">
              <thead>
                <tr><th scope="col">Test</th><th scope="col">Price</th><th scope="col">Sample</th><th scope="col">Fasting</th><th scope="col">Report time</th></tr>
              </thead>
              <tbody>
                {tests.filter((t) => t.category === category).map((t) => (
                  <tr key={t.id}>
                    <th scope="row"><Link href={resolveRedirect(t.slug)}>{t.name}</Link></th>
                    <td>{formatINR(t.price)}</td>
                    <td>{t.sampleType}</td>
                    <td>{t.fastingInstruction}</td>
                    <td>{t.tat}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <HowItWorks />
      <Trust />
      <FaqBlock faqs={faqs} heading="Test prices and home collection: FAQs" />
      <SafetyNote />
    </main>
  );
}
