/**
 * components/TestClinicalGuide.tsx  (server component)
 * The body of every test page. Beats Metropolis-style test pages on assay-specific guidance,
 * facility + accreditation scope, and named medical review. Renders from LabTestRecord only.
 *
 * Page order (keep it): H1 -> answer block -> at-a-glance table -> PriceBox -> clinical guidance
 * -> for doctors -> FAQs (visible, page-specific) -> references -> reviewer line.
 */
import Link from "next/link";
import { accreditationStatement, type LabTestRecord } from "@/lib/test-catalogue";
import { References } from "./References";

export function TestClinicalGuide({ t }: { t: LabTestRecord }) {
  return (
    <article>
      <h1>{t.name} in Bangalore</h1>

      {/* Answer-first block: AI engines and featured snippets lift this paragraph. 40-60 words. */}
      <p className="answer-block">{t.answerBlock}</p>

      <table className="at-a-glance">
        <caption>At a glance</caption>
        <tbody>
          <tr><th scope="row">Price</th><td>₹{t.priceInr.toLocaleString("en-IN")}{t.homeCollectionFeeInr === 0 ? ", home collection free" : ` + ₹${t.homeCollectionFeeInr} home collection`}</td></tr>
          <tr><th scope="row">Report</th><td>About {t.reportHours} hours after the sample reaches the lab</td></tr>
          <tr><th scope="row">Sample</th><td>{t.sample.type}, {t.sample.container}, {t.sample.volume}</td></tr>
          <tr><th scope="row">Fasting</th><td>{t.fasting}</td></tr>
          <tr><th scope="row">Method</th><td>{t.method} on {t.analyser}</td></tr>
          <tr><th scope="row">Where it is tested</th><td>{accreditationStatement(t)}</td></tr>
          <tr><th scope="row">Reference interval</th><td>{t.referenceIntervalSource}</td></tr>
        </tbody>
      </table>

      <section>
        <h2>When doctors order this test</h2>
        <ul>{t.whenToOrder.map((w) => <li key={w}>{w}</li>)}</ul>
      </section>

      {t.interferences.length > 0 && (
        <section>
          <h2>What can affect the result</h2>
          <ul>{t.interferences.map((w) => <li key={w}>{w}</li>)}</ul>
        </section>
      )}

      {(t.reflexTesting || t.clinicianNote) && (
        <section>
          <h2>For referring doctors</h2>
          {t.clinicianNote && <p>{t.clinicianNote}</p>}
          {t.reflexTesting && <p><strong>Reflex testing:</strong> {t.reflexTesting}</p>}
          <p>Sample stability: {t.sample.stability}. <Link href="/for-doctors">Referral, pickup and pathologist consults</Link>.</p>
        </section>
      )}

      <References items={t.references} />

      <p className="reviewed-by">
        Medically reviewed by <Link href={t.reviewedBy.path}>{t.reviewedBy.name}</Link>, {t.reviewedBy.credentials}.
        Last reviewed <time dateTime={t.lastReviewed}>{new Date(t.lastReviewed).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</time>.
      </p>
    </article>
  );
}
