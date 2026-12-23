import { MASTER_CATALOGUE, type MasterCatalogEntry } from "@/lib/masterCatalogue";
import { formatINR } from "@/lib/formatINR";

/** Prices quoted in page copy come from the catalogue, so copy and cart cannot disagree (audit A02). */
export function catalogueItem(id: string): MasterCatalogEntry {
  const item = MASTER_CATALOGUE.find((m) => m.id === id);
  if (!item) throw new Error(`Unknown catalogue id: ${id}`);
  return item;
}

/** For example "₹425 (MRP ₹780)". */
export function priceWithMrp(id: string): string {
  const { price, mrp } = catalogueItem(id);
  return mrp > price ? `${formatINR(price)} (MRP ${formatINR(mrp)})` : formatINR(price);
}
