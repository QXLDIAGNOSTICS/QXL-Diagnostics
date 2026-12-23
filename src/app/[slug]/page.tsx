import { fitTitle } from "@/lib/seo/title";
import { FreeCollectionProgress } from "@/components/qxl/FreeCollectionProgress";
import { TestGuideInsert } from "@/components/test-guides/TestGuideInsert";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Phone, CheckCircle2, ShieldCheck, Activity, Clock, ArrowRight, Beaker, Calendar, AlertCircle } from "lucide-react";
import { getDynamicPageData } from "@/lib/seoPages/dynamicPageResolver";
import { PHONE_DISPLAY, NABL_CERTIFICATE, ISO_STANDARD, SITE_URL } from "@/lib/businessInfo";
import { getTestInternalLinks } from "@/lib/seo/internalLinks";
import { alternatesFor } from "@/lib/qxl/alternates";
import { testForPath } from "@/lib/qxl/canonical";
import { pageMeta } from "@/lib/qxl/meta";
import { testPageGraph } from "@/lib/qxl/schema";
import { includesHivTest, isSensitivePath } from "@/lib/qxl/sensitive";
import { whatsappUrl } from "@/lib/qxl/facts";
import { homeCollectionAreas } from "@/lib/locationsData";
import { JsonLd } from "@/components/qxl/JsonLd";
import { HomeCollectionFee } from "@/components/qxl/HomeCollectionFee";
import { HivTestingSafeguards } from "@/components/qxl/HivTestingSafeguards";

import MedicalReviewerBadge from "@/components/MedicalReviewerBadge";
import ReferenceRangesTable from "@/components/ReferenceRangesTable";
import RelatedTestsGrid from "@/components/RelatedTestsGrid";
import RelatedHealthTools from "@/components/RelatedHealthTools";
import RelatedTestGuide from "@/components/qxl-health/RelatedTestGuide";
import DoctorInterpretationNote from "@/components/DoctorInterpretationNote";
import { fitDescription } from "@/lib/seo/description";

type Props = { params: Promise<{ slug: string }> };

const INVALID_SLUGS = new Set(["home", "urology-3", "test", "demo", "sample", "admin", "login", "index"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  
  if (slug.includes('.') || slug.startsWith('_') || INVALID_SLUGS.has(slug.toLowerCase())) {
    return { title: "Page Not Found | QXL Diagnostics" };
  }

  const pageData = getDynamicPageData(slug);
  if (!pageData) {
    return { title: "Page Not Found | QXL Diagnostics" };
  }

  const alternates = alternatesFor(`/${slug}`);
  const override = pageMeta(`/${slug}`);
  const title = fitTitle(override?.title ?? pageData.title);
  const description = override?.description ?? fitDescription(pageData.metaDescription);

  return {
    title,
    description,
    alternates,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    other: {
      "geo.region": "IN-KA",
      "geo.placename": "Bengaluru",
      "medical-specialty": pageData.category,
      "nabl-accreditation": NABL_CERTIFICATE,
      "lab-iso-standard": ISO_STANDARD,
    },
    openGraph: {
      title,
      description,
      url: alternates.canonical,
      siteName: "QXL Diagnostics",
      locale: "en_IN",
      type: "website",
      images: [
        {
          url: "https://res.cloudinary.com/btjglif5/image/upload/c_fill,w_1200,h_630,f_auto,q_auto/v1784150719/Assets-QXL/legacy-assets/images/banners/qxl_hero_1_1781507207090.jpg",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [
        "https://res.cloudinary.com/btjglif5/image/upload/c_fill,w_1200,h_630,f_auto,q_auto/v1784150719/Assets-QXL/legacy-assets/images/banners/qxl_hero_1_1781507207090.jpg",
      ],
    },
    keywords: [
      pageData.h1Title,
      `${pageData.category} Bangalore`,
      "NABL Accredited lab Bangalore",
      "home blood collection Bangalore",
      "QXL Diagnostics",
      "blood test Bengaluru",
    ],
  };
}

/** Test-page sidebar: labs plus areas with their own page. Every slug is checked against the area list at build time. */
const SIDEBAR_AREAS: [string, string][] = (
  [
    ["Kengeri", "kengeri-main-lab"],
    ["Yelahanka", "yelahanka-north-hub"],
    ["Jayanagar", "jayanagar"],
    ["RR Nagar", "rajarajeshwari-nagar"],
    ["Nagarabhavi", "nagarabhavi"],
    ["Vijayanagar", "vijayanagar"],
    ["Rajajinagar", "rajajinagar"],
    ["JP Nagar", "jp-nagar"],
  ] as [string, string][]
).filter(([, slug]) => slug.endsWith("-lab") || slug.endsWith("-hub") || homeCollectionAreas.some((a) => a.slug === slug));
const AREA_PAGE_COUNT = homeCollectionAreas.filter((a) => a.slug !== "bengaluru").length;

export default async function DynamicSlugTestPage({ params }: Props) {
  const { slug } = await params;

  if (slug.includes('.') || slug.startsWith('_') || INVALID_SLUGS.has(slug.toLowerCase())) {
    notFound();
  }

  const data = getDynamicPageData(slug);
  if (!data) {
    notFound();
  }

  const links = getTestInternalLinks(slug);
  const relatedTests = data.relatedTests ?? links?.relatedTests ?? [];
  const doctorSlug = data.doctorSlug ?? links?.doctorSlug ?? "dr-shantakumar-muruda";
  const doctorName = data.doctorName ?? links?.doctorName ?? "Dr. Shantakumar Muruda";
  const doctorQuals = data.doctorQuals ?? links?.doctorQuals ?? "MD Biochemistry, NABL Lead Assessor";

  const sampleLower = (data.sampleType || "").toLowerCase();
  const slugLower = slug.toLowerCase();
  const tatLower = (data.turnaroundTime || "").toLowerCase();

  const isSpecialistProcedure =
    sampleLower.includes("bone marrow") ||
    sampleLower.includes("biopsy") ||
    sampleLower.includes("fnac") ||
    (sampleLower.includes("csf") && !sampleLower.includes("serum")) ||
    sampleLower.includes("csf & serum paired") ||
    sampleLower.includes("paired csf") ||
    slugLower.includes("autoimmune-encephalitis") ||
    slugLower.includes("oligoclonal-bands") ||
    slugLower.includes("flow-cytometry");

  const isSpecimenVarying =
    !isSpecialistProcedure &&
    (sampleLower.includes("serum / csf") ||
     sampleLower.includes("serum or csf") ||
     sampleLower.includes("csf / serum") ||
     sampleLower.includes("csf or serum") ||
     slugLower.includes("aquaporin") ||
     slugLower.includes("aqp4") ||
     slugLower.includes("nmda") ||
     slugLower.includes("paraneoplastic"));

  const isSameDayTat =
    tatLower.includes("same day") ||
    tatLower.includes("4 hour") ||
    tatLower.includes("6 hour") ||
    tatLower.includes("8 hour") ||
    tatLower.includes("10 hour") ||
    tatLower.includes("12 hour");

  const path = `/${slug}`;
  const meta = pageMeta(path);
  const heading = meta?.h1 ?? data.h1Title;
  const testName = testForPath(path)?.name ?? data.h1Title;
  const priceInr = Number(String(data.price).replace(/[^\d.]/g, "")) || undefined;
  const mrpInr = Number(String(data.oldPrice).replace(/[^\d.]/g, "")) || undefined;
  // Strike through the MRP only when it is genuinely higher than the price charged.
  const hasDiscount = !!(priceInr && mrpInr && mrpInr > priceInr);
  // Prefilled so the booking desk sees which test and page the patient came from. Sexual-health
  // pages stay discreet: the message names no test or page, because it sits in the patient's chat history.
  const whatsappHref = isSensitivePath(path)
    ? whatsappUrl("Hello QXL, I would like to book a test. (src: web)")
    : whatsappUrl(`Hello QXL, I would like to book ${testName}${priceInr ? ` (₹${priceInr.toLocaleString("en-IN")})` : ""}. (src: web/${slug})`);
  const bookHref = `/book?test=${encodeURIComponent(slug)}`;
  const hasHiv = includesHivTest(path);

  const pageGraph = testPageGraph(
    {
      path,
      title: meta?.title ?? data.title,
      description: meta?.description ?? data.metaDescription,
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: "Tests", path: "/home-test-price" },
        { name: heading, path },
      ],
    },
    {
      path,
      name: testName,
      description: data.metaDescription,
      priceInr,
      mrpInr,
      turnaround: data.turnaroundTime,
      sampleType: data.sampleType,
      fasting: data.fastingRequired,
    },
    data.faqs.map(({ question, answer }) => ({ question, answer })),
  );

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-24">
      <JsonLd data={pageGraph} />

      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="bg-white border-b border-slate-100 px-4 py-2.5">
        <div className="max-w-[1260px] mx-auto">
          <ol className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium flex-wrap">
            <li><Link href="/" className="hover:text-[#2563eb] transition-colors">Home</Link></li>
            <li className="text-slate-300">/</li>
            <li><Link href="/home-test-price" className="hover:text-[#2563eb] transition-colors">Tests</Link></li>
            <li className="text-slate-300">/</li>
            <li className="text-slate-700 font-semibold truncate max-w-[240px]">{data.h1Title}</li>
          </ol>
        </div>
      </nav>

      {/* Hero Header */}
      <section className="bg-gradient-to-br from-[#0d2e42] via-[#164263] to-[#0f2d5e] text-white py-10 lg:py-14 border-b border-sky-900">
        <div className="max-w-[1260px] mx-auto px-4 w-full">
          <div className="max-w-3xl">
            <span className="inline-block bg-[#FF9933] text-white text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-widest mb-4 shadow-sm">
              {data.badge}
            </span>

            <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold mb-4 leading-tight !text-white drop-shadow-sm" style={{ color: '#ffffff' }}>
              {heading}
            </h1>

            <p className="text-blue-100 text-sm md:text-base max-w-3xl leading-relaxed mb-4">
              {data.subtitle}
            </p>

            {/* Key Specifications */}
            <div className="flex flex-wrap gap-3 mb-5 text-xs font-bold">
              <span className="flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-full px-3 py-1.5 text-white/90">
                <Beaker className="w-3.5 h-3.5 text-sky-300" />
                {data.parametersCount}
              </span>
              <span className="flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-full px-3 py-1.5 text-white/90">
                <Clock className="w-3.5 h-3.5 text-sky-300" />
                {data.turnaroundTime}
              </span>
              <span className="flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-full px-3 py-1.5 text-white/90">
                <Activity className="w-3.5 h-3.5 text-sky-300" />
                {data.sampleType}
              </span>
            </div>

            {/* Pathologist Review Badge */}
            <div className="pt-1 mb-5">
              <MedicalReviewerBadge
                doctorName={doctorName}
                qualifications={doctorQuals}
                path={`/${slug}`}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href={bookHref}
                className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-extrabold px-8 py-3.5 rounded-full transition-all shadow-lg text-sm uppercase tracking-wide flex items-center gap-2"
              >
                {slug === "typhoid-fever-diagnostic-testing" ? `Book typhoid serology — ₹${data.price}` : `Book Test @ ₹${data.price}`} <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-7 py-3.5 rounded-full transition-all shadow-md text-sm flex items-center gap-2"
              >
                <Phone className="w-4 h-4" /> WhatsApp Booking
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Quality Trust Bar */}
      <div className="bg-white border-b border-slate-100 py-3">
        <div className="max-w-[1260px] mx-auto px-4 flex flex-wrap items-center gap-4 justify-center sm:justify-start">
          <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5" /> NABL Accredited ({NABL_CERTIFICATE})
          </span>
          {isSpecialistProcedure ? (
            <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-rose-700 bg-rose-50 px-3 py-1.5 rounded-full border border-rose-200">
              <AlertCircle className="w-3.5 h-3.5" /> Specialist Procedure Required
            </span>
          ) : isSpecimenVarying ? (
            <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200">
              <Activity className="w-3.5 h-3.5" /> Collection Varies by Specimen
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-sky-700 bg-sky-50 px-3 py-1.5 rounded-full border border-sky-200">
              <Activity className="w-3.5 h-3.5" /> Home Sample Collection (free above ₹1,000)
            </span>
          )}
          <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-purple-700 bg-purple-50 px-3 py-1.5 rounded-full border border-purple-200">
            <Clock className="w-3.5 h-3.5" /> {isSameDayTat ? "Same-Day Reports on WhatsApp" : `Report Delivery: ${data.turnaroundTime}`}
          </span>
          <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Authorized Specialist Sign-Off
          </span>
        </div>
      </div>

      {hasHiv && (
        <div className="max-w-[1260px] mx-auto px-4 pt-8">
          <HivTestingSafeguards variant="hiv" />
        </div>
      )}

      {/* Main Content Layout */}
      <section className="py-10">
        <div className="max-w-[1260px] mx-auto px-4 w-full flex flex-col lg:flex-row gap-8">
          
          {/* Main Body */}
          <div className="flex-1 space-y-6">
            
            {/* Quick Test Summary Box */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-5 mb-5">
                <div>
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Department</span>
                  <p className="text-lg font-black text-[#0f2d5e]">{data.category}</p>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-emerald-600">₹{data.price}</span>
                  {hasDiscount && <span className="text-sm text-slate-400 line-through">₹{data.oldPrice}</span>}
                  {hasDiscount && <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-2.5 py-1 rounded-full">{data.discountPercent}</span>}
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 mb-6">
                <div className="bg-sky-50/70 p-4 rounded-2xl border border-sky-100">
                  <span className="text-[10px] font-extrabold text-[#2563eb] uppercase tracking-wider block mb-1">Parameters Covered</span>
                  <p className="font-bold text-slate-800 text-sm">{data.parametersCount}</p>
                </div>
                <div className="bg-sky-50/70 p-4 rounded-2xl border border-sky-100">
                  <span className="text-[10px] font-extrabold text-[#2563eb] uppercase tracking-wider block mb-1">Sample Specimen</span>
                  <p className="font-bold text-slate-800 text-sm">{data.sampleType} ({data.sampleVolume || '2 mL'})</p>
                </div>
                <div className="bg-sky-50/70 p-4 rounded-2xl border border-sky-100">
                  <span className="text-[10px] font-extrabold text-[#2563eb] uppercase tracking-wider block mb-1">Report Delivery SLA</span>
                  <p className="font-bold text-slate-800 text-sm">{data.turnaroundTime}</p>
                </div>
              </div>

              {/* Fasting & Preparation */}
              <h2 className="text-xl font-extrabold text-[#0f2d5e] mb-3">Preparation &amp; Fasting Guidelines</h2>
              <div className="bg-sky-50 border border-sky-200 p-4 rounded-2xl text-slate-800 text-sm font-semibold leading-relaxed mb-6">
                💡 <strong>Instructions:</strong> {data.fastingRequired}
              </div>

              {/* Specimen-Specific Clinical Notice */}
              {isSpecialistProcedure && (
                <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl text-rose-900 text-sm font-semibold leading-relaxed mb-6">
                  ⚠️ <strong>Specialist Procedural Specimen:</strong> This investigation requires procedural collection (e.g., Lumbar Puncture for CSF, Bone Marrow Aspiration, or surgical biopsy) performed under clinical supervision by qualified medical personnel. Routine doorstep collection is not applicable. Please contact QXL to coordinate specimen handover or centre processing.
                </div>
              )}
              {isSpecimenVarying && (
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl text-amber-900 text-sm font-semibold leading-relaxed mb-6">
                  ℹ️ <strong>Collection Requirements Vary by Specimen:</strong> If ordered as a Serum investigation, doorstep phlebotomy collection is available across Bengaluru. If your treating specialist requested CSF analysis, procedural collection in a clinical setting is required.
                </div>
              )}

              {/* When to Get Tested */}
              {data.whenToTest && data.whenToTest.length > 0 && (
                <>
                  <h2 className="text-xl font-extrabold text-[#0f2d5e] mb-3">When Should You Get Tested?</h2>
                  <div className="flex flex-wrap gap-2 mb-6">
                    {data.whenToTest.map(indication => (
                      <span key={indication} className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-full">
                        <Calendar className="w-3 h-3 text-[#2563eb]" />
                        {indication}
                      </span>
                    ))}
                  </div>
                </>
              )}

              {/* Detailed Multi-Paragraph Overview */}
              <h2 className="text-xl font-extrabold text-[#0f2d5e] mb-3">Detailed Clinical Overview</h2>
              <div className="space-y-3 text-slate-600 text-sm leading-relaxed mb-6">
                {data.overview.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              {/* Clinical Significance Box */}
              {data.clinicalSignificance && (
                <div className="bg-sky-50/70 border border-sky-100 rounded-2xl p-5 mb-6">
                  <h2 className="text-base font-extrabold text-[#0f2d5e] mb-2">Clinical Significance</h2>
                  <p className="text-slate-700 text-sm leading-relaxed">{data.clinicalSignificance}</p>
                </div>
              )}

              {/* Preanalytical & Limitations Notes */}
              {(data.preanalyticalNotes || (data.limitations && data.limitations.length > 0)) && (
                <div className="bg-red-50/60 border border-red-100 rounded-2xl p-5 mb-6 text-xs text-red-950">
                  <h2 className="text-sm font-extrabold text-red-900 mb-2 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600" /> Diagnostic Limitations &amp; Interferences
                  </h2>
                  {data.preanalyticalNotes && <p className="mb-2 font-medium">{data.preanalyticalNotes}</p>}
                  {data.limitations && (
                    <ul className="list-disc pl-4 space-y-1 text-slate-700 font-medium">
                      {data.limitations.map((lim, idx) => (
                        <li key={idx}>{lim}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Why Important Points */}
              <h2 className="text-xl font-extrabold text-[#0f2d5e] mb-3">Why Get Tested at QXL Diagnostics?</h2>
              <div className="space-y-2.5">
                {data.whyImportant.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 font-semibold">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Reference Ranges Table */}
            {data.referenceRanges && data.referenceRanges.length > 0 && (
              <ReferenceRangesTable
                ranges={data.referenceRanges}
                testName={data.h1Title}
              />
            )}

            {/* FAQs */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm">
              <h2 className="text-xl font-extrabold text-[#0f2d5e] mb-5">Frequently Asked Questions</h2>
              <div className="space-y-4">
                {data.faqs.map((faq, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                    <h3 className="font-bold text-[#0f2d5e] text-sm mb-1.5">Q: {faq.question}</h3>
                    <p className="text-slate-600 text-xs leading-relaxed">A: {faq.answer}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* When Should a Patient Seek Urgent Medical Care? */}
            {data.urgentCareWarning && (
              <div className="bg-rose-50 border-2 border-rose-300 rounded-3xl p-6 sm:p-7 shadow-xs text-rose-950">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  <h2 className="text-base font-extrabold text-rose-900">
                    When Should a Patient Seek Urgent Medical Care?
                  </h2>
                </div>
                <p className="text-sm text-rose-900 leading-relaxed font-medium">
                  {data.urgentCareWarning}
                </p>
                <p className="text-xs text-rose-700 mt-2 font-semibold">
                  ⚠️ Urgent care is determined by symptoms, not by waiting for a laboratory report. A laboratory test page must never delay emergency care.
                </p>
              </div>
            )}

            {/* Evidence Base & Clinical Guidelines */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
              <h2 className="text-sm font-extrabold text-[#0f2d5e] uppercase tracking-wider mb-3">
                References &amp; Clinical Guidelines
              </h2>
              <ul className="space-y-2 text-xs text-slate-600">
                {(data.textbookReferences && data.textbookReferences.length > 0
                  ? data.textbookReferences
                  : slug === "hba1c-test-bangalore"
                  ? [
                      "American Diabetes Association (ADA). Standards of Care in Diabetes—2026: Diagnosis and Classification of Diabetes. Diabetes Care 2026.",
                      "World Health Organization (WHO). Use of Glycated Haemoglobin (HbA1c) in the Diagnosis of Diabetes Mellitus. Geneva: WHO; 2011.",
                      "Indian Council of Medical Research (ICMR). Guidelines for Management of Type 2 Diabetes. New Delhi: ICMR; 2018.",
                      `NABL Accreditation under ISO 15189:2022 — Kengeri Main Laboratory (${NABL_CERTIFICATE}).`,
                    ]
                  : [
                      "Tietz Fundamentals of Clinical Chemistry and Molecular Diagnostics, 9th Edition (2024).",
                      "Clinical and Laboratory Standards Institute (CLSI) pre-analytical & analytical quality standards.",
                      `NABL Accreditation under ISO 15189:2022 — Kengeri Main Laboratory (${NABL_CERTIFICATE}).`,
                    ]
                ).map((ref, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#2563eb] font-bold mt-0.5">•</span>
                    <span>{ref}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Global Medical Disclaimer */}
            <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 text-slate-600 text-xs leading-relaxed">
              <h3 className="font-extrabold text-slate-800 text-xs mb-1.5 uppercase tracking-wider">Global Medical Disclaimer</h3>
              <p>
                This page is for patient education and search/AI information retrieval. It does not diagnose disease, replace a clinical examination, or override the reference interval and interpretive comment on the patient&apos;s own laboratory report. Reference intervals, decision limits, specimen requirements and assay interferences can differ by method, age, sex, pregnancy status, clinical setting and laboratory platform. Results must be interpreted with symptoms, examination, medicines, imaging and other investigations.
              </p>
            </div>

            {/* Featured Clinical Guide */}
            {data.relatedGuide && (
              <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-sky-50 border border-blue-200 rounded-3xl p-6 shadow-xs">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="bg-[#2563eb] text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                        Clinical Guide
                      </span>
                      <span className="text-xs font-semibold text-blue-900">2026 Evidence Update</span>
                    </div>
                    <h3 className="text-base font-bold text-[#0f2d5e] mb-1">
                      {data.relatedGuide.title}
                    </h3>
                    <p className="text-slate-600 text-xs leading-relaxed">
                      {data.relatedGuide.description}
                    </p>
                  </div>
                  <Link
                    href={data.relatedGuide.href}
                    className="inline-flex items-center gap-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold px-4 py-2.5 rounded-xl whitespace-nowrap shadow-sm transition-all self-start sm:self-center"
                  >
                    Read Guide <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            <TestGuideInsert path={path} />

            {/* Related Tests Grid */}
            {relatedTests.length > 0 && (
              <RelatedTestsGrid tests={relatedTests} />
            )}

            {/* Companion Smart Health tools (internal links to /health-tools) */}
            <RelatedHealthTools testSlug={slug} />
            <RelatedTestGuide
              testId={
                slug.includes("hba1c") ? "hba1c" :
                slug.includes("lipid") || slug.includes("cholesterol") ? "lipid-profile" :
                slug.includes("apob") ? "apob" :
                slug.includes("lipoprotein-a") ? "lpa" :
                slug.includes("albumin-creatinine") || slug.includes("urine-acr") ? "urine-acr" :
                slug.includes("creatinine") || slug.includes("egfr") ? "creatinine" :
                slug.includes("liver") || slug.includes("lft") ? "lft" :
                slug.includes("tsh") || slug.includes("thyroid") ? "tsh" :
                slug.includes("vitamin-d") ? "vitamin-d" :
                slug.includes("vitamin-b12") ? "vitamin-b12" :
                slug.includes("ferritin") ? "ferritin" :
                slug.includes("cbc") ? "cbc" :
                slug.includes("fasting-glucose") || slug.includes("fasting-blood-sugar") ? "fasting-glucose" :
                slug.includes("insulin") ? "fasting-insulin" :
                slug
              }
            />

          </div>

          {/* Sidebar */}
          <div className="w-full lg:w-[360px] space-y-5">
            {/* Price & Booking Card */}
            <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-black text-emerald-600">₹{data.price}</span>
                {hasDiscount && <span className="text-sm text-slate-400 line-through">₹{data.oldPrice}</span>}
                {hasDiscount && <span className="text-xs bg-emerald-100 text-emerald-800 font-black px-2 py-0.5 rounded-full">{data.discountPercent}</span>}
              </div>
              <p className="text-xs text-slate-500 font-medium mb-4">
                {isSpecialistProcedure
                  ? "Specialist procedure required (e.g. CSF / Bone Marrow)"
                  : isSpecimenVarying
                  ? "Home collection for serum; clinical procedure for CSF"
                  : <HomeCollectionFee orderValueInr={priceInr} />}
              </p>
              {!isSpecialistProcedure && !isSpecimenVarying && <FreeCollectionProgress priceInr={priceInr} />}
              {slug === "typhoid-fever-diagnostic-testing" && (
                <p className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mb-4">
                  Covers serology (Typhidot IgM / Widal) on Serum (2 mL). Blood culture is a separate order.
                </p>
              )}
              <Link
                href={bookHref}
                className="w-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-extrabold py-3.5 rounded-2xl text-center block text-sm uppercase tracking-wider shadow-md transition-all"
              >
                {slug === "typhoid-fever-diagnostic-testing"
                  ? `Book typhoid serology — ₹${data.price} →`
                  : isSpecialistProcedure
                  ? "Enquire / Book Test →"
                  : "Book Home Collection →"}
              </Link>
              <a
                href={`tel:${PHONE_DISPLAY}`}
                className="block text-center text-xs text-slate-500 font-bold mt-3 hover:text-[#2563eb] transition-colors"
              >
                Or call: {PHONE_DISPLAY}
              </a>
            </div>

            {/* Doctor Interpretation Note */}
            {data.doctorNote && (
              <DoctorInterpretationNote
                doctorName={doctorName}
                doctorSlug={doctorSlug}
                qualifications={doctorQuals}
                specialty={data.category}
                note={data.doctorNote}
                path={`/${slug}`}
              />
            )}

            {/* NABL Quality Card */}
            <div className="bg-gradient-to-br from-[#eff6ff] via-[#f0f7ff] to-[#dbeafe] border border-blue-200 text-slate-800 rounded-3xl p-6 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 w-28 h-28 bg-[#2563eb]/10 rounded-full blur-2xl" />
              <h3 className="text-base font-black text-[#0B2545] mb-4 border-b border-blue-200/80 pb-3 relative z-10">NABL Quality Guarantees</h3>
              
              <div className="space-y-4 text-xs font-semibold relative z-10">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-extrabold text-[#0B2545] text-sm">NABL Accredited ({NABL_CERTIFICATE})</p>
                    <p className="text-slate-600 mt-0.5">{ISO_STANDARD} quality compliance</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-blue-600 shrink-0" />
                  <div>
                    <p className="font-extrabold text-[#0B2545] text-sm">
                      {isSameDayTat ? "Same-Day Digital Reports" : `Report SLA: ${data.turnaroundTime}`}
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      {isSameDayTat ? "Delivered straight to WhatsApp & Email" : "Multi-stage analytical testing & verification"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Activity className="w-5 h-5 text-blue-600 shrink-0" />
                  <div>
                    <p className="font-extrabold text-[#0B2545] text-sm">
                      {isSpecialistProcedure
                        ? "Specialist Clinical Collection"
                        : isSpecimenVarying
                        ? "Specimen-Specific Collection"
                        : "Doorstep Collection (free above ₹1,000)"}
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      {isSpecialistProcedure
                        ? "Hospital procedure / specimen handover required"
                        : isSpecimenVarying
                        ? "Home collection for serum; procedural for CSF"
                        : "Sterile vacuum containers & cold-chain kits"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-blue-200/80 relative z-10">
                <Link
                  href={bookHref}
                  className="w-full bg-[#2563eb] hover:bg-[#1D4ED8] text-white font-extrabold py-3 rounded-xl text-center block text-xs uppercase tracking-wider shadow-md"
                >
                  {isSpecialistProcedure ? "Book / Coordinate Test" : "Schedule Home Collection"}
                </Link>
                <a href={`tel:${PHONE_DISPLAY}`} className="block text-center text-xs text-sky-200 font-bold mt-3 hover:underline">
                  Or Call Helpline: {PHONE_DISPLAY}
                </a>
              </div>
            </div>

            {/* Location Hub Links */}
            <div className="bg-white border border-gray-200 rounded-3xl p-5 shadow-sm">
              <h3 className="text-sm font-extrabold text-[#0f2d5e] mb-3">Home Collection Locations</h3>
              <div className="grid grid-cols-2 gap-1.5 text-xs font-semibold text-[#2563eb]">
                {SIDEBAR_AREAS.map(([area, areaSlug]) => (
                  <Link
                    key={area}
                    href={`/locations/${areaSlug}`}
                    className="hover:underline flex items-center gap-1"
                  >
                    → {area}
                  </Link>
                ))}
              </div>
              <Link href="/locations" className="block text-center text-xs font-extrabold text-[#2563eb] mt-3 hover:underline">
                View all {AREA_PAGE_COUNT} Bengaluru areas →
              </Link>
            </div>

          </div>

        </div>
      </section>

      {/* Sticky Mobile Book CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-white border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-4 py-3 flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] text-slate-500 font-medium truncate">{data.h1Title}</p>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-black text-emerald-600">₹{data.price}</span>
            {hasDiscount && <span className="text-[11px] text-slate-400 line-through">₹{data.oldPrice}</span>}
            {hasDiscount && <span className="text-[9px] bg-emerald-100 text-emerald-800 font-black px-1.5 py-0.5 rounded-full">{data.discountPercent}</span>}
          </div>
        </div>
        <Link
          href={bookHref}
          className="flex-shrink-0 bg-[#2563eb] text-white font-extrabold px-5 py-2.5 rounded-xl text-xs uppercase tracking-wide shadow-md active:scale-95 transition-transform"
        >
          Book Now →
        </Link>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="flex-shrink-0 bg-emerald-600 text-white font-extrabold p-2.5 rounded-xl shadow-md active:scale-95 transition-transform"
          aria-label="WhatsApp Booking"
        >
          <Phone className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}
