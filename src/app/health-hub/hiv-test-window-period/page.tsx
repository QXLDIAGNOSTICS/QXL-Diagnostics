import { fitTitle } from "@/lib/seo/title";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ShieldCheck,
  Calendar,
  Clock,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  BookOpen
} from 'lucide-react';
import { SITE_URL, PHONE_DISPLAY, PHONE_E164, WHATSAPP_LINK } from '@/lib/businessInfo';
import HivWindowCalculator from '@/components/sexual-health/HivWindowCalculator';
import PepUrgentBanner from '@/components/sexual-health/PepUrgentBanner';
import SexualHealthNav from '@/components/sexual-health/SexualHealthNav';
import MedicalReviewNotice from '@/components/sexual-health/MedicalReviewNotice';
import { HivTestingSafeguards } from "@/components/qxl/HivTestingSafeguards";
import { META_OVERRIDES } from "@/lib/seo/sexual-health-meta";

export const metadata: Metadata = {
  title: META_OVERRIDES["/health-hub/hiv-test-window-period"].title,
  description: META_OVERRIDES["/health-hub/hiv-test-window-period"].description,
  alternates: {
    canonical: `${SITE_URL}/health-hub/hiv-test-window-period`,
  },
  openGraph: { images: [DEFAULT_OG_IMAGE],
    title: fitTitle("HIV Test Window Period: 14, 28, 45 & 90 Days Explained | QXL Diagnostics"),
    description:
      "When is an HIV test conclusive? Explore the CDC window period milestones with our interactive testing calculator.",
    url: `${SITE_URL}/health-hub/hiv-test-window-period`,
    siteName: "QXL Diagnostics",
    type: "website",
  },
};

export default function HivTestWindowPeriodGuidePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "MedicalWebPage",
        "@id": `${SITE_URL}/health-hub/hiv-test-window-period#webpage`,
        "url": `${SITE_URL}/health-hub/hiv-test-window-period`,
        "name": "HIV Test Window Period Guide: 14, 28, 45 & 90 Days",
        "description": "Evidence-based educational overview of HIV diagnostic window periods, assay generations, and CDC conclusiveness milestones.",
        "publisher": {
          "@type": "DiagnosticLab",
          "name": "QXL Diagnostics",
          "url": SITE_URL
        }
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": SITE_URL },
          { "@type": "ListItem", "position": 2, "name": "Sexual Health Hub", "item": `${SITE_URL}/sexual-health` },
          { "@type": "ListItem", "position": 3, "name": "HIV Test Window Period Guide", "item": `${SITE_URL}/health-hub/hiv-test-window-period` }
        ]
      }
    ]
  };

  const milestones = [
    {
      period: "Within 72 Hours (Days 0–3)",
      title: "Emergency Post-Exposure Prophylaxis (PEP) Window",
      accuracy: "Too early for diagnostic detection",
      details: "If unbarriered sexual contact or a condom tear occurred within the last 72 hours, do not wait for lab test results. Consult an emergency physician immediately to evaluate starting a 28-day antiretroviral PEP regimen, which is most effective when started within 24 hours.",
      action: "Emergency Physician & Baseline Lab Testing",
      badgeColor: "bg-rose-600 text-white"
    },
    {
      period: "Day 10 to 14",
      title: "Earliest Detection with HIV-1 RNA PCR (NAT)",
      accuracy: "High analytical viral RNA sensitivity",
      details: "Nucleic Acid Tests (NAT) directly amplify viral genetic material in plasma. While not routinely used for primary screening due to cost, RNA PCR can detect viral replication earlier than any serologic test.",
      action: "Specialist-directed Acute Retroviral Syndrome Evaluation",
      badgeColor: "bg-sky-600 text-white"
    },
    {
      period: "Day 18 to 28 (2 to 4 Weeks)",
      title: "4th Generation p24 Antigen Peak",
      accuracy: "Early Marker Detection",
      details: "During this window, the viral capsid protein p24 reaches its initial peak concentration in the blood before host antibodies are fully formed. A 4th Generation lab test (ECLIA/CLIA) conducted at 28 days provides valuable early information; testing is completed at the end of the full window period.",
      action: "4th Gen Lab Test (p24 Ag + Ab Duo) [₹945]",
      badgeColor: "bg-blue-600 text-white"
    },
    {
      period: "Day 45 (6 Weeks)",
      title: "End of CDC 18–45-Day Window for Venous Ag/Ab Assays",
      accuracy: "Conclusive for Venous Ag/Ab (Without ARV/PEP)",
      details: "Per CDC guidelines, in the absence of antiretroviral interference (such as PEP or PrEP), a 4th-generation antigen/antibody combo test conducted on a venous blood draw has an established detection window of 18–45 days. If PEP or PrEP was used, follow clinician-guided testing intervals.",
      action: "Standard Venous Ag/Ab Milestone",
      badgeColor: "bg-emerald-600 text-white"
    },
    {
      period: "Day 90 (3 Months)",
      title: "Follow-Up & Extended Window Milestone",
      accuracy: "Comprehensive Clinical Milestone Across Assays",
      details: "At 90 days, standard antibody-based screening tests reach their established clinical baseline. If antiretrovirals (PEP or PrEP) were taken, timing may be extended per clinical guidelines. Note that any reactive screening test requires supplemental differentiation testing.",
      action: "Clinical Follow-Up Milestone",
      badgeColor: "bg-emerald-700 text-white"
    }
  ];

  return (
    <div className="bg-white min-h-screen">
      <script
        id="hiv-window-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <div className="bg-slate-50 border-b border-slate-200 py-3">
        <div className="container mx-auto px-4 max-w-7xl flex items-center text-xs text-slate-500 gap-1.5 flex-wrap">
          <Link href="/" className="hover:text-[#2563eb]">Home</Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <Link href="/sexual-health" className="hover:text-[#2563eb]">Sexual Health Hub</Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="text-slate-800 font-bold">HIV Test Window Period Guide</span>
        </div>
      </div>

      <section className="bg-gradient-to-br from-[#082142] via-[#0c4a6e] to-[#0f2d5e] text-white py-12 lg:py-16">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="max-w-3xl space-y-5">
            <span className="inline-block bg-[#f59e0b] text-slate-950 font-black px-3.5 py-1 rounded-full text-xs uppercase tracking-wider">
              Patient Education &amp; Timeline Calculator
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight">
              HIV Test Window Periods: 14, 28, 45 &amp; 90 Days Explained
            </h1>
            <p className="text-base sm:text-lg text-sky-100/90 leading-relaxed font-medium">
              Understand the science behind diagnostic window periods, how p24 antigen testing shortens detection times, and when your HIV test results become medically conclusive.
            </p>
          </div>
        </div>
      </section>

      <main className="container mx-auto px-4 max-w-7xl py-12 space-y-14">
        <PepUrgentBanner />

        {/* Embedded Interactive Calculator */}
        <section>
          <HivWindowCalculator />
        </section>

        {/* Chronological Milestone Cards */}
        <section className="space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-black uppercase tracking-widest text-[#2563eb]">CDC Testing Timeline</span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0c4a6e]">
              Detailed Breakdown of Testing Milestones Following Exposure
            </h2>
          </div>

          <div className="space-y-4">
            {milestones.map((m, idx) => (
              <div key={idx} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${m.badgeColor}`}>
                    {m.period}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    Accuracy: {m.accuracy}
                  </span>
                </div>
                <h3 className="text-xl font-black text-[#0c4a6e]">
                  {m.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {m.details}
                </p>
                <div className="pt-2 flex items-center justify-between text-xs border-t border-slate-100">
                  <span className="font-bold text-slate-600">Recommended Action:</span>
                  <span className="font-black text-[#2563eb]">{m.action}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <HivTestingSafeguards variant="hiv" />
        <MedicalReviewNotice path="/health-hub/hiv-test-window-period" />
        <SexualHealthNav currentPath="/health-hub/hiv-test-window-period" />
      </main>
    </div>
  );
}

