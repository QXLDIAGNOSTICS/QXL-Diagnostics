import tiers from "@/data/area-tiers.json";

/**
 * Area pages are indexed only where QXL has something local to say (tier 1: a lab, a centre or a
 * collection hub). Tier 2 pages stay live for visitors but are noindex and out of the sitemap.
 * To index one, add real local facts to the page, then set it to 1 in src/data/area-tiers.json.
 */
export function isIndexableArea(slug: string): boolean {
  return (tiers as Record<string, number>)[slug] !== 2;
}
