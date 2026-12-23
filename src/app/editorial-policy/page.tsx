import { BreadcrumbLd } from "@/components/qxl/BreadcrumbLd";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";
import Link from "next/link";
import { APPROVER_ID, DOCTORS, doctor, doctorLine } from "@/lib/qxl/doctors";
import { facts } from "@/lib/qxl/facts";

// AEO/GEO plan (QXL-Website-Transformation-2027/20-AEO-GEO-AIEO): one page explaining how health
// content is written, reviewed and corrected. This text describes the review system the site
// actually runs (src/lib/qxl/review.ts + data/review-register.json). The package draft's open
// values (review interval, correction deadline, price-difference rule) are left out until
// management and the medical team decide them; add them here once approved.

const URL = "https://qxldiagnostics.com/editorial-policy";
const TITLE = "Editorial & Medical Review Policy | QXL Diagnostics";
const DESCRIPTION =
  "How QXL Diagnostics writes, medically reviews, updates and corrects the health information on qxldiagnostics.com, and who is responsible for it.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { images: [DEFAULT_OG_IMAGE], title: TITLE, description: DESCRIPTION, url: URL, siteName: "QXL Diagnostics", locale: "en_IN", type: "website" },
};

const link = "text-[#2563eb] hover:underline font-bold";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-lg font-extrabold text-[#0f2d5e] mb-3 pb-2 border-b border-blue-100">{title}</h2>
      <div className="space-y-3 text-slate-700 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

export default function EditorialPolicyPage() {
  const approver = doctor(APPROVER_ID);
  const team = Object.values(DOCTORS);
  return (
    <main id="main" className="min-h-screen bg-[#f8faff] py-10 px-4">
      <BreadcrumbLd path="/editorial-policy" name="Editorial & Medical Review Policy" />
      <article className="max-w-3xl mx-auto bg-white rounded-3xl border border-blue-100 p-6 md:p-10">
        <h1 className="text-2xl md:text-3xl font-black text-[#0f2d5e] mb-6">Editorial &amp; medical review policy</h1>

        <Section title="Who is responsible">
          <p>
            Health content on qxldiagnostics.com is prepared for patients and assigned to a named QXL doctor in the relevant
            department. Final clinical approval rests with {doctorLine(approver)}.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            {team.map((d) => (
              <li key={d.id}>
                <Link href={d.path} className={link}>{d.name}</Link>, {d.credentials}, {d.role}
              </li>
            ))}
          </ul>
        </Section>

        <Section title="What “medically reviewed” means on our pages">
          <p>
            Every medical page has an assigned reviewer. A page says <strong>“Medically reviewed by”</strong> a doctor, with a
            date, only after that doctor has approved the current content. Until then the page names the doctor as its clinical
            lead and makes no review claim. Draft content is never labelled as reviewed.
          </p>
          <p>When a reviewed page’s medical content changes, it goes back for review and the review date is updated.</p>
        </Section>

        <Section title="What our pages do and do not do">
          <ul className="list-disc pl-5 space-y-1">
            <li>Explain what a test measures, how to prepare and when doctors commonly order it.</li>
            <li>They do not diagnose a condition or recommend treatment. Results should be interpreted by a registered medical practitioner.</li>
            <li>Packages list the tests they include.</li>
            <li>We do not publish fake reviews, invented statistics or false urgency.</li>
            <li>NABL accreditation applies only to the approved scope of each laboratory.</li>
          </ul>
          <p>In an emergency, do not wait for a home test: call 112 or go to the nearest emergency department.</p>
        </Section>

        <Section title="Commercial disclosure">
          <p>
            QXL Diagnostics is a laboratory that sells the tests described on this site, and our doctors work for or with QXL.
            Educational content is kept separate from booking prompts, and we aim to describe tests accurately whether or not you
            book with us.
          </p>
        </Section>

        <Section title="Prices">
          <p>
            Test and package prices are kept in one catalogue that feeds test pages, search, the booking page and checkout. The
            amount charged is calculated by our booking system, not by your browser, and is shown before you pay.
          </p>
        </Section>

        <Section title="Corrections">
          <p>
            To report a clinical or factual error, email <a href={`mailto:${facts.contact.email}`} className={link}>{facts.contact.email}</a>{" "}
            or call <a href={`tel:${facts.contact.phoneE164}`} className={link}>{facts.contact.phoneDisplay}</a>. Confirmed errors
            are corrected and the page’s review date is updated.
          </p>
        </Section>

        <p className="text-xs text-slate-500">
          Related: <Link href="/quality-accreditation" className={link}>Quality &amp; accreditation</Link> ·{" "}
          <Link href="/privacy-policy" className={link}>Privacy Policy</Link> ·{" "}
          <Link href="/terms" className={link}>Terms of Use</Link>
        </p>
      </article>
    </main>
  );
}
