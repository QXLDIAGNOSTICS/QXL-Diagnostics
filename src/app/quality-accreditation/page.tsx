import { BreadcrumbLd } from "@/components/qxl/BreadcrumbLd";
import { fitTitle } from "@/lib/seo/title";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import React from 'react';
import type { Metadata } from 'next';
import { requirePageMeta } from "@/lib/qxl/meta";
import Link from 'next/link';
import Image from 'next/image';
import { 
  Award, 
  CheckCircle2, 
  Thermometer, 
  BarChart3, 
  Lock, 
  Stethoscope, 
  Clock, 
  ExternalLink, 
  ChevronRight, 
  Microscope, 
  Cpu, 
  UserCheck
} from 'lucide-react';
import FaqSection from '@/components/FaqSection';
import { SITE_URL, NABL_CERTIFICATE, PHONE_DISPLAY, PHONE_E164, EMAIL } from '@/lib/businessInfo';
import { ACCREDITATION_DETAILS, ACCREDITATION_SCOPE } from '@/config/accreditation';
import { allAccreditations } from '@/lib/accreditation';

export const metadata: Metadata = {
  title: requirePageMeta("/quality-accreditation").title,
  description: requirePageMeta("/quality-accreditation").description,
  keywords: ["NABL Accreditation NABLM1126KA10694", "ISO 15189:2022 laboratory bangalore", "Westgard IQC diagnostic lab", "sample traceability barcode", "critical value alert protocol"],
  alternates: { canonical: `${SITE_URL}/quality-accreditation` },
  openGraph: { images: [DEFAULT_OG_IMAGE],
    title: fitTitle("NABL Accreditation & Clinical Quality Governance | QXL Diagnostics"),
    description: "ISO 15189:2022 accredited diagnostic testing, Westgard multi-rule IQC, and multi-disciplinary doctor-authorized reporting.",
    url: `${SITE_URL}/quality-accreditation`,
    type: "website",
  },
};

export default function QualityAccreditationPage() {
  const qualitySchema = {
    "@context": "https://schema.org",
    "@type": "MedicalOrganization",
    "@id": `${SITE_URL}/quality-accreditation#organization`,
    "name": "QXL Diagnostics Super Speciality Lab",
    "url": SITE_URL,
    "telephone": PHONE_E164,
    "email": EMAIL,
    "hasCredential": {
      "@type": "EducationalOccupationalCredential",
      "credentialCategory": "Medical Laboratory Accreditation",
      "name": `NABL Accreditation Certificate ${NABL_CERTIFICATE}`,
      "description": `ISO 15189:2022 Medical Laboratory Accreditation by National Accreditation Board for Testing and Calibration Laboratories (NABL)`,
      "recognizedBy": {
        "@type": "Organization",
        "name": ACCREDITATION_DETAILS.accreditationBody,
        "url": ACCREDITATION_DETAILS.verificationPortalUrl
      }
    }
  };

  const accreditationFaqs: { q: string; a: string }[] = [
    {
      q: "Is QXL Diagnostics NABL accredited?",
      a: "Yes. QXL Diagnostics has two separately NABL-accredited medical laboratories in Bengaluru: the Kengeri main laboratory (Certificate NABLM1126KA10694) and the North Hub at North City Specialities, Yelahanka (Certificate MC-10025). Both are accredited to ISO 15189:2022 for the examinations in their approved scopes.",
    },
    {
      q: "What is the current NABL certificate number for QXL Kengeri?",
      a: "NABLM1126KA10694, issued on 23 November 2026 and valid until 22 November 2030. It was issued in lieu of the earlier certificate MC-6849.",
    },
    {
      q: "What is the NABL certificate number for QXL North Hub, Yelahanka?",
      a: "MC-10025, issued on 2 April 2026 and valid until 1 April 2030, for QXL Diagnostics – Super Speciality Lab North Hub at North City Specialities, 1st Floor, Yelahanka New Town, Bengaluru — NABL MC-10025.",
    },
    {
      q: "Are all QXL tests NABL accredited?",
      a: "Accreditation applies only to the examinations, methods and laboratory listed in the relevant approved NABL scope. Patients and clinicians can contact QXL to confirm the accreditation status of a specific test.",
    },
    {
      q: "How can I verify a QXL NABL certificate?",
      a: "Visit the NABL website (nabl-india.org) and search by certificate number or laboratory name. Check the laboratory name, facility address, validity and approved scope.",
    },
    {
      q: "Does NABL accreditation guarantee 100% accurate results?",
      a: "No laboratory can guarantee that every result is error-free. Accreditation is independent recognition of a laboratory's competence and quality-system conformity for its approved scope; all measurements have technical and clinical limitations.",
    },
    {
      q: "How does QXL Diagnostics ensure sample identity and prevent sample swaps?",
      a: "Samples are barcoded at collection and read by analysers through the laboratory information system, reducing manual transcription and the risk of sample transposition.",
    },
  ];

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": accreditationFaqs.map((f) => ({
      "@type": "Question",
      "name": f.q,
      "acceptedAnswer": { "@type": "Answer", "text": f.a },
    })),
  };

  const qualityPillars = [
    {
      icon: Award,
      title: `NABL ISO 15189:2022 Standard`,
      desc: `Formally accredited by NABL (Certificate No. ${NABL_CERTIFICATE}) for technical competence, valid test methods, calibrated instrumentation, and certified medical staff.`,
    },
    {
      icon: BarChart3,
      title: "Daily Westgard Multi-Rule IQC",
      desc: "Every automated biochemistry and immunoassay analyzer undergoes multi-level daily Internal Quality Control validation enforcing Westgard rules (1-2s, 1-3s, 2-2s, R-4s, 4-1s, 10x).",
    },
    {
      icon: CheckCircle2,
      title: "External Quality Assurance (EQAS/PT)",
      desc: "QXL participates in national and international External Quality Assessment Schemes (EQAS), evaluating blinded proficiency testing samples against peer laboratories globally.",
    },
    {
      icon: Thermometer,
      title: "Cold-Chain Temperature Monitoring",
      desc: "From bedside home collection to central laboratory, samples are transported under validated test-specific temperature, time and stability requirements (including 2°C–8°C cold chain where indicated) to protect specimen stability.",
    },
    {
      icon: Lock,
      title: "Barcode Primary Tube Tracking",
      desc: "Bedside barcoding combined with bidirectional LIS instrument interfacing ensures rigorous sample tracking & identity verification with automated LIMS barcode matching.",
    },
    {
      icon: Stethoscope,
      title: "Specialist Consultant Authorization",
      desc: "Every abnormal, high-complexity, or delta-check flagged investigation report is individually reviewed and authorized by consultant pathologists, clinical biochemists, and microbiologists.",
    },
  ];

  return (
    <main className="bg-slate-50 min-h-screen text-slate-900 font-sans">
      <BreadcrumbLd path="/quality-accreditation" name="Quality & Accreditation" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(qualitySchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      {/* Header Banner */}
      <section className="bg-gradient-to-br from-[#0d2e42] via-[#164263] to-[#0f2d5e] text-white py-16 border-b border-sky-900 relative overflow-hidden">
        <div className="max-w-[1260px] mx-auto px-4 w-full relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/20 backdrop-blur-md border border-amber-300/40 text-sky-200 text-xs font-bold uppercase tracking-wider mb-4">
            <Award className="w-4 h-4 text-amber-300" />
            <span>NABL ACCREDITED LABORATORY ({NABL_CERTIFICATE})</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white mb-4 tracking-tight leading-tight" style={{ color: '#ffffff' }}>
            NABL Accreditation &amp; Clinical Quality Systems
          </h1>
          <p className="text-base md:text-lg text-sky-100 max-w-3xl font-medium leading-relaxed mb-6">
            Doctor-led diagnostic excellence operating strictly under NABL Accreditation ({NABL_CERTIFICATE}), international ISO 15189:2022 standards, daily multi-rule Westgard IQC, and multi-disciplinary medical authorization by consultant pathologists, clinical biochemists, and microbiologists.
          </p>
          <div className="flex items-center text-xs text-sky-200 gap-2 font-semibold flex-wrap">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-white font-bold">Quality &amp; Accreditation</span>
          </div>
        </div>
      </section>

      {/* Official Certificate Verification Card */}
      <section className="py-8 max-w-[1260px] mx-auto px-4">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <span className="bg-emerald-50 text-emerald-700 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider border border-emerald-200">
              Verifiable National Accreditation
            </span>
            <h2 className="text-2xl font-black text-[#0f2d5e]">NABL Certificate {NABL_CERTIFICATE}</h2>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed font-medium">
              QXL Diagnostics Super Speciality Laboratory (legal entity: <strong>{ACCREDITATION_DETAILS.legalEntity}</strong>) operates under active NABL Accreditation (Certificate No. <strong>{NABL_CERTIFICATE}</strong>) adhering to <strong>ISO 15189:2022</strong>. Verification can be performed directly on the official Government of India QCI/NABL directory.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
            <a
              href={ACCREDITATION_DETAILS.verificationPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-extrabold text-xs px-6 py-3.5 rounded-full shadow-md transition-all flex items-center gap-2 uppercase tracking-wider"
            >
              <span>Verify on NABL Portal (QCI)</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Official Governance & Scope Registry Details */}
        <div className="mt-4 bg-sky-50/60 rounded-2xl p-5 border border-sky-100 text-xs text-slate-700 leading-relaxed">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pb-4 border-b border-sky-100">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Accrediting Body</span>
              <span className="font-extrabold text-[#0f2d5e]">NABL (Quality Council of India)</span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Certificate Number</span>
              <span className="font-extrabold text-[#0f2d5e]">NABLM1126KA10694 (ISO 15189:2022)</span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Legal Entity</span>
              <span className="font-extrabold text-[#0f2d5e]">Qualitify Healthtech Pvt Ltd</span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Central Processing Facility</span>
              <span className="font-extrabold text-[#0f2d5e]">Mysore Rd, Kengeri, Bengaluru</span>
            </div>
          </div>

          <div className="mt-4 p-3.5 bg-white/80 rounded-xl border border-sky-200/80">
            <p className="text-[11px] font-bold text-[#0f2d5e] mb-1.5 flex items-center gap-1.5">
              <span>📋 How to Verify on the Official NABL QCI Portal:</span>
            </p>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-600 font-medium">
              <li>Visit the official portal at <a href="https://nablwp.qci.org.in/" target="_blank" rel="noopener noreferrer" className="text-[#2563eb] underline font-semibold">nablwp.qci.org.in</a></li>
              <li>Navigate to <strong>Accredited Facilities &rarr; Medical Testing Laboratories</strong></li>
              <li>Search by Certificate Number: <strong>NABLM1126KA10694</strong> or Lab Name: <strong>Qualitify Healthtech</strong></li>
            </ol>
            <p className="mt-2 text-[10.5px] text-slate-500 font-medium">
              <strong>Validity:</strong> Certificate NABLM1126KA10694 (issued in lieu of MC-6849) was issued on 23 November 2026 and is valid until 22 November 2030, subject to continued NABL surveillance under ISO 15189:2022.
            </p>
          </div>

          <p className="mt-3 text-[11px] text-slate-500 font-medium leading-relaxed">
            🔍 <strong>Test-Wise Scope Governance:</strong> Investigations included in the formal NABL Scope Schedule are validated under ISO 15189:2022 technical audits. For specialized or emerging investigations outside the specific NABL scope schedule, QXL applies identical clinical standards via daily two-level Westgard multi-rule Internal Quality Controls (IQC) and external proficiency testing (EQAS) to guarantee analytical reliability.
          </p>
        </div>
      </section>

      {/* Both NABL-accredited facilities with certificate copies */}
      <section className="py-10 max-w-[1260px] mx-auto px-4" id="certificates">
        <div className="text-center max-w-3xl mx-auto mb-8">
          <h2 className="text-2xl sm:text-3xl font-black text-[#0f2d5e]">Two Independently NABL-Accredited Laboratories</h2>
          <p className="text-sm text-slate-600 mt-2 font-medium">
            Each QXL laboratory holds its own ISO 15189:2022 certificate from NABL. Accreditation applies to the tests listed in that certificate&apos;s scope annexure on the NABL portal.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {allAccreditations.map((cert) => (
            <article key={cert.certificateNumber} className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 flex flex-col gap-4">
              <div>
                <h3 className="text-lg font-black text-[#0f2d5e]">{cert.facility}</h3>
                <dl className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-700">
                  <div><dt className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Certificate</dt><dd className="font-extrabold">{cert.certificateNumber}</dd></div>
                  <div><dt className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Standard</dt><dd className="font-extrabold">ISO 15189:2022</dd></div>
                  <div><dt className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Issued</dt><dd className="font-extrabold">{cert.validFrom?.split("-").reverse().join("/")}</dd></div>
                  <div><dt className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Valid until</dt><dd className="font-extrabold">{cert.validUntil?.split("-").reverse().join("/")}</dd></div>
                </dl>
                {cert.replacesCertificate && (
                  <p className="mt-2 text-[11px] text-slate-500">Issued in lieu of earlier certificate {cert.replacesCertificate}.</p>
                )}
                <dl className="mt-3 space-y-1.5 text-[11px] text-slate-700">
                  {cert.registeredName && (
                    <div><dt className="inline font-bold text-slate-500">Accredited facility (as on certificate): </dt><dd className="inline">{cert.registeredName}</dd></div>
                  )}
                  {cert.registeredAddress && (
                    <div><dt className="inline font-bold text-slate-500">Facility address: </dt><dd className="inline">{cert.registeredAddress}</dd></div>
                  )}
                  {cert.fieldOfAccreditation && (
                    <div><dt className="inline font-bold text-slate-500">Field: </dt><dd className="inline">{cert.fieldOfAccreditation}</dd></div>
                  )}
                  {cert.legalEntity && (
                    <div><dt className="inline font-bold text-slate-500">Legal entity: </dt><dd className="inline">{cert.legalEntity}</dd></div>
                  )}
                  {cert.issuingAuthority && (
                    <div><dt className="inline font-bold text-slate-500">Issued by: </dt><dd className="inline">{cert.issuingAuthority}</dd></div>
                  )}
                  {cert.signatories && cert.signatories.length > 0 && (
                    <div><dt className="inline font-bold text-slate-500">Signed for and on behalf of NABL: </dt><dd className="inline">{cert.signatories.map((s) => `${s.name} (${s.title})`).join(", ")}</dd></div>
                  )}
                </dl>
                {cert.validityNote && (
                  <p className="mt-2 text-[10.5px] text-slate-500 italic leading-relaxed">{cert.validityNote}</p>
                )}
              </div>
              {cert.certificateImageUrl && (
                <a href={cert.certificateImageUrl} target="_blank" rel="noopener noreferrer" className="block rounded-2xl overflow-hidden border border-slate-200">
                  <Image
                    src={cert.certificateImageUrl}
                    alt={`NABL certificate of accreditation ${cert.certificateNumber} — ${cert.facility}`}
                    width={1131}
                    height={1600}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="w-full h-auto"
                  />
                </a>
              )}
            </article>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-slate-500 text-center">
          Kengeri main lab: 3rd Floor, SLN Complex, Mysore Road, Kengeri, Bengaluru. North Hub: North City Specialities L Square, BB Road, opposite RMZ Galleria Mall, Ambedkar Colony, Yelahanka, Bengaluru. Legal entity: Qualitify Healthtech Private Limited.
        </p>
      </section>

      {/* Scope of Accreditation */}
      <section className="py-12 bg-white border-t border-b border-slate-200">
        <div className="max-w-[1260px] mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="bg-blue-50 text-[#2563eb] font-extrabold text-xs px-3.5 py-1.5 rounded-full uppercase tracking-wider">
              Laboratory Disciplines
            </span>
            <h2 className="text-3xl font-black text-[#0f2d5e] mt-3">Our Laboratory Disciplines</h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-2 font-medium">
              QXL performs investigations across these disciplines. NABL accreditation covers only the examinations listed in each laboratory&apos;s approved scope annexure; contact QXL to confirm whether a specific test is within scope.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ACCREDITATION_SCOPE.map((dept, idx) => (
              <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-[#2563eb] flex items-center justify-center shrink-0 font-bold">
                  <Microscope className="w-5 h-5" />
                </div>
                <span className="text-xs font-extrabold text-slate-800">{dept}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6 Key Quality Pillars */}
      <section className="py-16 bg-[#f8faff]">
        <div className="max-w-[1260px] mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="bg-blue-100 text-[#2563eb] font-extrabold text-xs px-3.5 py-1.5 rounded-full uppercase tracking-wider">
              Quality Assurance Framework
            </span>
            <h2 className="text-3xl md:text-4xl font-black text-[#0f2d5e] mt-3">Six Pillars of QXL Diagnostic Accuracy</h2>
            <p className="text-slate-600 text-sm mt-2 font-medium">
              How QXL protects patient safety and analytical precision across every sample processed in Bengaluru.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {qualityPillars.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 text-left">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2563eb] flex items-center justify-center mb-5 border border-blue-100">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-extrabold text-[#0f2d5e] mb-2">{item.title}</h3>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Equipment & Critical Value Protocol Section */}
      <section className="py-16 bg-white border-t border-slate-200">
        <div className="max-w-[1260px] mx-auto px-4 space-y-12">
          
          <div className="grid md:grid-cols-2 gap-8 items-stretch">
            {/* Equipment Calibration */}
            <div className="bg-slate-50 border border-slate-200 rounded-3xl p-8 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-100 text-[#2563eb] flex items-center justify-center">
                  <Cpu className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-extrabold text-[#0f2d5e]">Automated Platform Calibration</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  QXL operates fully automated biochemistry, immunoassay, and haematology analyzers from industry leaders (Roche, Sysmex, Mindray). Analysers are calibrated and maintained according to validated QXL procedures and manufacturer requirements to maintain internal quality control (IQC) and analytical precision across all test runs.
                </p>
              </div>
              <div className="bg-white p-3 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700">
                ✓ Automated Bidirectional LIS Interfacing
              </div>
            </div>

            {/* Critical Panic Value Policy */}
            <div className="bg-slate-900 text-white rounded-3xl p-8 space-y-4 flex flex-col justify-between shadow-xl">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold uppercase tracking-wider">
                  <Clock className="w-3.5 h-3.5" />
                  <span>CRITICAL PANIC VALUE PROTOCOL</span>
                </div>
                <h3 className="text-xl font-extrabold text-white">Immediate Physician Notification</h3>
                <p className="text-xs text-slate-300 leading-relaxed font-medium">
                  When a lab result falls outside safe physiological thresholds (e.g. critical blood glucose, severe potassium derangements, acute troponin), QXL mandates immediate verbal phone escalation to the ordering doctor or patient before digital release.
                </p>
              </div>
              <div className="pt-2 text-xs text-sky-300 font-bold">
                Quality Desk Hotline: <a href={`tel:${PHONE_E164}`} className="underline text-white">{PHONE_DISPLAY}</a>
              </div>
            </div>
          </div>

          {/* Medical Leadership */}
          <div className="bg-gradient-to-r from-sky-50 via-white to-blue-50 border border-sky-200 rounded-3xl p-8 space-y-4">
            <h3 className="text-xl font-extrabold text-[#0f2d5e] flex items-center gap-2">
              <UserCheck className="w-6 h-6 text-[#2563eb]" />
              Medical Governance &amp; Pathologist Supervision
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
              Quality at QXL Diagnostics is directed by <strong>Dr. Shantakumar Muruda, MD (Biochemistry)</strong>, an empaneled NABL Lead Assessor with 150+ laboratory audits, alongside Senior Consultant Histopathologist <strong>Dr. Pritilata Rout, MD (Pathology)</strong> (NIMHANS alumna), Consultant Pathologist <strong>Dr. Naveen Kumar N</strong>, and Consultant Microbiologist <strong>Dr. Ajitha Pillai</strong>.
            </p>
          </div>

        </div>
      </section>

      {/* Accreditation FAQs (also emitted as FAQPage schema above) */}
      <section className="py-10 max-w-[1000px] mx-auto px-4" id="accreditation-faq">
        <h2 className="text-2xl font-black text-[#0f2d5e] mb-4">NABL Accreditation: Frequently Asked Questions</h2>
        <div className="space-y-3">
          {accreditationFaqs.map((f) => (
            <details key={f.q} className="bg-white rounded-2xl border border-slate-200 p-4">
              <summary className="font-extrabold text-sm text-[#0f2d5e] cursor-pointer">{f.q}</summary>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <FaqSection />
    </main>
  );
}
