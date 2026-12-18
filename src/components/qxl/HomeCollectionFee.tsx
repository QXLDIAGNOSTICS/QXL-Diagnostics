/**
 * Home-collection price label. Collection is free above a minimum order value
 * (facts.homeCollection.freeAboveInr), so "FREE" is shown only when the order qualifies;
 * otherwise the rule is shown. Pass orderValueInr wherever the order total is known.
 */
import { facts } from '../../lib/qxl/facts';

const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export interface HomeCollectionFeeProps {
  /** Shows "*" instead of the condition; print <HomeCollectionFeeFootnote /> once on the page. */
  compact?: boolean;
  /** Order or test value in rupees, when known (a test page's price, the cart total). */
  orderValueInr?: number;
}

export function HomeCollectionFee({ compact = false, orderValueInr }: HomeCollectionFeeProps) {
  const hc = facts.homeCollection;
  const min = hc.freeAboveInr;
  let label: string;
  let note = '';
  if (hc.fee !== 0) {
    label = inr(hc.fee);
  } else if (min === undefined) {
    label = 'FREE';
    note = compact ? '*' : ` (${lowerFirst(hc.freeCondition)})`;
  } else if (orderValueInr === undefined) {
    label = `FREE above ${inr(min)}`;
    note = compact ? '*' : hc.chargeInr ? `, anywhere in Bengaluru (${inr(hc.chargeInr)} on smaller orders)` : ', anywhere in Bengaluru';
  } else if (orderValueInr > min) {
    label = 'FREE';
    note = compact ? '*' : '';
  } else {
    label = `Free above ${inr(min)}`;
    note = compact
      ? '*'
      : hc.chargeInr
        ? `. A ${inr(hc.chargeInr)} collection charge applies to this order`
        : '. A collection charge applies to this order and is shown before you confirm';
  }
  return (
    <span className="qxl-fee">
      <span className="qxl-fee__label">Home collection: </span>
      <strong>{label}</strong>
      {note ? <span className="qxl-fee__condition">{note}</span> : null}
    </span>
  );
}

/** Footnote to print once on the page when HomeCollectionFee is used with compact. */
export function HomeCollectionFeeFootnote() {
  const { freeAboveInr: min, chargeInr } = facts.homeCollection;
  const extra =
    min === undefined ? '' : chargeInr ? ` Orders of ${inr(min)} or less carry a ${inr(chargeInr)} collection charge.` : ` Smaller orders carry a collection charge, shown before you confirm.`;
  return (
    <p className="qxl-fee__footnote">
      * {facts.homeCollection.freeCondition}.{extra}
    </p>
  );
}
