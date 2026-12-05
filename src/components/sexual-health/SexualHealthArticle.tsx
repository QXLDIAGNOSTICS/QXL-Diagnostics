// Page template for the NEW sexual-health pages in this update.
// It renders inside the site's existing root layout (header, footer, floating WhatsApp button).
// If the site already has a shared template for /sexual-health/* pages, feed the same
// content objects into that template instead and keep <MedicalReviewBadge>, <ReviewedByCard>
// and <JsonLd> — the content, not this markup, is the deliverable.

import Link from "next/link";
import type { ArticleContent } from "@/content/sexual-health/types";
import { buildSexualHealthSchema } from "@/lib/seo/sexual-health-schema";
import MedicalReviewBadge from "./MedicalReviewBadge";
import ReviewedByCard from "./ReviewedByCard";
import JsonLd from "./JsonLd";

// Same neutral pre-filled text the live site already uses (no medical words in the chat preview).
const WHATSAPP_URL =
  "https://wa.me/919964639639?text=Hi%2C%20I%20want%20to%20book%20a%20test%20at%20QXL%20Diagnostics";

export default function SexualHealthArticle({ content }: { content: ArticleContent }) {
  const schema = buildSexualHealthSchema({
    path: content.path,
    title: content.h1,
    description: content.metaDescription,
    breadcrumb: content.breadcrumb,
    faqs: content.faqs,
    datePublished: content.datePublished,
  });

  return (
    <main id="main-content" className="mx-auto max-w-3xl px-4 py-8 text-slate-800">
      <JsonLd data={schema} />

      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <ol className="flex flex-wrap gap-1">
          <li>
            <Link href="/" className="hover:underline">Home</Link>
          </li>
          {content.breadcrumb.map((b, i) => (
            <li key={b.path} className="flex gap-1">
              <span aria-hidden="true">›</span>
              {i === content.breadcrumb.length - 1 ? (
                <span aria-current="page" className="text-slate-700">{b.name}</span>
              ) : (
                <Link href={b.path} className="hover:underline">{b.name}</Link>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">{content.eyebrow}</p>
      <h1 className="mt-1 text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">{content.h1}</h1>

      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-slate-100 px-3 py-1">NABL Accredited (NABLM1126KA10694)</span>
        <span className="rounded-full bg-slate-100 px-3 py-1">100% Confidential &amp; Barcoded</span>
      </div>
      <div className="mt-3">
        <MedicalReviewBadge path={content.path} />
      </div>

      {/* Answer block: the 40–70 word summary search engines and AI assistants quote */}
      <section aria-label="Quick answer" className="mt-6 rounded-2xl border-l-4 border-blue-600 bg-blue-50 p-5">
        <p className="text-base leading-relaxed text-slate-900">{content.answer}</p>
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/book" className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">
          Book a test
        </Link>
        <a href={WHATSAPP_URL} className="rounded-lg border border-emerald-600 px-5 py-3 font-semibold text-emerald-700 hover:bg-emerald-50">
          WhatsApp a doctor
        </a>
        <a href="tel:+919964639639" className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50">
          Call +91 9964 639 639
        </a>
      </div>

      {content.sections.map((s) => (
        <section key={s.id} id={s.id} className="mt-10 scroll-mt-24">
          <h2 className="text-2xl font-semibold text-slate-900">{s.heading}</h2>
          {s.paragraphs?.map((p, i) => (
            <p key={i} className="mt-3 leading-relaxed">{p}</p>
          ))}
          {s.bullets && (
            <ul className="mt-3 list-disc space-y-2 pl-6">
              {s.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          )}
          {s.table && (
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">{s.table.caption}</caption>
                <thead className="bg-slate-50">
                  <tr>
                    {s.table.head.map((h) => (
                      <th key={h} scope="col" className="border-b border-slate-200 px-3 py-2 font-semibold text-slate-900">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {s.table.rows.map((row, ri) => (
                    <tr key={ri} className="align-top odd:bg-white even:bg-slate-50/60">
                      {row.map((cell, ci) =>
                        ci === 0 ? (
                          <th key={ci} scope="row" className="border-b border-slate-100 px-3 py-2 font-medium text-slate-900">{cell}</th>
                        ) : (
                          <td key={ci} className="border-b border-slate-100 px-3 py-2">{cell}</td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {s.note && (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{s.note}</p>
          )}
        </section>
      ))}

      <section id="faq" className="mt-12">
        <h2 className="text-2xl font-semibold text-slate-900">Frequently asked questions</h2>
        <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200">
          {content.faqs.map((f) => (
            <details key={f.q} className="group p-4">
              <summary className="cursor-pointer list-none font-medium text-slate-900">
                <span className="mr-2 inline-block transition-transform group-open:rotate-90" aria-hidden="true">›</span>
                {f.q}
              </summary>
              <p className="mt-2 leading-relaxed text-slate-700">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <ReviewedByCard path={content.path} />

      <section aria-labelledby="related-heading" className="mt-8">
        <h2 id="related-heading" className="text-lg font-semibold text-slate-900">Related sexual-health guides</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {content.related.map((r) => (
            <li key={r.href}>
              <Link href={r.href} className="block rounded-lg border border-slate-200 px-4 py-3 text-blue-700 hover:bg-blue-50">
                {r.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
