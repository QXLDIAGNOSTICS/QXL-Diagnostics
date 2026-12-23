import { BreadcrumbLd } from "@/components/qxl/BreadcrumbLd";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";
import Link from "next/link";

// Audit A06 (19 Dec 2026): /refund-policy and /cancellation-policy returned 404 while the site takes
// online payments. This page restates the approved cancellation, refund and grievance terms from
// /payment-terms (Sections 6, 7, 8, 10 and 16, effective 22 July 2026) word for word, so patients and
// payment gateways find them at the URL they expect. Do not add new values here: change
// /payment-terms first (legal sign-off), then mirror the change on this page.

const URL = "https://qxldiagnostics.com/refund-and-cancellation-policy";
const TITLE = "Refund & Cancellation Policy | QXL Diagnostics";
const DESCRIPTION =
  "When a QXL Diagnostics booking can be cancelled or refunded, how to request a refund, how long it takes, and how to reach the grievance officer.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { images: [DEFAULT_OG_IMAGE], title: TITLE, description: DESCRIPTION, url: URL, siteName: "QXL Diagnostics", locale: "en_IN", type: "website" },
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-lg font-extrabold text-[#0f2d5e] mb-3 pb-2 border-b border-blue-100">{title}</h2>
      <div className="space-y-3 text-slate-700 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

const link = "text-[#2563eb] hover:underline font-bold";

export default function RefundAndCancellationPolicyPage() {
  return (
    <main id="main" className="min-h-screen bg-[#f8faff] py-10 px-4">
      <BreadcrumbLd path="/refund-and-cancellation-policy" name="Refund & Cancellation Policy" />
      <article className="max-w-3xl mx-auto bg-white rounded-3xl border border-blue-100 p-6 md:p-10">
        <h1 className="text-2xl md:text-3xl font-black text-[#0f2d5e] mb-2">Refund &amp; Cancellation Policy</h1>
        <p className="text-xs text-slate-500 mb-6">
          Part of the <Link href="/payment-terms" className={link}>Online Payment Terms</Link> (effective 22 July 2026) of
          QXL Diagnostics, a brand of Qualitify Healthtech Private Limited (CIN U85320KA2020PTC140145). If this summary and
          the Payment Terms ever differ, the Payment Terms apply.
        </p>

        <Section title="When you can cancel and get a refund">
          <p>A full or proportionate refund may be approved where:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>QXL receives a duplicate payment for the same booking;</li>
            <li>QXL is unable to provide the paid service;</li>
            <li>you cancel before phlebotomist dispatch, sample collection, testing or procurement of a booking-specific reagent/outsourced test, as applicable;</li>
            <li>QXL collects an incorrect or excess amount; or</li>
            <li>a refund is otherwise required by law.</li>
          </ul>
          <p>
            A refund may be declined or proportionately reduced where a legitimate, disclosed cost has already been incurred,
            including completed home-collection attendance, valid sample collection, commenced testing, completed reporting or
            procurement of a booking-specific reagent or outsourced test.
          </p>
          <p>
            No-refund restrictions will not apply where non-performance, recollection, incorrect testing, material delay, sample
            loss or mishandling is attributable to QXL, or where a refund is required by law. The basis and calculation of any
            deduction will be communicated to you.
          </p>
        </Section>

        <Section title="Failed, pending and duplicate payments">
          <p>
            If your account is debited but the transaction is shown as failed or pending, please check its status before paying
            again and keep the transaction ID, date, amount and bank reference. Reversal of failed transactions follows the
            relevant payment system and RBI-prescribed timelines.
          </p>
          <p>
            QXL will request a fresh payment only after checking gateway records and warning you about possible duplication. If
            QXL receives both payments for the same booking, the verified duplicate amount is refunded.
          </p>
        </Section>

        <Section title="Recollection">
          <p>
            QXL may postpone testing or request recollection where a sample is unsuitable, insufficient, haemolysed, contaminated
            or otherwise fails documented acceptance criteria. No additional fee is charged where recollection is required because
            of QXL&apos;s collection, handling or processing error.
          </p>
        </Section>

        <Section title="How to request a refund">
          <p>
            Email <a href="mailto:accounts@qxldiagnostics.com" className={link}>accounts@qxldiagnostics.com</a> with the patient
            name, booking number, transaction ID/UTR, payment date, amount and reason. Never send an OTP, PIN, CVV, password or
            complete card number. QXL will never ask for these, including for a refund.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Acknowledgement of a complete request: within 48 hours.</li>
            <li>Decision: ordinarily within seven working days.</li>
            <li>An approved refund is ordinarily initiated within seven working days after approval.</li>
          </ul>
          <p>
            Your bank or payment provider may need extra time to show the credit. Refunds normally go back to the original payment
            method; another account is used only where technically necessary and after identity and ownership checks. No amount is
            deducted from an approved refund unless the charge was disclosed before payment, relates to a service or cost already
            incurred, and is legally permissible.
          </p>
        </Section>

        <Section title="Grievance officer">
          <p>
            Ms. Meghana Bhat, Grievance Redressal Officer, Finance &amp; Accounts, Qualitify Healthtech Private Limited, 3rd Floor,
            SLN Complex, Mysore Road, Kengeri, Bengaluru 560060. Email{" "}
            <a href="mailto:accounts@qxldiagnostics.com" className={link}>accounts@qxldiagnostics.com</a>, phone{" "}
            <a href="tel:+919964639639" className={link}>+91 9964 639 639</a>.
          </p>
          <p>
            Acknowledgement within 48 hours; refund decisions within seven working days; other grievances resolved ordinarily within
            30 days. If a complaint remains unresolved, you may approach the National Consumer Helpline (1915 or{" "}
            <a href="https://consumerhelpline.gov.in" target="_blank" rel="noreferrer" className={link}>consumerhelpline.gov.in</a>),
            the competent Consumer Disputes Redressal Commission, or the relevant regulated payment entity.
          </p>
        </Section>

        <p className="text-xs text-slate-500">
          Related: <Link href="/payment-terms" className={link}>Online Payment Terms</Link> ·{" "}
          <Link href="/terms" className={link}>Terms of Use</Link> ·{" "}
          <Link href="/privacy-policy" className={link}>Privacy Policy</Link>
        </p>
      </article>
    </main>
  );
}
