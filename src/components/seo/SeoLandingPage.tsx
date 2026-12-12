"use client";
import React, { useEffect } from "react";
import Link from "next/link";
import { trackChatGPTTestView } from "@/lib/chatgptAnalytics";
import {
  Award,
  ShieldCheck,
  CheckCircle2,
  MapPin,
  Phone,
  MessageCircle,
  FileText,
  Microscope,
  Dna,
  Activity,
  Building2,
  UserCheck,
  Home,
  Clock,
  HeartPulse,
  Droplets,
  FlaskConical,
  Stethoscope,
  CalendarCheck,
  Truck,
  Brain,
  Baby,
  Apple,
  Sun,
  Thermometer,
  TestTube2,
  Syringe,
  ChevronRight,
} from "lucide-react";
import type { IconName, SeoLandingData } from "@/lib/seoPages/types";
import { SITE_URL, WHATSAPP_LINK } from "@/lib/businessInfo";
import { getMedicalReview, formatReviewDate } from "@/lib/medicalReviews";
import { clinicalLead } from "@/lib/qxl/review";

const ICONS: Record<IconName, React.ComponentType<{ className?: string }>> = {
  award: Award,
  shield: ShieldCheck,
  check: CheckCircle2,
  mapPin: MapPin,
  phone: Phone,
  whatsapp: MessageCircle,
  fileText: FileText,
  microscope: Microscope,
  dna: Dna,
  activity: Activity,
  building: Building2,
  userCheck: UserCheck,
  home: Home,
  clock: Clock,
  heart: HeartPulse,
  droplet: Droplets,
  flaskConical: FlaskConical,
  stethoscope: Stethoscope,
  calendarCheck: CalendarCheck,
  truck: Truck,
  vial: TestTube2,
  brain: Brain,
  baby: Baby,
  apple: Apple,
  sun: Sun,
  thermometer: Thermometer,
  testTube: TestTube2,
  syringe: Syringe,
};

function buildJsonLd(data: SeoLandingData) {
  const url = `${SITE_URL}${data.slug}`;
  const review = getMedicalReview(data.slug);
  const description =
    data.aiOverview.length > 300 ? `${data.aiOverview.slice(0, 297)}...` : data.aiOverview;

  const reviewerNode = data.reviewerName
    ? {
        "@type": "Physician",
        "@id": `${SITE_URL}/${data.reviewerSlug || "dr-shantakumar-muruda"}#person`,
        name: data.reviewerName,
        url: `${SITE_URL}/${data.reviewerSlug || "dr-shantakumar-muruda"}`,
        medicalSpecialty: data.reviewerQuals || "Pathology & Clinical Biochemistry",
        worksFor: { "@id": `${SITE_URL}/#organization` },
      }
    : undefined;

  const graph: Record<string, unknown>[] = [
    {
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: data.breadcrumbLabel, item: url },
      ],
    },
    {
      "@type": ["WebPage", "MedicalWebPage"],
      "@id": `${url}#webpage`,
      url,
      name: `${data.h1Lead} ${data.h1Highlight}`.trim(),
      description,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity:
        data.pageType === "test" && data.medicalTestName
          ? { "@id": `${url}#medicaltest` }
          : undefined,
      breadcrumb: { "@id": `${url}#breadcrumb` },
      provider: { "@id": `${SITE_URL}/#organization` },
      // Only a recorded clinician sign-off produces reviewedBy / lastReviewed.
      ...(review ? { reviewedBy: reviewerNode, lastReviewed: review.reviewedOn } : {}),
      areaServed: { "@type": "City", name: "Bengaluru" },
      inLanguage: "en-IN",
    },
    {
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: data.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];

  if (data.pageType === "test" && data.medicalTestName) {
    graph.push(
      {
        "@type": data.medicalTestName.toLowerCase().includes("blood") || data.slug.includes("blood") ? "BloodTest" : "MedicalTest",
        "@id": `${url}#medicaltest`,
        name: data.medicalTestName,
        alternateName: data.synonyms && data.synonyms.length > 0 ? data.synonyms[0] : data.medicalTestName,
        url,
        description,
        howPerformed: "A small sample is collected by a trained phlebotomy specialist at home or at a QXL centre and analysed at our NABL Accredited laboratory.",
        normalRange: "Reference ranges are printed on every report and interpreted against your age and sex. Please consult your doctor for clinical interpretation.",
        owner: {
          "@type": "MedicalBusiness",
          "@id": `${SITE_URL}/#organization`,
          name: "QXL Diagnostics",
        },
        // reviewedBy only with a genuine sign-off record (QXL-031 / QXL-034).
        ...(review ? { reviewedBy: reviewerNode } : {}),
      },
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: `${data.medicalTestName} Testing Service`,
        serviceType: "Diagnostic laboratory blood test",
        provider: {
          "@type": "MedicalBusiness",
          "@id": `${SITE_URL}/#organization`,
          name: "QXL Diagnostics",
        },
        areaServed: {
          "@type": "City",
          name: "Bengaluru",
        },
        offers: {
          "@type": "Offer",
          url,
          priceCurrency: "INR",
          price: data.price ? String(data.price) : undefined,
          availability: "https://schema.org/InStock",
        },
      }
    );
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

export default function SeoLandingPage({ data }: { data: SeoLandingData }) {
  const jsonLd = buildJsonLd(data);
  const review = getMedicalReview(data.slug);

  useEffect(() => {
    trackChatGPTTestView(data.medicalTestName || data.h1Lead, data.slug, data.price);
  }, [data]);

  return (
    <div className="bg-white text-slate-800">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="bg-gradient-to-b from-[#eaf3fe] via-[#f0f7ff] to-white text-[#0B2545] py-14 lg:py-20 relative overflow-hidden border-b border-blue-100">
        <div className="max-w-[1260px] mx-auto px-4 w-full relative z-10">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-12">
            <div className="flex-1 space-y-5 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-[#EFF6FF] border border-[#BFDBFE] px-4 py-1.5 rounded-full text-[#0284c7] text-xs font-black uppercase tracking-wider shadow-2xs">
                <Award className="w-4 h-4 text-[#0284c7]" />
                <span>{data.heroBadge}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-tight tracking-tight text-[#0B2545]">
                {data.h1Lead} <span className="text-[#0284c7]">{data.h1Highlight}</span>
              </h1>

              <p className="text-slate-600 text-base sm:text-lg font-medium max-w-2xl leading-relaxed">
                {data.heroIntro}
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
                <Link
                  href="/book"
                  className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-extrabold px-8 py-3.5 rounded-2xl shadow-md transition-all text-xs uppercase tracking-wider"
                >
                  Book a Test Online
                </Link>
                <a
                  href={WHATSAPP_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-6 py-3.5 rounded-2xl shadow-md transition-all text-xs uppercase tracking-wider flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Booking</span>
                </a>
                <a
                  href="tel:+919964639639"
                  className="text-[#0284c7] hover:text-[#0369a1] font-bold text-sm flex items-center gap-2 underline underline-offset-4 decoration-sky-300"
                >
                  <Phone className="w-4 h-4" />
                  +91 9964 639 639
                </a>
              </div>

              {/* Above-The-Fold Structured Test Card */}
              {data.pageType === "test" && (data.price || data.reportTat || data.sampleType) && (
                <div className="mt-6 p-4 rounded-2xl bg-white border border-blue-200/80 shadow-xs grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
                  {data.price && (
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Test Price</span>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xl font-black text-[#0B2545]">₹{data.price}</span>
                        {data.originalPrice && (
                          <span className="text-xs text-slate-400 line-through font-medium">₹{data.originalPrice}</span>
                        )}
                      </div>
                    </div>
                  )}
                  {data.reportTat && (
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Report TAT</span>
                      <span className="text-sm font-extrabold text-[#0B2545]">{data.reportTat}</span>
                    </div>
                  )}
                  {data.fastingRequired !== undefined && (
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Fasting Rule</span>
                      <span className="text-sm font-extrabold text-[#0B2545]">{data.fastingRequired ? (data.fastingDuration || "Required") : "No Fasting Required"}</span>
                    </div>
                  )}
                  {data.sampleType && (
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Sample Type</span>
                      <span className="text-sm font-extrabold text-[#0B2545]">{data.sampleType}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Medical Reviewer Attribution: a doctor is named only after a recorded sign-off (QXL-031). */}
              <div className="pt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
                <UserCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                {review ? (
                  <>
                    <span>Medically reviewed by</span>
                    <Link href={`/${review.reviewerSlug}`} className="font-extrabold text-[#0B2545] hover:underline">
                      {review.reviewerName}
                    </Link>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-500">Last reviewed: {formatReviewDate(review.reviewedOn)}</span>
                  </>
                ) : (
                  (() => {
                    const lead = clinicalLead(data.slug);
                    return (
                      <>
                        <span>Clinical lead:</span>
                        <Link href={lead.path} className="font-extrabold text-[#0B2545] hover:underline">
                          {lead.name}
                        </Link>
                        <span className="text-slate-300">•</span>
                        <span className="text-slate-500">{lead.credentials}</span>
                      </>
                    );
                  })()
                )}
              </div>
            </div>

            {/* AI / Search answer box */}
            <div className="w-full lg:w-[420px] bg-white border border-blue-200/80 rounded-3xl p-6 sm:p-8 shadow-md text-left">
              <span className="bg-[#EFF6FF] text-[#0284c7] border border-[#BFDBFE] text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full inline-block mb-4 shadow-2xs">
                AI &amp; Search Overview
              </span>
              <h2 className="text-lg font-black text-[#0B2545] mb-3 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#0284c7]" />
                {data.aiOverviewTitle}
              </h2>
              <p className="text-slate-600 text-xs sm:text-sm font-medium leading-relaxed mb-6">
                {data.aiOverview}
              </p>
              <div className="space-y-2 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-700">
                {data.aiOverviewPoints.map((point, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>

              {/* Test Aliases / Synonyms */}
              {data.synonyms && data.synonyms.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider block mb-1.5">Also Known As (Aliases):</span>
                  <div className="flex flex-wrap gap-1">
                    {data.synonyms.map((syn, sIdx) => (
                      <span key={sIdx} className="bg-blue-50 text-[#0284c7] border border-blue-200 text-[10px] font-bold px-2 py-0.5 rounded-md">
                        {syn}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="bg-[#f8faff] border-b border-slate-100 py-3">
        <div className="max-w-[1260px] mx-auto px-4 w-full flex items-center gap-1 text-xs font-semibold text-slate-500">
          <Link href="/" className="hover:text-[#2563eb]">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-[#2563eb]">{data.breadcrumbLabel}</span>
        </div>
      </nav>

      {/* ── Highlights ───────────────────────────────────────── */}
      <section className="py-14 max-w-[1260px] mx-auto px-4 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {data.highlights.map((h, i) => {
            const Icon = ICONS[h.icon];
            return (
              <div
                key={i}
                className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all"
              >
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2563eb] flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h2 className="font-extrabold text-[#0f2d5e] text-base mb-2">{h.title}</h2>
                <p className="text-slate-600 text-xs font-medium leading-relaxed">{h.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Long-form content sections ──────────────────────── */}
      <section className="py-6 pb-14 max-w-[900px] mx-auto px-4 w-full">
        {data.sections.map((s, i) => (
          <article key={i} className="mb-10 last:mb-0">
            <h2 className="text-2xl sm:text-3xl font-black text-[#0f2d5e] mb-4">{s.heading}</h2>
            {s.paragraphs.map((p, j) => (
              <p key={j} className="text-slate-600 text-sm sm:text-base font-medium leading-relaxed mb-4">
                {p}
              </p>
            ))}
            {s.bullets && (
              <ul className="mt-4 space-y-2">
                {s.bullets.map((b, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm font-semibold text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}

        {/* E-E-A-T Medical Governance & References Block */}
        {data.references && data.references.length > 0 && (
          <div className="mt-12 p-6 rounded-2xl bg-slate-50 border border-slate-200">
            <h3 className="text-sm font-black text-[#0f2d5e] uppercase tracking-wider mb-2">
              Medical Editorial Governance &amp; Authoritative References
            </h3>
            <p className="text-xs text-slate-500 mb-3 font-medium">
              Medical content on QXL Diagnostics is authored, verified, and reviewed against international pathology standards and published guidelines:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 font-semibold">
              {data.references.map((ref, idx) => (
                <li key={idx}>{ref}</li>
              ))}
            </ul>
          </div>
        )}
      </section>


      {/* ── Feature group (what's included etc.) ────────────── */}
      {data.featureGroup && (
        <section className="py-14 bg-[#f8faff] border-y border-slate-100">
          <div className="max-w-[1260px] mx-auto px-4 w-full">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <span className="bg-sky-100 text-[#0284c7] font-extrabold text-[10px] px-3 py-1 rounded-full uppercase tracking-widest border border-sky-200">
                Details
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-[#0f2d5e] mt-2">
                {data.featureGroup.title}
              </h2>
              {data.featureGroup.subtitle && (
                <p className="text-slate-600 text-sm font-medium mt-2">{data.featureGroup.subtitle}</p>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.featureGroup.items.map((item, i) => (
                <div
                  key={i}
                  className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    <h3 className="font-extrabold text-[#0f2d5e] text-sm">{item.title}</h3>
                  </div>
                  <p className="text-slate-600 text-xs font-medium leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Steps ────────────────────────────────────────────── */}
      {data.steps && (
        <section className="py-14 max-w-[1260px] mx-auto px-4 w-full">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-4xl font-black text-[#0f2d5e]">How It Works</h2>
            <p className="text-slate-600 text-sm font-medium mt-2">
              From booking to report — a simple, transparent process.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.steps.map((step, i) => (
              <div key={i} className="relative bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                <span className="absolute -top-4 left-6 w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white font-black flex items-center justify-center text-sm shadow-md">
                  {i + 1}
                </span>
                <h3 className="font-extrabold text-[#0f2d5e] text-sm mt-4 mb-2">{step.title}</h3>
                <p className="text-slate-600 text-xs font-medium leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section className="py-14 bg-[#f8faff] border-t border-slate-100">
        <div className="max-w-[800px] mx-auto px-4 w-full">
          <div className="text-center mb-10">
            <span className="inline-block bg-blue-50 text-[#2563eb] text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-widest mb-2">
              Help Center
            </span>
            <h2 className="text-[#0f2d5e] text-3xl font-extrabold mb-3">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-3">
            {data.faqs.map((faq, idx) => (
              <details
                key={idx}
                open={idx === 0}
                className="group bg-white rounded-2xl border border-gray-100 hover:border-blue-200 open:border-[#2563eb] open:shadow-md transition-all"
              >
                <summary className="flex items-center justify-between p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <h3 className="font-bold text-[14px] pr-4 text-[#0f2d5e] group-open:text-[#2563eb]">
                    {faq.q}
                  </h3>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-open:rotate-90 group-open:text-[#2563eb] transition-transform shrink-0" />
                </summary>
                <p className="px-5 pb-5 text-[13px] text-slate-600 font-medium leading-relaxed">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Related links ────────────────────────────────────── */}
      <section className="py-14 max-w-[1260px] mx-auto px-4 w-full">
        <h2 className="text-2xl sm:text-3xl font-black text-[#0f2d5e] text-center mb-10">
          Explore More at QXL Diagnostics
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.relatedLinks.map((link, i) => (
            <Link
              key={i}
              href={link.href}
              className="group bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#0f2d5e] text-sm">{link.label}</span>
                <ChevronRight className="w-4 h-4 text-[#2563eb] group-hover:translate-x-1 transition-transform" />
              </div>
              {link.desc && (
                <p className="text-slate-500 text-xs font-medium mt-1.5 leading-relaxed">{link.desc}</p>
              )}
            </Link>
          ))}
        </div>
      </section>

      {/* ── Final CTA band ───────────────────────────────────── */}
      <section className="py-14 bg-gradient-to-r from-[#0b132b] via-[#0f2d5e] to-[#1c3a6e] text-white">
        <div className="max-w-[1260px] mx-auto px-4 w-full text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-black">
            Ready to Book? Get Tested with QXL Diagnostics Today
          </h2>
          <p className="text-slate-300 text-sm font-medium max-w-2xl mx-auto">
            Home sample collection (free above ₹1,000) across Bengaluru • NABL Accredited laboratory (NABLM1126KA10694) •
            Same-day digital reports for most routine tests.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/book"
              className="bg-gradient-to-r from-sky-400 via-sky-500 to-sky-600 text-white font-extrabold px-8 py-3.5 rounded-2xl shadow-lg hover:shadow-sky-500/50 transition-all text-xs uppercase tracking-wider"
            >
              Book a Test Online
            </Link>
            <a
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-6 py-3.5 rounded-2xl shadow-md transition-all text-xs uppercase tracking-wider flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Us</span>
            </a>
            <a
              href="tel:+919964639639"
              className="border border-white/30 hover:bg-white/10 text-white font-extrabold px-6 py-3.5 rounded-2xl transition-all text-xs uppercase tracking-wider flex items-center gap-2"
            >
              <Phone className="w-4 h-4" />
              <span>Call +91 9964 639 639</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
