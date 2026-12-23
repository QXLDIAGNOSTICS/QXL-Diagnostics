import { fitDescription } from "@/lib/seo/description";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import { resolveRedirect } from "@/lib/qxl/canonical";
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TOP_TESTS, isPublishable, type TopTest } from '@/data/top-tests';
import { TEST_AREAS, type TestArea } from '@/data/test-areas';
import {
  SITE_URL,
  ORG,
  HOME_COLLECTION,
  getLab,
  formatHours,
  formatDate,
  titleFromSlug,
  type Lab,
} from '@/lib/qxl-facts';
import { JsonLd, testPageGraph } from '@/lib/jsonld';
import { TestFacts, answerSentence, type TestFactsProps } from '@/components/TestFacts';

type Params = { slug: string; test: string };
type Resolved = { area: TestArea; test: TopTest; lab: Lab };

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return TEST_AREAS.flatMap((area) =>
    TOP_TESTS.filter(isPublishable).map((test) => ({ slug: area.slug, test: test.slug }))
  );
}

function resolve(p: Params): Resolved | null {
  const area = TEST_AREAS.find((a) => a.slug === p.slug);
  const test = TOP_TESTS.find((t) => t.slug === p.test);
  if (!area || !test || !isPublishable(test)) return null;
  return { area, test, lab: getLab(area.nearestLab) };
}

const pathOf = ({ area, test }: Resolved) => `/locations/${area.slug}/${test.slug}`;

function factsProps({ area, test, lab }: Resolved): TestFactsProps {
  return {
    testName: test.name,
    areaName: area.name,
    price: test.price,
    reportTime: test.reportTime,
    sampleType: test.sampleType,
    preparation: test.preparation,
    homeCollection: test.homeCollection,
    lab,
  };
}

function buildFaqs({ area, test, lab }: Resolved): { q: string; a: string }[] {
  const labLine = `the ${lab.shortName} (${lab.address.streetAddress}, ${lab.address.addressLocality} ${lab.address.postalCode}), open ${formatHours(lab.walkInHours)}`;
  return [
    {
      q: `How much does the ${test.name} cost in ${area.name}?`,
      a: `It costs ₹${test.price} at ${ORG.brandName}. Book on ${ORG.phoneDisplay} or WhatsApp.`,
    },
    {
      q: `Do I need to fast for the ${test.name}?`,
      a: `${test.preparation}.`,
    },
    {
      q: `When will I get my ${test.name} report?`,
      a: `Reports are ready in ${test.reportTime} and are sent to you digitally.`,
    },
    {
      q: `Where can I give my sample in ${area.name}?`,
      a: `At ${labLine}${test.homeCollection ? `, or at home: home collection runs ${formatHours(HOME_COLLECTION.hours)}` : ''}.`,
    },
    {
      q: `Is ${ORG.brandName} NABL accredited?`,
      a: `Yes. The ${lab.shortName} holds NABL certificate ${lab.nabl.certificate} under ${lab.nabl.standard}, valid until ${formatDate(lab.nabl.validUntil)}. Accreditation covers the tests listed in the certificate's scope.`,
    },
  ];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const r = resolve(await params);
  if (!r) return {};
  const title = `${r.test.name} in ${r.area.name}, Bengaluru: ₹${r.test.price}, report in ${r.test.reportTime}`;
  return {
    title,
    description: fitDescription(answerSentence(factsProps(r))),
    alternates: { canonical: `${SITE_URL}${pathOf(r)}` },
    openGraph: { images: [DEFAULT_OG_IMAGE], title, url: `${SITE_URL}${pathOf(r)}`, type: 'website' },
  };
}

export default async function LocalTestPage({ params }: { params: Promise<Params> }) {
  const r = resolve(await params);
  if (!r) notFound();
  const { area, test, lab } = r;
  const url = `${SITE_URL}${pathOf(r)}`;
  const faqs = buildFaqs(r);
  const others = TOP_TESTS.filter((t) => isPublishable(t) && t.slug !== test.slug);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 space-y-6 text-slate-800">
      <JsonLd
        data={testPageGraph({
          url,
          pageName: `${test.name} in ${area.name}, Bengaluru | ${ORG.brandName}`,
          testName: test.name,
          alternateNames: test.alternateNames,
          description: test.whatItChecks,
          price: test.price,
          usedToDiagnose: test.usedToDiagnose,
          faqs,
          areaServed: `${area.name}, Bengaluru`,
          breadcrumbs: [
            { name: 'Home', url: SITE_URL },
            { name: 'Locations', url: `${SITE_URL}/locations` },
            { name: area.name, url: `${SITE_URL}/locations/${area.slug}` },
            { name: test.name, url },
          ],
        })}
      />

      <nav aria-label="Breadcrumb" className="text-xs font-semibold text-slate-500">
        <Link href="/" className="hover:underline">Home</Link> ›{' '}
        <Link href="/locations" className="hover:underline">Locations</Link> ›{' '}
        <Link href={resolveRedirect(`/locations/${area.slug}`)} className="hover:underline">{area.name}</Link> ›{' '}
        <span className="text-slate-800">{test.name}</span>
      </nav>

      <h1 className="text-3xl sm:text-4xl font-black text-[#0f2d5e]">
        {test.name} in {area.name}, Bengaluru
      </h1>

      <TestFacts {...factsProps(r)} />

      <section className="space-y-2">
        <h2 className="text-xl font-extrabold text-[#0f2d5e]">What the {test.name} checks</h2>
        <p className="text-sm leading-relaxed text-slate-700">{test.whatItChecks}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-extrabold text-[#0f2d5e]">
          Where to give your sample in {area.name}
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
          <li>
            Walk in at the {lab.shortName}: {lab.address.streetAddress}, {lab.address.addressLocality}{' '}
            {lab.address.postalCode}. Open {formatHours(lab.walkInHours)}.
          </li>
          {test.homeCollection && (
            <li>
              Home collection in {area.name}: {formatHours(HOME_COLLECTION.hours)}.{' '}
              <a href={HOME_COLLECTION.areaCheckUrl} className="font-semibold text-[#1d4ed8] hover:underline">
                Check your PIN code
              </a>
              .
            </li>
          )}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold text-[#0f2d5e]">Frequently asked questions</h2>
        {faqs.map((f) => (
          <div key={f.q} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1">
            <h3 className="font-bold text-sm text-[#0f2d5e]">{f.q}</h3>
            <p className="text-sm text-slate-700">{f.a}</p>
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-extrabold text-[#0f2d5e]">Related</h2>
        <ul className="list-disc pl-5 space-y-1 text-sm">
          <li>
            <Link href={test.testPagePath} className="font-semibold text-[#1d4ed8] hover:underline">
              {test.name}: full guide, reference ranges and preparation
            </Link>
          </li>
          <li>
            <Link href={resolveRedirect(`/locations/${area.slug}`)} className="font-semibold text-[#1d4ed8] hover:underline">
              All tests and packages in {area.name}
            </Link>
          </li>
          <li>
            <Link href={new URL(lab.pageUrl).pathname} className="font-semibold text-[#1d4ed8] hover:underline">
              {lab.shortName}: address, hours and NABL certificate
            </Link>
          </li>
          {others.map((t) => (
            <li key={t.slug}>
              <Link href={`/locations/${area.slug}/${t.slug}`} className="font-semibold text-[#1d4ed8] hover:underline">
                {t.name} in {area.name}
              </Link>
            </li>
          ))}
          {area.nearbyAreaSlugs.map((s) => (
            <li key={s}>
              <Link href={resolveRedirect(`/locations/${s}`)} className="font-semibold text-[#1d4ed8] hover:underline">
                Home blood collection in {titleFromSlug(s)}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

