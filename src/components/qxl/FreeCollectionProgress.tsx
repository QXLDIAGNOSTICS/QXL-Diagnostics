import { formatINR } from "@/lib/formatINR";
import { facts } from "@/lib/qxl/facts";

/** How much more the order needs before home collection becomes free. Values from facts.json. */
export function FreeCollectionProgress({ priceInr }: { priceInr?: number }) {
  const threshold = facts.homeCollection.freeAboveInr;
  if (!priceInr || !threshold || priceInr > threshold) return null;
  const gap = threshold - priceInr;
  const charge = facts.homeCollection.chargeInr;
  return (
    <div className="mb-4 text-xs text-slate-600">
      <label htmlFor="free-collection-progress" className="block mb-1 font-semibold">
        {/* Free only above the threshold, not at it. */}
        {gap > 0 ? `Add tests worth more than ${formatINR(gap)} for free home collection` : "Add any test for free home collection"}
      </label>
      {charge ? (
        <p className="mb-1">
          This test alone, collected at home: <strong>{formatINR(priceInr + charge)}</strong> ({formatINR(priceInr)} + {formatINR(charge)} collection).
        </p>
      ) : null}
      <progress id="free-collection-progress" max={threshold} value={priceInr} className="w-full h-2 accent-emerald-600" />
    </div>
  );
}
