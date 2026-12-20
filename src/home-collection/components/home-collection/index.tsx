import Link from 'next/link';
import { SITE } from '../../data/site';
import { TESTS, type LabTest } from '../../data/tests';
import type { Locality } from '../../data/localities';
import type { Faq } from '../../lib/faqs';
import { priceText, inr, tatText, reportsByText } from '../../lib/format';
import { routes } from '../../lib/routes';
import './home-collection.css';

const hc = SITE.homeCollection;

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="hc-crumbs">
      {items.map((it, i) => (
        <span key={it.path}>
          {i < items.length - 1 ? <Link href={it.path}>{it.name}</Link> : <span aria-current="page">{it.name}</span>}
          {i < items.length - 1 && ' › '}
        </span>
      ))}
    </nav>
  );
}

/** Hero: H1 + the answer sentence AI assistants lift + slot badge + CTAs. */
export function Hero({ h1, answer, kannada }: { h1: string; answer: string; kannada?: string }) {
  const wa = SITE.whatsapp ? `https://wa.me/${SITE.whatsapp.replace(/\D/g, '')}` : null;
  return (
    <header className="hc-hero">
      <h1>{h1}</h1>
      <p className="hc-answer">{answer}</p>
      {kannada && <p className="hc-kn" lang="kn">{kannada}</p>}
      <ul className="hc-badges">
        <li><strong>{hc.label}</strong> home collection</li>
        <li>Earliest slot <strong>{hc.earliestSlot}</strong> for fasting tests</li>
        <li><strong>Free</strong> above {inr(hc.freeAbove)}</li>
        <li>{SITE.accreditation}</li>
        {hc.arrivalPromise && <li><strong>{hc.arrivalPromise}</strong></li>}
      </ul>
      <div className="hc-ctas">
        <Link className="hc-btn hc-btn-primary" href={SITE.bookingUrl}>Book home collection</Link>
        {wa && <a className="hc-btn" href={wa}>Book on WhatsApp</a>}
        {SITE.phone && <a className="hc-btn" href={`tel:${SITE.phone}`}>Call {SITE.phone}</a>}
      </div>
    </header>
  );
}

/** Speed and early-morning slots, made concrete. */
export function SlotStrip({ place }: { place: string }) {
  const slots = [
    { t: '6 AM – 8 AM', d: 'Best for fasting tests: sugar, lipid, full body checkup. Give the sample before breakfast or work.' },
    { t: '8 AM – 12 PM', d: 'Thyroid, iron and most routine tests. Ideal for elderly parents after morning medicines (ask your doctor).' },
    { t: '12 PM – 5 PM', d: 'Non-fasting tests: CBC, HbA1c, vitamin D, B12, CRP, dengue.' },
    { t: '5 PM – 9 PM', d: 'After-office slots for non-fasting tests.' },
  ];
  return (
    <section className="hc-section" aria-labelledby="slots">
      <h2 id="slots">Home collection slots in {place}: 6 AM to 9 PM, every day</h2>
      <ol className="hc-slots">
        {slots.map((s) => (
          <li key={s.t}><span className="hc-slot-time">{s.t}</span><span>{s.d}</span></li>
        ))}
      </ol>
      <p className="hc-note">Reports: {tatText()}. Sent by {reportsByText()}.</p>
    </section>
  );
}

/** Price table: the block competitors win "price in <area>" with. */
export function PriceTable({ tests, locality, heading }: { tests: LabTest[]; locality?: Locality; heading: string }) {
  return (
    <section className="hc-section" aria-labelledby="prices">
      <h2 id="prices">{heading}</h2>
      <table className="hc-table">
        <thead>
          <tr><th scope="col">Test / package</th><th scope="col">Price</th><th scope="col">Fasting</th><th scope="col">Report</th></tr>
        </thead>
        <tbody>
          {tests.map((t) => (
            <tr key={t.slug}>
              <th scope="row">
                <Link href={locality ? routes.testLocality(locality.slug, t.slug) : routes.testCity(t.slug)}>{t.name}</Link>
              </th>
              <td>{t.mrp && t.price ? <><s>{inr(t.mrp)}</s> </> : null}{priceText(t)}</td>
              <td>{t.fasting}</td>
              <td>{tatText(t)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hc-note">Prices include home sample collection on orders above {inr(hc.freeAbove)}.</p>
    </section>
  );
}

export function TestSummary({ t, place }: { t: LabTest; place: string }) {
  return (
    <section className="hc-section hc-card" aria-labelledby="summary">
      <h2 id="summary">{t.name} at home in {place}: at a glance</h2>
      <dl className="hc-dl">
        <dt>Price</dt><dd>{t.mrp && t.price ? <><s>{inr(t.mrp)}</s> </> : null}<strong>{priceText(t)}</strong></dd>
        <dt>Home collection</dt><dd>{hc.label}, earliest {hc.earliestSlot}</dd>
        <dt>Sample</dt><dd>{t.sample}</dd>
        <dt>Fasting</dt><dd>{t.fasting}</dd>
        <dt>Report</dt><dd>{tatText(t)}, by {reportsByText()}</dd>
        {t.parameters && <><dt>Parameters</dt><dd>{t.parameters}</dd></>}
        <dt>Also called</dt><dd>{t.aka.join(', ')}</dd>
      </dl>
      <p>{t.checks}</p>
      <h3>Who should take it</h3>
      <ul>{t.whoFor.map((w) => <li key={w}>{w}</li>)}</ul>
      {t.includes && t.includes.length > 0 && (<><h3>What is included</h3><ul>{t.includes.map((w) => <li key={w}>{w}</li>)}</ul></>)}
    </section>
  );
}

export function PrepList({ t }: { t: LabTest }) {
  return (
    <section className="hc-section" aria-labelledby="prep">
      <h2 id="prep">How to prepare for the {t.searchName} at home</h2>
      <ol>{t.prep.map((p) => <li key={p}>{p}</li>)}</ol>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section className="hc-section" aria-labelledby="how">
      <h2 id="how">How home sample collection works</h2>
      <ol className="hc-steps">
        <li><strong>Book</strong> online or on WhatsApp and choose a slot between 6 AM and 9 PM.</li>
        <li><strong>Phlebotomist visits</strong> your home at that time with sealed, single-use kits and labels tubes in front of you.</li>
        <li><strong>Tested at QXL's NABL lab</strong> on Roche Cobas and Sysmex analysers - our own lab, not a third party.</li>
        <li><strong>Report</strong> reaches you by {reportsByText()}.</li>
      </ol>
    </section>
  );
}

export function Trust() {
  return (
    <section className="hc-section hc-trust" aria-labelledby="trust">
      <h2 id="trust">Why families choose QXL for home blood tests</h2>
      <ul>
        {SITE.labs.map((l) => (
          <li key={l.id}><strong>{l.name}</strong> - NABL certificate {l.nabl}; walk-in {l.walkIn}</li>
        ))}
        <li>{SITE.platform}</li>
        <li>Medical content reviewed and approved by {SITE.reviewedBy}. Last reviewed {SITE.lastReviewedLabel}.</li>
      </ul>
    </section>
  );
}

export function FaqBlock({ faqs, heading = 'Frequently asked questions' }: { faqs: Faq[]; heading?: string }) {
  return (
    <section className="hc-section" aria-labelledby="faq">
      <h2 id="faq">{heading}</h2>
      {faqs.map((f) => (
        <details key={f.q} className="hc-faq">
          <summary><h3>{f.q}</h3></summary>
          <p>{f.a}</p>
        </details>
      ))}
    </section>
  );
}

export function AreaLinks({ heading, areas, testSlug }: { heading: string; areas: Locality[]; testSlug?: string }) {
  return (
    <section className="hc-section" aria-labelledby="areas">
      <h2 id="areas">{heading}</h2>
      <ul className="hc-chips">
        {areas.map((a) => (
          <li key={a.slug}>
            {a.type === 'area'
              ? <Link href={testSlug ? routes.testLocality(a.slug, testSlug) : routes.locality(a.slug)}>{a.name}</Link>
              : <span>{a.name}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TestLinks({ heading, locality }: { heading: string; locality?: Locality }) {
  return (
    <section className="hc-section" aria-labelledby="tests">
      <h2 id="tests">{heading}</h2>
      <ul className="hc-chips">
        {TESTS.map((t) => (
          <li key={t.slug}><Link href={locality ? routes.testLocality(locality.slug, t.slug) : routes.testCity(t.slug)}>{t.searchName} {locality ? `in ${locality.name}` : 'price in Bangalore'}</Link></li>
        ))}
      </ul>
    </section>
  );
}

export function SafetyNote() {
  return (
    <p className="hc-safety">
      Home collection is for routine and planned tests. For chest pain, breathlessness, fainting, heavy bleeding or a
      very high fever in a child or elderly person, go to the nearest hospital emergency or call 108.
    </p>
  );
}
