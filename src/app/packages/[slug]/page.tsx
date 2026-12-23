/**
 * One page per health package (/packages/quick-fit-package), fed by the CMS.
 * Only packages that pass src/lib/qxl/packagePages.ts get a page; every other slug is a 404.
 */
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { HealthPackage } from '@/lib/api';
import { serverApi } from '@/lib/serverApi';
import { getParameterCount, getPricing, getTat } from '@/lib/packageFacts';
import { absoluteUrl, facts, formatHours, whatsappUrl } from '@/lib/qxl/facts';
import { isPublishablePackage, packageGroups, packagePath } from '@/lib/qxl/packagePages';
import { getReviewRecord } from '@/lib/qxl/review';
import { faqNode, medicalPageGraph, schemaIds, type Crumb, type FaqItem } from '@/lib/qxl/schema';
import { JsonLd } from '@/components/qxl/JsonLd';
import { MedicalReviewByline } from '@/components/qxl/MedicalReviewByline';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const FREE_ABOVE = facts.homeCollection.freeAboveInr ? inr(facts.homeCollection.freeAboveInr) : null;

export async function generateStaticParams() {
  return (await serverApi.packages.list()).filter(isPublishablePackage).map((p) => ({ slug: p.slug }));
}

async function load(params: Props['params']): Promise<HealthPackage | null> {
  const { slug } = await params;
  const packages = await serverApi.packages.list();
  // An empty list means the API is down. Throwing keeps the last good copy of the page instead of caching a 404.
  if (!packages.length) throw new Error('Package list unavailable');
  const p = packages.find((x) => x.slug === slug);
  return p && isPublishablePackage(p) ? p : null;
}

/** Display values. isPublishablePackage() has already checked that all of them exist. */
function view(p: HealthPackage) {
  const { price, mrp } = getPricing(p);
  return {
    price: price ?? 0,
    mrp: mrp && price && mrp > price ? mrp : null,
    count: getParameterCount(p) ?? 0,
    sample: p.details?.sample_type ?? '',
    fasting: p.details?.fasting_hours ?? '',
    report: getTat(p) ?? '',
    groups: packageGroups(p),
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load(params);
  if (!p) return { title: { absolute: 'Package not found | QXL Diagnostics' }, robots: { index: false } };
  const v = view(p);
  const url = absoluteUrl(packagePath(p.slug));
  const title = `${p.name} in Bengaluru: ${v.count} Tests at ${inr(v.price)} | QXL`;
  const description = `${p.name}: ${v.count} parameters for ${inr(v.price)} at QXL Diagnostics, an NABL-accredited lab in Bengaluru. ${v.fasting}. ${v.report}.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { images: [DEFAULT_OG_IMAGE], title, description, url, type: 'website', locale: 'en_IN', siteName: facts.brand.name },
  };
}

export default async function PackagePage({ params }: Props) {
  const p = await load(params);
  if (!p) notFound();

  const v = view(p);
  const path = packagePath(p.slug);
  const homeHours = formatHours(facts.homeCollection);
  const bookHref = `/book?package=${encodeURIComponent(p.name)}`;
  const crumbs: Crumb[] = [
    { name: 'Home', path: '/' },
    { name: 'Health packages', path: '/packages' },
    { name: p.name, path },
  ];

  const keyFacts: [string, string][] = [
    ['Price', inr(v.price)],
    ['Tests included', `${v.count} parameters`],
    ['Sample', v.sample],
    ['Fasting', v.fasting],
    ['Report', v.report],
    ['Home collection', FREE_ABOVE ? `${homeHours}; free above ${FREE_ABOVE}` : homeHours],
  ];

  const faqs: FaqItem[] = [
    {
      question: `What is the price of the ${p.name} in Bengaluru?`,
      answer: `${inr(v.price)} at QXL Diagnostics${v.mrp ? ` (MRP ${inr(v.mrp)})` : ''}.${FREE_ABOVE ? ` Home sample collection is free for orders above ${FREE_ABOVE}.` : ''}`,
    },
    {
      question: `How many tests are included in the ${p.name}?`,
      answer: `${v.count} parameters, covering ${v.groups.map((g) => g.name).join(', ')}.`,
    },
    { question: `Is fasting required for the ${p.name}?`, answer: `${v.fasting}.` },
    { question: `When will I get the ${p.name} report?`, answer: `${v.report}.` },
    ...(p.home_collection_available
      ? [
          {
            question: 'Can the sample be collected at home?',
            answer: `Yes. Home collection runs ${homeHours}. You can also walk in at our laboratories in Kengeri and Yelahanka, ${formatHours(facts.labs[0].walkIn)}.`,
          },
        ]
      : []),
  ];

  const schema = medicalPageGraph(
    { path, title: `${p.name} in Bengaluru`, breadcrumbs: crumbs, dateModified: getReviewRecord(path)?.reviewedOn },
    [
      {
        '@type': 'Service',
        '@id': `${absoluteUrl(path)}#service`,
        name: `${p.name} (${v.count} parameters)`,
        serviceType: 'Preventive health check-up package',
        provider: { '@id': schemaIds.organization },
        areaServed: { '@type': 'City', name: 'Bengaluru' },
        url: absoluteUrl(path),
        offers: {
          '@type': 'Offer',
          price: v.price.toFixed(2),
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock',
          url: absoluteUrl(path),
        },
      },
      faqNode(path, faqs),
    ],
  );

  const h2 = 'text-[#0f2d5e] text-xl sm:text-2xl font-extrabold mb-4';
  const card = 'bg-white border border-slate-200 rounded-2xl p-5 sm:p-7';

  return (
    <main className="bg-[#f8faff] min-h-screen pb-16 text-slate-700">
      <JsonLd data={schema} />
      <div className="max-w-[900px] mx-auto px-4 pt-6 space-y-6">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
          <Link href="/" className="hover:underline">Home</Link> ›{' '}
          <Link href="/packages" className="hover:underline">Health packages</Link> › <span aria-current="page">{p.name}</span>
        </nav>

        <header className={card}>
          <h1 className="text-[#0f2d5e] text-2xl sm:text-4xl font-extrabold leading-tight">{p.name} in Bengaluru</h1>
          <p className="mt-3 text-base">
            {v.count} parameters · <strong className="text-slate-900">{inr(v.price)}</strong>
            {v.mrp ? <s className="ml-2 text-slate-400">{inr(v.mrp)}</s> : null} · NABL-accredited lab ({facts.labs[0].nabl.standard})
          </p>
          <MedicalReviewByline path={path} />
          <Link href={bookHref} className="inline-flex items-center min-h-[44px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold px-6 py-2.5 rounded-full text-sm">
            Book the {p.name}
          </Link>
        </header>

        <section aria-labelledby="facts" className={card}>
          <h2 id="facts" className={h2}>Key facts</h2>
          <dl className="grid sm:grid-cols-2 gap-4">
            {keyFacts.map(([term, value]) => (
              <div key={term}>
                <dt className="text-xs font-bold text-slate-500">{term}</dt>
                <dd className="text-sm font-semibold text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="included" className={card}>
          <h2 id="included" className={h2}>What is included ({v.count} parameters)</h2>
          <div className="grid sm:grid-cols-2 gap-6">
            {v.groups.map((g) => (
              <div key={g.name}>
                <h3 className="text-sm font-extrabold text-[#0f2d5e] mb-2">{g.name} ({g.tests.length})</h3>
                <ul className="list-disc pl-5 space-y-1 text-sm">
                  {g.tests.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {p.who_should_take && (
          <section aria-labelledby="who" className={card}>
            <h2 id="who" className={h2}>Who should take it</h2>
            <p className="text-sm leading-relaxed">{p.who_should_take}</p>
          </section>
        )}

        {p.home_collection_available && (
          <section aria-labelledby="how" className={card}>
            <h2 id="how" className={h2}>How home collection works in Bengaluru</h2>
            <ol className="list-decimal pl-5 space-y-2 text-sm">
              <li>
                Book online, or on WhatsApp at{' '}
                <a href={whatsappUrl(`Hi QXL Diagnostics, I want to book the ${p.name}`)} className="font-bold text-[#2563eb] hover:underline">
                  {facts.contact.phoneDisplay}
                </a>.
              </li>
              <li>A phlebotomist visits in your chosen slot, {homeHours}.</li>
              <li>Samples are tested at our NABL-accredited laboratories in Kengeri and Yelahanka.</li>
              <li>Your report is shared digitally.</li>
            </ol>
          </section>
        )}

        <section aria-labelledby="faq" className={card}>
          <h2 id="faq" className={h2}>Frequently asked questions</h2>
          {faqs.map((f) => (
            <details key={f.question} className="border-t border-slate-100 py-3">
              <summary className="cursor-pointer font-bold text-sm text-slate-900">{f.question}</summary>
              <p className="mt-2 text-sm">{f.answer}</p>
            </details>
          ))}
        </section>
      </div>
    </main>
  );
}
