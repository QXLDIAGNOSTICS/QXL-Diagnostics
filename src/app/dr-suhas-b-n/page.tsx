import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, GraduationCap, CheckCircle2, Phone, Mail, ArrowRight, Building2, Microscope } from 'lucide-react';
import { SITE_URL, PHONE_DISPLAY, EMAIL } from '@/lib/businessInfo';

export const metadata: Metadata = {
  title: 'Dr. Suhas B N (MD Pathology) | Consultant Pathologist — QXL Diagnostics',
  description:
    'Dr. Suhas B N, MD (Pathology), Consultant Pathologist at QXL Diagnostics Bengaluru. Oversees clinical pathology (urine, stool, semen, faecal calprotectin, body fluids) and cytology (Pap smear/LBC, FNAC).',
  alternates: { canonical: `${SITE_URL}/dr-suhas-b-n` },
  openGraph: {
    title: 'Dr. Suhas B N (MD Pathology) — Consultant Pathologist, QXL Diagnostics',
    description:
      'Consultant Pathologist overseeing clinical pathology and cytology at QXL Diagnostics Super Speciality Lab, Bengaluru.',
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
    jobTitle: 'Consultant Pathologist',
    medicalSpecialty: ['Pathology', 'Clinical Pathology', 'Cytopathology'],
    description:
      'Dr. Suhas B N, MD (Pathology), is a Consultant Pathologist at QXL Diagnostics Super Speciality Lab in Bengaluru, overseeing clinical pathology and cytology.',
    worksFor: {
      '@type': 'DiagnosticLab',
      name: 'QXL Diagnostics Super Speciality Lab',
      url: SITE_URL,
    },
    hasCredential: [
      {
        '@type': 'EducationalOccupationalCredential',
        name: 'MD (Pathology)',
        credentialCategory: 'Medical Doctorate',
      },
    ],
    knowsAbout: [
      'Clinical Pathology (Urine, Stool, Semen, Faecal Calprotectin, Body Fluids)',
      'Cytopathology (Pap Smear / LBC, FNAC, Fluid Cytology)',
      'Diagnostic Laboratory Quality Assurance',
    ],
    url: `${SITE_URL}/dr-suhas-b-n`,
  };

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(physicianSchema).replace(/</g, '\\u003c') }}
      />

      <section className="bg-gradient-to-br from-[#0d2e42] via-[#164263] to-[#0f2d5e] text-white py-14 border-b border-sky-900">
        <div className="max-w-[1260px] mx-auto px-4">
          <div className="space-y-4 text-center md:text-left">
            <span className="inline-block bg-[#2563EB] text-white text-[11px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-md">
              Consultant Pathologist
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
              Dr. Suhas B N
            </h1>
            <p className="text-sky-100 font-extrabold text-base sm:text-lg md:text-xl">
              MD (Pathology) · Clinical Pathology &amp; Cytology
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs sm:text-sm text-white font-bold pt-2">
              <span className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 shadow-sm">
                <Microscope className="w-4 h-4 text-sky-300 shrink-0" /> Clinical Pathology &amp; Cytology
              </span>
              <span className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 shadow-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" /> QXL Medical Review Panel
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="max-w-[1260px] mx-auto px-4 grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-xs space-y-4">
              <h2 className="text-xl font-extrabold text-[#0f2d5e] border-b border-gray-100 pb-3">
                Clinical Role &amp; Signatory Authority
              </h2>
              <p className="text-slate-600 text-sm leading-relaxed">
                Dr. Suhas B N, MD (Pathology), serves as Consultant Pathologist at QXL Diagnostics Super Speciality Lab in Bengaluru. He oversees clinical pathology investigations—including urine, stool, semen, faecal calprotectin, and body fluid analyses—as well as cytopathology evaluations such as liquid-based cytology (LBC / Pap smear), fine-needle aspiration cytology (FNAC), and fluid cytology.
              </p>
              <ul className="space-y-2 text-sm text-slate-700 pt-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Clinical Pathology:</strong> Urine routine &amp; microscopy, stool examination, semen analysis, faecal calprotectin, body fluids</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Cytology:</strong> Pap smear / LBC, FNAC, fluid cytology</span>
                </li>
                <li className="flex items-start gap-2">
                  <GraduationCap className="w-4 h-4 text-[#2563eb] shrink-0 mt-0.5" />
                  <span><strong>Qualification:</strong> MD (Pathology)</span>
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

