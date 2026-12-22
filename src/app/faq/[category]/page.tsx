import { fitDescription } from '@/lib/seo/description';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { FAQ_CATEGORIES, categoryById, faqsFor } from '@/home-collection/lib/faq-bank';
import { pageMetadata, graph, faqJsonLd, breadcrumbJsonLd, webPageJsonLd, labsJsonLd } from '@/home-collection/lib/seo';
import { routes } from '@/home-collection/lib/routes';
import { Breadcrumbs, Hero, FaqBlock, JsonLd, SafetyNote } from '@/home-collection/components/home-collection';

type Props = { params: Promise<{ category: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => FAQ_CATEGORIES.map((c) => ({ category: c.id }));

export async function generateMetadata({ params }: Props) {
  const { category } = await params;
  const c = categoryById(category);
  if (!c) return {};
  return pageMetadata({
    path: routes.faqCategory(c.id), index: faqsFor(c.id).length > 0,
    title: `${c.label}: FAQs | QXL Diagnostics Bengaluru`,
    description: fitDescription(`${c.intro} ${faqsFor(c.id).length} answers from QXL Diagnostics, Bengaluru.`),
  });
}

export default async function Page({ params }: Props) {
  const { category } = await params;
  const c = categoryById(category);
  if (!c) notFound();
  const faqs = faqsFor(c.id);
  const path = routes.faqCategory(c.id);
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'FAQs', path: routes.faqHub() }, { name: c.label, path }];
  return (
    <main className="hc-page">
      <JsonLd data={graph(webPageJsonLd(path, c.heading), labsJsonLd(), faqJsonLd(faqs), breadcrumbJsonLd(crumbs))} />
      <Breadcrumbs items={crumbs} />
      <Hero h1={c.heading} answer={c.intro} />
      <FaqBlock faqs={faqs} heading={`${c.label}: ${faqs.length} questions answered`} />
      <section className="hc-section">
        <h2>More topics</h2>
        <ul className="hc-chips">
          {FAQ_CATEGORIES.filter((x) => x.id !== c.id).map((x) => (
            <li key={x.id}><Link href={routes.faqCategory(x.id)}>{x.label}</Link></li>
          ))}
        </ul>
      </section>
      <SafetyNote />
    </main>
  );
}
