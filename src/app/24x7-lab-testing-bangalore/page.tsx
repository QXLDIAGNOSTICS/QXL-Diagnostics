import { fitTitle } from "@/lib/seo/title";
import type { Metadata } from 'next';
import {
  SITE_URL,
  ORG,
  LABS,
  HOME_COLLECTION,
  PARTNER_CENTRE_HOURS,
  getLab,
  formatHours,
  telHref,
} from '@/lib/qxl-facts';
import { JsonLd, breadcrumbNode, labNode, ID } from '@/lib/jsonld';

const PATH = '/24x7-lab-testing-bangalore';
const kengeri = getLab('kengeri');

const ANSWER = `${ORG.brandName} processes samples 24x7 at its NABL-accredited Kengeri lab (${kengeri.nabl.certificate}). Walk-in sample collection is not 24 hours: the Kengeri lab is open ${formatHours(kengeri.walkInHours)}, the Yelahanka North Hub ${formatHours(getLab('yelahanka').walkInHours)}, and home collection runs ${formatHours(HOME_COLLECTION.hours)}. For anything urgent, call the 24x7 line on ${ORG.phoneDisplay}.`;

const NIGHT_STEPS: string[] = [
  `Call or WhatsApp the 24x7 line: ${ORG.phoneDisplay}.`,
];

const FAQS = [
  {
    q: `Is ${ORG.brandName} open 24 hours?`,
    a: `The Kengeri lab processes samples 24x7, but walk-in collection runs ${formatHours(kengeri.walkInHours)}. Call ${ORG.phoneDisplay} for urgent testing outside these hours.`,
  },
  {
    q: 'Can hospitals send emergency samples at night?',
    a: `Yes. The Kengeri lab runs 24x7 processing for emergency and hospital samples. Call ${ORG.phoneDisplay} before sending a sample.`,
  },
  {
    q: 'What are the home collection hours?',
    a: `Home sample collection runs ${formatHours(HOME_COLLECTION.hours)} in serviceable Bengaluru PIN codes.`,
  },
];

export const metadata: Metadata = {
  title: fitTitle('24x7 Lab Testing in Bengaluru: Hours & Urgent Samples | QXL'),
  description: 'QXL Diagnostics processes samples 24x7 at its NABL-accredited Kengeri lab. See walk-in and home collection hours, and how to send an urgent sample at night.',
  alternates: { canonical: `${SITE_URL}${PATH}` },
};

export default function Lab24x7Page() {
  const url = `${SITE_URL}${PATH}`;
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 space-y-8 text-slate-800">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              '@id': `${url}#page`,
              url,
              name: '24x7 lab testing in Bengaluru',
              description: ANSWER,
              about: { '@id': ID.lab(kengeri) },
              publisher: { '@id': ID.brand },
            },
            ...LABS.map(labNode),
            {
              '@type': 'FAQPage',
              '@id': `${url}#faq`,
              mainEntity: FAQS.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
            breadcrumbNode([
              { name: 'Home', url: SITE_URL },
              { name: '24x7 lab testing', url },
            ]),
          ],
        }}
      />

      <h1 className="text-3xl sm:text-4xl font-black text-[#0f2d5e]">
        24x7 lab testing in Bengaluru
      </h1>
      <p className="text-base leading-relaxed text-slate-700 bg-[#f8faff] border border-blue-100 rounded-2xl p-5">
        {ANSWER}
      </p>

      <section className="space-y-3">
        <h2 className="text-2xl font-extrabold text-[#0f2d5e]">Hours at a glance</h2>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th scope="col" className="px-4 py-3 font-bold text-[#0f2d5e]">Service</th>
                <th scope="col" className="px-4 py-3 font-bold text-[#0f2d5e]">Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {LABS.map((lab) => (
                <tr key={lab.id}>
                  <td className="px-4 py-3 font-medium">Walk-in, {lab.shortName}</td>
                  <td className="px-4 py-3">{formatHours(lab.walkInHours)}</td>
                </tr>
              ))}
              <tr>
                <td className="px-4 py-3 font-medium">Home sample collection</td>
                <td className="px-4 py-3">{formatHours(HOME_COLLECTION.hours)}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">Partner collection centres</td>
                <td className="px-4 py-3">{formatHours(PARTNER_CENTRE_HOURS)}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">Sample processing, Kengeri lab</td>
                <td className="px-4 py-3 font-semibold text-emerald-700">24x7</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium">Phone and WhatsApp support</td>
                <td className="px-4 py-3 font-semibold text-emerald-700">24x7</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-extrabold text-[#0f2d5e]">Need a test at night?</h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700">
          {NIGHT_STEPS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="text-sm font-bold pt-1">
          <a href={telHref(ORG.phoneE164)} className="text-[#1d4ed8] hover:underline">
            Call {ORG.phoneDisplay}
          </a>{' '}
          ·{' '}
          <a href={ORG.whatsappUrl} target="_blank" rel="noopener noreferrer" className="text-[#1d4ed8] hover:underline">
            WhatsApp
          </a>
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-extrabold text-[#0f2d5e]">Frequently asked questions</h2>
        {FAQS.map((f) => (
          <div key={f.q} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-1.5">
            <h3 className="font-bold text-[#0f2d5e]">{f.q}</h3>
            <p className="text-sm text-slate-700 leading-relaxed">{f.a}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

