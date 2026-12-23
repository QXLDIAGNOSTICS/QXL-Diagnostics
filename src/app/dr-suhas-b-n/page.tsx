import { BreadcrumbLd } from "@/components/qxl/BreadcrumbLd";
import { fitTitle } from "@/lib/seo/title";
import { fitDescription } from "@/lib/seo/description";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ShieldCheck, GraduationCap, CheckCircle2, Phone, Mail, ArrowRight, Building2, Microscope, Briefcase, Trophy } from 'lucide-react';
import { SITE_URL, PHONE_DISPLAY, EMAIL } from '@/lib/businessInfo';

export const metadata: Metadata = {
  title: fitTitle('Dr. Suhas B N, MBBS, MD (Pathology) | Junior Consultant – Pathology — QXL Diagnostics'),
  description:
    'Dr. Suhas B N, Junior Consultant – Pathology (MBBS, MD Pathology, KMC Reg. No. 138123) at QXL Diagnostics Super Speciality Lab, Bengaluru.',
  alternates: { canonical: `${SITE_URL}/dr-suhas-b-n` },
  openGraph: { images: [DEFAULT_OG_IMAGE],
    title: fitTitle('Dr. Suhas B N, MBBS, MD (Pathology) — Junior Consultant – Pathology, QXL Diagnostics'),
    description:
      fitDescription('Pathologist trained in anatomic pathology, cytopathology, hematopathology, clinical pathology and immunohistochemistry at QXL Diagnostics Super Speciality Lab, Bengaluru.'),
    url: `${SITE_URL}/dr-suhas-b-n`,
    type: 'profile',
  },
};

export default function DrSuhasBNPage() {
  const physicianSchema = {
    '@context': 'https://schema.org',
    '@type': 'Physician',
    '@id': `${SITE_URL}/dr-suhas-b-n#person`,
    name: 'Dr. Suhas B N',
    jobTitle: 'Junior Consultant – Pathology',
    image: `${SITE_URL}/images/doctors/dr-suhas-bn.jpg`,
    medicalSpecialty: ['Pathology', 'Anatomic Pathology', 'Cytopathology', 'Hematopathology', 'Clinical Pathology'],
    description:
      'Pathologist trained in anatomic pathology, cytopathology, hematopathology, clinical pathology and immunohistochemistry, with a focus on accurate, timely and evidence-based reporting.',
    worksFor: {
      '@type': 'DiagnosticLab',
      name: 'QXL Diagnostics Super Speciality Lab',
      url: SITE_URL,
    },
    hasCredential: [
      {
        '@type': 'EducationalOccupationalCredential',
        name: 'MBBS, MD (Pathology)',
        credentialCategory: 'Medical Doctorate',
      },
      {
        '@type': 'EducationalOccupationalCredential',
        name: 'Karnataka Medical Council Reg. No. 138123',
        credentialCategory: 'Medical Registration',
      },
    ],
    knowsAbout: [
      'Histopathology & Grossing',
      'CAP-aligned Reporting',
      'Cytopathology',
      'Hematology & Hemato-oncology',
      'Clinical Pathology',
      'Immunohistochemistry (IHC)',
      'Laboratory Quality Control',
    ],
    knowsLanguage: ['English', 'Kannada', 'Telugu'],
    url: `${SITE_URL}/dr-suhas-b-n`,
  };

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-20">
      <BreadcrumbLd path="/dr-suhas-b-n" name="Dr. Suhas B N" parents={[{ name: "Our Doctors", path: "/team" }]} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(physicianSchema).replace(/</g, '\\u003c') }}
      />

      <section className="bg-gradient-to-br from-[#0d2e42] via-[#164263] to-[#0f2d5e] text-white py-14 border-b border-sky-900">
        <div className="max-w-[1260px] mx-auto px-4 flex flex-col md:flex-row items-center gap-8">
          <div className="shrink-0 flex flex-col items-center">
            <div className="relative w-44 h-52 sm:w-48 sm:h-56 rounded-2xl overflow-hidden border-2 border-white/25 shadow-xl bg-white">
              <Image
                src="/images/doctors/dr-suhas-bn.jpg"
                alt="Dr. Suhas B N, Pathologist at QXL Diagnostics Super Speciality Lab, Bengaluru"
                fill
                sizes="192px"
                className="object-cover object-top"
                priority
              />
            </div>
            <span className="mt-2.5 text-xs text-sky-200 font-semibold">
              Karnataka Medical Council Reg. No. 138123
            </span>
          </div>

          <div className="space-y-4 text-center md:text-left">
            <span className="inline-block bg-[#2563EB] text-white text-[11px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-md">
              Junior Consultant – Pathology
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
              Dr. Suhas B N
            </h1>
            <p className="text-sky-100 font-extrabold text-base sm:text-lg md:text-xl">
              MBBS, MD (PATHOLOGY)
            </p>
            <p className="text-sky-100/90 text-sm sm:text-base max-w-2xl leading-relaxed">
              Pathologist trained in anatomic pathology, cytopathology, hematopathology, clinical pathology and immunohistochemistry, with a focus on accurate, timely and evidence-based reporting.
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs sm:text-sm text-white font-bold pt-1">
              <span className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 shadow-sm">
                <Microscope className="w-4 h-4 text-sky-300 shrink-0" /> Histopathology, Cytology &amp; Hematology
              </span>
              <span className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 shadow-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" /> KMC Reg. No. 138123
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="max-w-[1260px] mx-auto px-4 grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
              <h2 className="text-xl font-extrabold text-[#0f2d5e] border-b border-gray-100 pb-3 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#2563eb]" /> Experience
              </h2>
              <ul className="space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Junior Consultant, QXL Diagnostics – present</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Junior Resident cum Tutor, Ramaiah Medical College, Bengaluru (2023–2026)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Medical Officer, PHC Thondagere &amp; PHC Banasandra, Tumakuru District (2023)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Tutor, Sri Siddhartha Medical College, Tumakuru (2021)</span>
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
              <h2 className="text-xl font-extrabold text-[#0f2d5e] border-b border-gray-100 pb-3">
                Expertise &amp; Contribution to QXL
              </h2>
              <div className="flex flex-wrap gap-2">
                {[
                  "Histopathology & Grossing",
                  "CAP-aligned Reporting",
                  "Cytopathology",
                  "Hematology & Hemato-oncology",
                  "Clinical Pathology",
                  "Immunohistochemistry (IHC)",
                  "Laboratory Quality Control",
                ].map((tag) => (
                  <span key={tag} className="bg-sky-50 text-[#0f2d5e] border border-sky-200/80 text-xs font-bold px-3.5 py-1.5 rounded-full">
                    {tag}
                  </span>
                ))}
              </div>
              <p className="text-slate-600 text-sm leading-relaxed pt-2">
                Reports histopathology, cytology, hematology and clinical pathology cases at QXL, supports quality control across these sections, and explains lab tests to patients through QXL&apos;s health-education videos. Consults in English, Kannada and Telugu.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
              <h2 className="text-xl font-extrabold text-[#0f2d5e] border-b border-gray-100 pb-3 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#2563eb]" /> Achievements
              </h2>
              <ul className="space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <GraduationCap className="w-4 h-4 text-[#2563eb] shrink-0 mt-0.5" />
                  <span>Oral paper, COMPOST 2025 – IMA AMS Karnataka State Conference (lung core-biopsy lesions)</span>
                </li>
                <li className="flex items-start gap-2">
                  <GraduationCap className="w-4 h-4 text-[#2563eb] shrink-0 mt-0.5" />
                  <span>Poster, 90th MEDICON 2024 – IMA Karnataka State Conference (atypical Wilms tumour)</span>
                </li>
                <li className="flex items-start gap-2">
                  <GraduationCap className="w-4 h-4 text-[#2563eb] shrink-0 mt-0.5" />
                  <span>Neuropathology Training Programme, NIMHANS, Bengaluru (2025)</span>
                </li>
                <li className="flex items-start gap-2">
                  <GraduationCap className="w-4 h-4 text-[#2563eb] shrink-0 mt-0.5" />
                  <span>Life Member, KCIAPM (No. L-3047)</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs space-y-4">
              <h3 className="text-base font-extrabold text-[#0f2d5e]">Consultant Contact</h3>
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
            </div>

            <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs space-y-3">
              <h3 className="text-sm font-extrabold text-[#0f2d5e]">QXL Consultant Team</h3>
              <div className="space-y-2 text-xs font-semibold">
                <Link href="/dr-shantakumar-muruda" className="flex items-center justify-between p-2.5 rounded-xl hover:bg-sky-50 text-slate-700 hover:text-[#2563eb] transition-colors">
                  <span>Dr. Shantakumar Muruda (MD Biochemistry)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link href="/dr-pritilata-rout" className="flex items-center justify-between p-2.5 rounded-xl hover:bg-sky-50 text-slate-700 hover:text-[#2563eb] transition-colors">
                  <span>Dr. Pritilata Rout (MD Pathology)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link href="/dr-ajitha-pillai" className="flex items-center justify-between p-2.5 rounded-xl hover:bg-sky-50 text-slate-700 hover:text-[#2563eb] transition-colors">
                  <span>Dr. Ajitha Pillai (MD Microbiology)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link href="/dr-naveen-kumar-n" className="flex items-center justify-between p-2.5 rounded-xl hover:bg-sky-50 text-slate-700 hover:text-[#2563eb] transition-colors">
                  <span>Dr. Naveen Kumar N (DCP, DNB Pathology)</span>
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

