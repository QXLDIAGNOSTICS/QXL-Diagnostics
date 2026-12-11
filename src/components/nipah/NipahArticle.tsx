import Link from "next/link";
import Image from "next/image";
import ReactMarkdown, { type Components } from "react-markdown";
import NipahAwarenessSlider from "./NipahAwarenessSlider";
import { AlertTriangle, ChevronRight, Languages, Phone, ShieldCheck } from "lucide-react";
import { SITE_URL } from "@/lib/businessInfo";
import {
  NIPAH_EN_PATH,
  NIPAH_EVIDENCE_CHECKED,
  NIPAH_IMAGE,
  NIPAH_PUBLISHED,
  NIPAH_REVIEWER,
  type NipahContent,
} from "@/content/nipah/types";

const md: Components = {
  p: ({ children }) => <p className="mt-4 leading-[1.85] text-slate-800">{children}</p>,
  strong: ({ children }) => <strong className="font-bold text-slate-900">{children}</strong>,
};

/**
 * One JSON-LD graph per language: WebPage (MedicalWebPage) + BlogPosting + BreadcrumbList + FAQPage.
 * The English page carries reviewedBy (the approval covers the English copy); the Kannada page
 * points back to it with isBasedOn and translationOfWork.
 */
function buildSchema(c: NipahContent) {
  const url = `${SITE_URL}${c.path}`;
  const enUrl = `${SITE_URL}${NIPAH_EN_PATH}`;
  const isEn = c.lang === "en-IN";
  const org = { "@id": `${SITE_URL}/#organization` };
  const reviewer = {
    "@type": "Person",
    "@id": `${SITE_URL}${NIPAH_REVIEWER.profilePath}#person`,
    name: NIPAH_REVIEWER.name,
    honorificSuffix: NIPAH_REVIEWER.qualification,
    jobTitle: NIPAH_REVIEWER.jobTitle,
    url: `${SITE_URL}${NIPAH_REVIEWER.profilePath}`,
    worksFor: org,
  };
  const dates = NIPAH_PUBLISHED ? { datePublished: NIPAH_PUBLISHED, dateModified: NIPAH_PUBLISHED } : {};
  const image = { "@type": "ImageObject", url: `${SITE_URL}${NIPAH_IMAGE}`, width: 1200, height: 630 };

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "MedicalOrganization",
        "@id": `${SITE_URL}/#organization`,
        name: "QXL Diagnostics",
        url: SITE_URL,
        telephone: "+919964639639",
        email: "info@qxldiagnostics.com",
      },
      {
        "@type": "MedicalWebPage",
        "@id": url,
        url,
        name: c.title,
        description: c.metaDescription,
        inLanguage: c.lang,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        primaryImageOfPage: image,
        about: { "@type": "MedicalCondition", name: "Nipah virus infection", alternateName: "Nipah virus disease" },
        audience: { "@type": "PeopleAudience", geographicArea: { "@type": "AdministrativeArea", name: "Karnataka, India" } },
        ...(isEn ? { reviewedBy: reviewer } : { isBasedOn: enUrl, translationOfWork: { "@id": `${enUrl}#article` } }),
      },
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        mainEntityOfPage: { "@id": url },
        headline: c.title,
        description: c.metaDescription,
        image,
        inLanguage: c.lang,
        author: org,
        publisher: org,
        articleSection: "Infectious Diseases",
        ...dates,
        citation: c.references.map((r) => r.url),
        ...(isEn ? {} : { translationOfWork: { "@id": `${enUrl}#article` } }),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: c.breadcrumb.home, item: `${SITE_URL}${c.breadcrumb.homeHref === "/" ? "/" : c.breadcrumb.homeHref}` },
          { "@type": "ListItem", position: 2, name: c.breadcrumb.blog, item: `${SITE_URL}${c.breadcrumb.blogHref}` },
          { "@type": "ListItem", position: 3, name: c.breadcrumb.current, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        inLanguage: c.lang,
        mainEntity: c.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

export default function NipahArticle({ content: c }: { content: NipahContent }) {
  const schema = buildSchema(c);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <article lang={c.lang} aria-labelledby="nipah-title" className="bg-white">
        <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
          <nav aria-label={c.lang === "kn-IN" ? "ಬ್ರೆಡ್‌ಕ್ರಂಬ್" : "Breadcrumb"} className="mb-6 text-sm text-slate-500">
            <ol className="flex flex-wrap items-center gap-1">
              <li>
                <Link href={c.breadcrumb.homeHref} className="hover:text-[#2563eb]">{c.breadcrumb.home}</Link>
              </li>
              <li className="flex items-center gap-1">
                <ChevronRight className="h-3 w-3" aria-hidden />
                <Link href={c.breadcrumb.blogHref} className="hover:text-[#2563eb]">{c.breadcrumb.blog}</Link>
              </li>
              <li className="flex items-center gap-1">
                <ChevronRight className="h-3 w-3" aria-hidden />
                <span aria-current="page" className="text-slate-700">{c.breadcrumb.current}</span>
              </li>
            </ol>
          </nav>

          <p className="text-xs font-bold uppercase tracking-wider text-[#075e91]">{c.kicker}</p>
          <h1 id="nipah-title" className="mt-2 text-3xl font-extrabold leading-snug text-slate-900 sm:text-4xl">
            {c.title}
          </h1>
          <p className="mt-3 text-sm text-slate-500">
            <time dateTime={NIPAH_EVIDENCE_CHECKED}>{c.evidenceLine}</time>
            {NIPAH_PUBLISHED && (
              <>
                {" · "}
                <time dateTime={NIPAH_PUBLISHED}>
                  {c.lang === "kn-IN" ? "ಪ್ರಕಟಣೆ: 11 ಡಿಸೆಂಬರ್ 2026" : "Published: 11 December 2026"}
                </time>
              </>
            )}
          </p>

          <Link
            href={c.altPath}
            hrefLang={c.lang === "en-IN" ? "kn-IN" : "en-IN"}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-sm font-semibold text-[#075e91] hover:bg-blue-100"
          >
            <Languages className="h-4 w-4" aria-hidden />
            <span lang={c.lang === "en-IN" ? "kn" : "en"}>{c.altLabel}</span>
          </Link>

          <section aria-label="Medical review and approval" className="mt-6 flex gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" aria-hidden />
            <div className="text-sm leading-relaxed text-slate-800">
              <p className="font-bold text-emerald-900">{c.review.heading}</p>
              <p className="mt-1">
                <Link href={NIPAH_REVIEWER.profilePath} className="font-bold text-slate-900 hover:underline">
                  {NIPAH_REVIEWER.name}, {NIPAH_REVIEWER.qualification}
                </Link>
                <br />
                {NIPAH_REVIEWER.jobTitle}
                <br />
                {NIPAH_REVIEWER.organization}
              </p>
              {c.review.note && <p className="mt-2 text-slate-600">{c.review.note}</p>}
            </div>
          </section>

          <p className="mt-6 text-lg leading-[1.8] text-slate-800">{c.intro}</p>

          <section aria-labelledby="nipah-emergency" className="mt-6 rounded-2xl border-2 border-red-300 bg-red-50 p-5">
            <h2 id="nipah-emergency" className="flex items-center gap-2 text-xl font-bold text-red-800">
              <AlertTriangle className="h-5 w-5" aria-hidden />
              {c.emergency.heading}
            </h2>
            <p className="mt-2 leading-[1.8] text-red-950">{c.emergency.text}</p>
            <a
              href="tel:112"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-700 px-5 py-2.5 font-bold text-white hover:bg-red-800"
            >
              <Phone className="h-4 w-4" aria-hidden />
              {c.emergency.button}
            </a>
          </section>

          <NipahAwarenessSlider variant="article" lang={c.lang} />

          {c.summaryBox && (
            <section className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5" lang={c.summaryBox.lang}>
              <h2 className="text-xl font-bold text-[#12365a]" style={{ fontFamily: "'Noto Sans Kannada', 'Noto Sans', sans-serif" }}>
                {c.summaryBox.heading}
              </h2>
              <p className="mt-2 leading-[1.9] text-slate-800" style={{ fontFamily: "'Noto Sans Kannada', 'Noto Sans', sans-serif" }}>
                {c.summaryBox.text}
              </p>
              <Link href={c.altPath} hrefLang="kn-IN" className="mt-3 inline-block font-semibold text-[#075e91] hover:underline">
                ಪೂರ್ಣ ಲೇಖನ ಕನ್ನಡದಲ್ಲಿ →
              </Link>
            </section>
          )}

          <nav aria-labelledby="nipah-toc" className="mt-8 rounded-2xl border border-slate-200 p-5">
            <h2 id="nipah-toc" className="text-base font-bold text-slate-900">{c.tocLabel}</h2>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">
              {c.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-[#075e91] hover:underline">{s.heading}</a>
                </li>
              ))}
              <li>
                <a href="#faq" className="text-[#075e91] hover:underline">{c.faqHeading}</a>
              </li>
              <li>
                <a href="#references" className="text-[#075e91] hover:underline">{c.referencesHeading}</a>
              </li>
            </ol>
          </nav>

          {c.sections.map((s) => (
            <section key={s.id} aria-labelledby={s.id} className="scroll-mt-24">
              <h2 id={s.id} className="mt-10 text-2xl font-bold leading-snug text-[#12365a]">{s.heading}</h2>
              <ReactMarkdown components={md}>{s.body}</ReactMarkdown>
            </section>
          ))}

          <section aria-label={c.lang === "kn-IN" ? "ನಿಫಾ ಜಾಗೃತಿ ಪೋಸ್ಟರ್‌ಗಳು" : "Nipah Public Health Posters"} className="mt-10">
            <h2 className="text-xl font-bold text-[#12365a]">
              {c.lang === "kn-IN" ? "ನಿಫಾ ವೈರಸ್ ಜಾಗೃತಿ ಪೋಸ್ಟರ್‌ಗಳು" : "Nipah Virus Quick-Reference Posters"}
            </h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  src: "/images/nipah/nipah-portrait-1.webp",
                  alt: "Nipah Virus Awareness poster: what is Nipah, spread, early symptoms, and precautions.",
                },
                {
                  src: "/images/nipah/nipah-portrait-3.webp",
                  alt: "Nipah Virus (NiV) family public health advisory poster.",
                },
                {
                  src: "/images/nipah/nipah-portrait-4.webp",
                  alt: "QXL Diagnostics Nipah Virus public health awareness poster.",
                },
              ].map((poster) => (
                <div key={poster.src} className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <Image
                    src={poster.src}
                    alt={poster.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, 240px"
                    className="object-contain"
                  />
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="faq" className="scroll-mt-24">
            <h2 id="faq" className="mt-12 text-2xl font-bold leading-snug text-[#12365a]">{c.faqHeading}</h2>
            <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200">
              {c.faqs.map((f, i) => (
                <div key={i} className="p-5">
                  <h3 className="font-bold leading-snug text-slate-900">
                    {i + 1}. {f.q}
                  </h3>
                  <p className="mt-2 leading-[1.8] text-slate-700">{f.a}</p>
                </div>
              ))}
            </div>
          </section>

          <p className="mt-10 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-600">{c.disclaimer}</p>

          <section aria-labelledby="references" className="scroll-mt-24">
            <h2 id="references" className="mt-10 text-xl font-bold text-[#12365a]">{c.referencesHeading}</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-6 text-sm" lang="en">
              {c.references.map((r) => (
                <li key={r.url}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-[#075e91] hover:underline [overflow-wrap:anywhere]">
                    {r.label}
                  </a>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-xs text-slate-500">{c.backgroundNote}</p>
          </section>
        </div>
      </article>
    </>
  );
}
