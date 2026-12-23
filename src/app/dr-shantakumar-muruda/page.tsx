import { BreadcrumbLd } from "@/components/qxl/BreadcrumbLd";
import { fitTitle } from "@/lib/seo/title";
import { fitDescription } from "@/lib/seo/description";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, Award, GraduationCap, FileText, CheckCircle2, Phone, Mail, ArrowRight, Building2 } from 'lucide-react';
import { SITE_URL, NABL_CERTIFICATE, PHONE_DISPLAY, EMAIL } from '@/lib/businessInfo';
import { reviewerSchema } from '@/lib/qxl-health/seo';

export const metadata: Metadata = {
  title: fitTitle("Dr. Shantakumar Muruda (MD) | Clinical Biochemist & NABL Lead Assessor"),
  description: fitDescription("Founder & CEO of QXL Diagnostics. MD in Clinical Biochemistry, NABL Lead Assessor with 150+ audits. Specialist in diabetes HPLC, lipid risk, and laboratory quality management."),
  alternates: { canonical: `${SITE_URL}/dr-shantakumar-muruda` },
  openGraph: { images: [DEFAULT_OG_IMAGE],
    title: "Dr. Shantakumar Muruda (MD) — Founder & CEO, QXL Diagnostics",
    description: "Clinical Biochemist, NABL Lead Assessor, Laboratory Director at QXL Diagnostics Bengaluru.",
    url: `${SITE_URL}/dr-shantakumar-muruda`,
    type: "profile",
  },
};

export default function DrShantakumarMurudaPage() {
  const physicianSchema = {
    "@context": "https://schema.org",
    "@type": "Physician",
    "@id": `${SITE_URL}/dr-shantakumar-muruda#person`,
    "name": "Dr. Shantakumar Muruda",
    "jobTitle": "Founder & CEO, Chief Clinical Biochemist",
    "medicalSpecialty": ["Clinical Biochemistry", "Laboratory Quality Management", "Metabolic Diagnostics", "Diabetes & Endocrinology"],
    "description": "Dr. Shantakumar Muruda, MD, is the Founder & CEO of QXL Diagnostics. With over 20 years of experience in Clinical Biochemistry and 150+ NABL ISO 15189 laboratory assessments, he leads clinical operations and quality assurance at QXL.",
    "worksFor": {
      "@type": "DiagnosticLab",
      "name": "QXL Diagnostics Super Speciality Lab",
      "url": SITE_URL
    },
    "alumniOf": [
      { "@type": "EducationalOrganization", "name": "Rajiv Gandhi University of Health Sciences (RGUHS)" },
      { "@type": "EducationalOrganization", "name": "PHFI — Public Health Foundation of India" }
    ],
    "hasCredential": [
      {
        "@type": "EducationalOccupationalCredential",
        "name": "MD Clinical Biochemistry",
        "credentialCategory": "Medical Doctorate"
      },
      {
        "@type": "EducationalOccupationalCredential",
        "name": "NABL Lead Assessor (ISO 15189:2022)",
        "recognizedBy": { "@type": "Organization", "name": "National Accreditation Board for Testing and Calibration Laboratories" }
      },
      {
        "@type": "EducationalOccupationalCredential",
        "name": "PHFI Certified Diabetologist",
        "credentialCategory": "Clinical Endocrinology"
      }
    ],
    "knowsAbout": [
      "HbA1c Ion-Exchange HPLC",
      "Friedewald & Direct LDL Cholesterol Calculations",
      "Serum Electrophoresis (SPEP & IFE)",
      "Westgard IQC Multi-Rule Quality Control",
      "NABL ISO 15189 Audit Protocols"
    ],
    "sameAs": [
      "https://www.linkedin.com/in/dr-shantakumar-muruda",
      "https://qxldiagnostics.com/team"
    ]
  };

  const healthReviewerNode = reviewerSchema();

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-20">
      <BreadcrumbLd path="/dr-shantakumar-muruda" name="Dr. Shantakumar Muruda" parents={[{ name: "Our Doctors", path: "/team" }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(physicianSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(healthReviewerNode) }} />

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0d2e42] via-[#164263] to-[#0f2d5e] text-white py-14 border-b border-sky-900">
        <div className="max-w-[1260px] mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
            <div className="w-56 h-56 sm:w-64 sm:h-64 md:w-72 md:h-80 lg:w-80 lg:h-[360px] rounded-3xl overflow-hidden border-4 border-white/25 shadow-2xl shrink-0 relative bg-slate-800 group">
              <img
                src="/images/dr_shantakumar_new.jpg"
                alt="Dr. Shantakumar Muruda MD"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                style={{ objectPosition: 'center 15%' }}
              />
            </div>
            <div className="space-y-4 text-center md:text-left flex-1">
              <span className="inline-block bg-[#2563EB] text-white text-[11px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-md">
                Founder &amp; Chief Clinical Biochemist
              </span>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight" style={{ color: '#ffffff' }}>
                Dr. Shantakumar Muruda
              </h1>
              <p className="text-sky-100 font-extrabold text-base sm:text-lg md:text-xl">
                MD (Clinical Biochemistry) · NABL Lead Assessor · PHFI Diabetologist
              </p>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs sm:text-sm text-white font-bold pt-2">
                <span className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 shadow-sm">
                  <Award className="w-4.5 h-4.5 text-amber-400 shrink-0" /> 20+ Years Clinical Experience
                </span>
                <span className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 shadow-sm">
                  <ShieldCheck className="w-4.5 h-4.5 text-emerald-400 shrink-0" /> 150+ NABL ISO 15189 Lab Assessments
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <section className="py-12">
        <div className="max-w-[1260px] mx-auto px-4 grid lg:grid-cols-3 gap-8">
          
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Biography */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
              <h2 className="text-xl font-extrabold text-[#0f2d5e] border-b border-gray-100 pb-3">Clinical Biography</h2>
              <p className="text-slate-600 text-sm leading-relaxed">
                Dr. Shantakumar Muruda is the Founder and Chief Executive Officer of QXL Diagnostics Super Speciality Laboratory. With over two decades of leadership in laboratory medicine, clinical biochemistry, and hospital diagnostics, Dr. Muruda established QXL to bridge the gap between high-complexity laboratory data and actionable patient care.
              </p>
              <p className="text-slate-600 text-sm leading-relaxed">
                As a senior NABL Lead Assessor having conducted over 150 independent hospital laboratory audits under ISO 15189 standards, Dr. Muruda oversees all quality management systems, multi-rule Westgard internal quality controls, and proficiency testing programs at QXL Diagnostics.
              </p>
            </div>

            {/* Areas of Expertise */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
              <h2 className="text-xl font-extrabold text-[#0f2d5e] border-b border-gray-100 pb-3">Areas of Laboratory Expertise</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  "Ion-Exchange HPLC HbA1c Quantification",
                  "Cardiovascular Risk Stratification & Lipid Panel",
                  "Liver & Renal Biochemical Function Assays",
                  "Serum Protein Electrophoresis (SPEP) & Immunofixation",
                  "Therapeutic Drug Monitoring (TDM) & Mass Spectrometry",
                  "Subclinical Thyroid & Metabolic Syndrome Workup",
                  "ISO 15189:2022 Quality Management Implementation",
                  "Interference Resolution in South Indian Variant Hb"
                ].map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs font-semibold text-slate-700 bg-sky-50/70 p-3 rounded-2xl border border-sky-100">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Reviewed Medical Articles & Clinical Publications */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
              <h2 className="text-xl font-extrabold text-[#0f2d5e] border-b border-gray-100 pb-3">Reviewed Medical Articles &amp; Clinical Guides</h2>
              <div className="space-y-3">
                {[
                  { title: "HbA1c Test: Diabetes Diagnosis, Fasting Requirements & Reference Ranges", href: "/hba1c" },
                  { title: "Lipid Profile Test: Understanding Cholesterol Ratios & Cardiac Risk", href: "/lipid-profile" },
                  { title: "NABL Accreditation & ISO 15189 Standards in Clinical Laboratory Practice", href: "/nabl-accredited-lab-bangalore" },
                  { title: "Full Body Health Checkup: Clinical Parameter Selection & Guidance", href: "/full-body-checkup-bangalore" },
                  { title: "Blood Test Preparation: Fasting vs Non-Fasting Guidelines", href: "/blood-test-bangalore" },
                ].map((art, idx) => (
                  <Link key={idx} href={art.href} className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-200 transition-all group">
                    <div className="flex items-center gap-3">
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors">{art.title}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0 transition-colors" />
                  </Link>
                ))}
              </div>
            </div>

            {/* Academic & Professional Credentials */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
              <h2 className="text-xl font-extrabold text-[#0f2d5e] border-b border-gray-100 pb-3">Qualifications &amp; Accreditations</h2>
              <div className="space-y-4 text-xs font-semibold text-slate-700">
                <div className="flex items-start gap-3">
                  <GraduationCap className="w-5 h-5 text-[#2563eb] shrink-0" />
                  <div>
                    <p className="font-extrabold text-sm text-[#0f2d5e]">Doctor of Medicine (MD) — Clinical Biochemistry</p>
                    <p className="text-slate-500 font-medium">Rajiv Gandhi University of Health Sciences (RGUHS)</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-extrabold text-sm text-[#0f2d5e]">NABL Lead Assessor (ISO 15189:2022)</p>
                    <p className="text-slate-500 font-medium">Empaneled lead assessor for National Accreditation Board for Testing and Calibration Laboratories (150+ audits conducted nationwide)</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Award className="w-5 h-5 text-amber-500 shrink-0" />
                  <div>
                    <p className="font-extrabold text-sm text-[#0f2d5e]">Post Graduate Diploma in Diabetes Management</p>
                    <p className="text-slate-500 font-medium">Public Health Foundation of India (PHFI)</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Supervised Specialities */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
              <h2 className="text-xl font-extrabold text-[#0f2d5e] border-b border-gray-100 pb-3">Supervised Diagnostic Specialities</h2>
              <div className="flex flex-wrap gap-2">
                {["Clinical Biochemistry", "Diabetes Diagnostics", "Endocrinology Panels", "Lipid & Cardiac Biomarkers", "Nutritional Panels", "NABL Quality Assurance", "B2B Reference Services"].map(spec => (
                  <span key={spec} className="bg-slate-100 text-[#0f2d5e] text-xs font-bold px-3 py-1.5 rounded-full border border-slate-200">
                    {spec}
                  </span>
                ))}
              </div>
            </div>

            {/* Editorial Policy & Conflict-of-Interest Disclosure */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-3">
              <h2 className="text-xl font-extrabold text-[#0f2d5e] border-b border-gray-100 pb-3">
                Editorial Policy &amp; Disclosure
              </h2>
              <p className="text-slate-600 text-sm leading-relaxed">
                Dr. Shantakumar Muruda&apos;s medical editorial responsibilities include reviewing laboratory calculation formulas, reporting units, clinical decision limits, analytical limitations, and appropriate follow-up information across QXL Smart Health educational resources.
              </p>
              <p className="text-slate-600 text-sm leading-relaxed">
                <strong>Commercial affiliation disclosure:</strong> As Founder &amp; CEO of QXL Diagnostics, Dr. Muruda has a commercial affiliation with the laboratory. Medical educational content is distinct from booking recommendations. Each published guide records its actual reviewer, content version, and review date; draft content is never labelled as reviewed, and NABL accreditation applies solely to the approved scope of the respective testing facility.
              </p>
              <p className="text-slate-600 text-sm leading-relaxed">
                <strong>Corrections:</strong> Clinical or factual corrections may be submitted through QXL&apos;s verified contact channels ({EMAIL} or {PHONE_DISPLAY}).
              </p>
            </div>

          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">

            {/* Contact & Consultation Card */}
            <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs space-y-4">
              <h3 className="text-base font-extrabold text-[#0f2d5e]">Consultant Contact</h3>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                For laboratory consultation, B2B reference partnerships, or report interpretation queries:
              </p>
              <div className="space-y-3 text-xs font-bold text-slate-700">
                <a href={`tel:${PHONE_DISPLAY}`} className="flex items-center gap-2 text-[#2563eb] hover:underline">
                  <Phone className="w-4 h-4" /> {PHONE_DISPLAY}
                </a>
                <a href={`mailto:${EMAIL}`} className="flex items-center gap-2 text-[#2563eb] hover:underline">
                  <Mail className="w-4 h-4" /> {EMAIL}
                </a>
                <div className="flex items-start gap-2 text-slate-600 font-medium">
                  <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>Kengeri Main Lab: 3rd Floor, SLN Complex, Mysore Road, Bengaluru 560060</span>
                </div>
              </div>
              <Link href="/for-doctors" className="w-full bg-[#2563eb] text-white font-extrabold py-3 rounded-2xl text-center block text-xs uppercase tracking-wider shadow-xs hover:bg-[#1d4ed8] transition-colors">
                B2B Reference Lab Referral →
              </Link>
            </div>

            {/* Pathologist Team Navigation */}
            <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs space-y-3">
              <h3 className="text-sm font-extrabold text-[#0f2d5e]">QXL Consultant Pathologists</h3>
              <div className="space-y-2 text-xs font-semibold">
                <Link href="/dr-pritilata-rout" className="flex items-center justify-between p-2.5 rounded-xl hover:bg-sky-50 text-slate-700 hover:text-[#2563eb] transition-colors">
                  <span>Dr. Pritilata Rout (MD Pathology)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link href="/dr-ajitha-pillai" className="flex items-center justify-between p-2.5 rounded-xl hover:bg-sky-50 text-slate-700 hover:text-[#2563eb] transition-colors">
                  <span>Dr. Ajitha Pillai (MD Microbiology)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link href="/dr-naveen-kumar-n" className="flex items-center justify-between p-2.5 rounded-xl hover:bg-sky-50 text-slate-700 hover:text-[#2563eb] transition-colors">
                  <span>Dr. Naveen Kumar N (DNB Pathology)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

          </div>

        </div>
      </section>
    </div>
  );
}
