/**
 * Helpers that give each locality page its own facts (zone, neighbours,
 * spellings, nearest lab) so pages are not identical apart from the name.
 */
import { LOCALITIES, ZONES, type Locality, type Zone } from '../data/localities';
import { hasOwnPage } from './indexing';

export const PAGE_LOCALITIES = LOCALITIES.filter(hasOwnPage);
export const LOCALITY_BY_SLUG = Object.fromEntries(PAGE_LOCALITIES.map((l) => [l.slug, l]));
export const ZONE_BY_ID = Object.fromEntries(ZONES.map((z) => [z.id, z])) as Record<string, Zone>;

/** Same-zone areas, nearest in list order first (the source list is roughly geographic). */
export function neighbours(loc: Locality, n = 10): Locality[] {
  const same = LOCALITIES.filter((l) => l.zone === loc.zone && l.slug !== loc.slug);
  const i = LOCALITIES.findIndex((l) => l.slug === loc.slug);
  return same
    // real areas first, then wards and unconfirmed outskirts
    .map((l) => ({ l, d: Math.abs(LOCALITIES.indexOf(l) - i) + (l.type === 'ward' || l.confirmCoverage ? 1000 : 0) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map((x) => x.l);
}

export function zoneAreas(zoneId: string): Locality[] {
  return LOCALITIES.filter((l) => l.zone === zoneId);
}

export function spellings(loc: Locality): string {
  return loc.aliases.length ? ` (also written ${loc.aliases.join(', ')})` : '';
}
