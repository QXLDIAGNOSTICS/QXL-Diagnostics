/**
 * components/PriceBox.tsx  (server component)
 * Transparent pricing (the Redcliffe gap): one all-in price, what is included, when it was updated.
 * The same numbers feed the Offer in JSON-LD, so search snippets and AI answers quote the right price.
 */
type Props = {
  priceInr: number;
  mrpInr?: number;
  homeCollectionFeeInr: number;
  reportHours: number;
  priceUpdated: string; // YYYY-MM-DD
  includes: string[];   // e.g. ["Doctor-reviewed report", "Free re-draw if sample is rejected"]
  bookHref: string;
};

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function PriceBox(p: Props) {
  const saving = p.mrpInr && p.mrpInr > p.priceInr ? Math.round((1 - p.priceInr / p.mrpInr) * 100) : 0;
  const total = p.priceInr + p.homeCollectionFeeInr;
  return (
    <aside className="price-box" aria-label="Price">
      <p className="price">
        <strong>{inr(total)}</strong> all-inclusive
        {saving > 0 && <> <s>{inr(p.mrpInr!)}</s> <span>{saving}% off MRP</span></>}
      </p>
      <ul>
        <li>{p.homeCollectionFeeInr === 0 ? "Home sample collection: free" : `Home sample collection: ${inr(p.homeCollectionFeeInr)} (included above)`}</li>
        <li>Report in about {p.reportHours} hours</li>
        {p.includes.map((i) => <li key={i}>{i}</li>)}
        <li>No hidden charges. GST included where applicable.</li>
      </ul>
      <p className="price-updated">Price checked <time dateTime={p.priceUpdated}>{p.priceUpdated}</time></p>
      <a className="btn" href={p.bookHref}>Book this test</a>
    </aside>
  );
}
