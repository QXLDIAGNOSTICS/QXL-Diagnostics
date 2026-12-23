import type { Locality } from '../data/localities';
import type { LabTest } from '../data/tests';
import { routes } from './routes';

/**
 * Which generated pages Google may index.
 *
 * Why this exists: ~300 localities x ~19 tests = ~5,700 near-identical pages.
 * Google treats mass-produced pages that differ only by place name as
 * "doorway pages" and can demote the whole site. So:
 *   1. Every real locality gets its own indexed hub page (unique content per zone).
 *   2. test x locality pages are indexed only for PRIORITY_LOCALITIES and only
 *      once the test has a price. The rest still render (for users and internal
 *      links) with noindex,follow.
 *   3. Ward names and unconfirmed outskirts are never indexed.
 * Widen PRIORITY_LOCALITIES in batches of ~25 once Search Console shows the
 * first batch indexed and getting impressions.
 */
export const PRIORITY_LOCALITIES = new Set<string>([
  // QXL home turf (Kengeri lab and Yelahanka North Hub catchments)
  'kengeri', 'kengeri-satellite-town', 'rajarajeshwari-nagar', 'nagarbhavi', 'vijayanagar',
  'uttarahalli', 'banashankari', 'basaveshwaranagar', 'rajajinagar', 'malleswaram',
  'yelahanka', 'yelahanka-new-town', 'hebbal', 'sahakar-nagar', 'vidyaranyapura',
  'rt-nagar', 'jakkur', 'thanisandra', 'hennur', 'kalyan-nagar',
  // highest-demand areas competitors target
  'jayanagar', 'jp-nagar', 'btm-layout', 'hsr-layout', 'koramangala',
  'whitefield', 'marathahalli', 'bellandur', 'electronic-city', 'indiranagar',
  'kr-puram', 'mahadevapura', 'sarjapura', 'yeshwanthpur', 'peenya',
  'basavanagudi', 'banaswadi', 'cv-raman-nagar', 'bommanahalli', 'begur',
]);

/** Set true only after the priority batch is indexed and performing. */
export const INDEX_ALL_TEST_LOCALITY_PAGES = false;

/**
 * Areas that already have an indexed page under /locations (src/lib/businessInfo.ts and
 * src/lib/locationsData.ts). The existing page stays the one Google ranks for the area, so the
 * /blood-test-at-home/<area> hub is noindex,follow there and links to it (no keyword cannibalisation,
 * and every existing URL keeps its role, per the KEEP list). Test x area pages are unaffected.
 */
export const EXISTING_LOCATION_PAGE: Record<string, string> = {
  kengeri: '/locations/kengeri-main-lab',
  'rajarajeshwari-nagar': '/locations/rajarajeshwari-nagar',
  nagarbhavi: '/locations/nagarabhavi',
  vijayanagar: '/diagnostic-lab-vijayanagar',
  banashankari: '/locations/banashankari',
  jayanagar: '/locations/jayanagar',
  'jp-nagar': '/locations/jp-nagar',
  whitefield: '/locations/whitefield',
  indiranagar: '/locations/indiranagar',
  domlur: '/locations/domlur',
  yelahanka: '/locations/yelahanka-north-hub',
  vidyaranyapura: '/locations/vidyaranyapura',
  'sanjay-nagar': '/locations/sanjaynagar',
  nayandahalli: '/locations/nayandahalli',
  'chandra-layout': '/locations/chandra-layout',
  kumbalgodu: '/locations/kumbalgodu',
};

/** A real, confirmed service area (ward names and unconfirmed outskirts excluded). */
export function isRealArea(l: Locality): boolean {
  return l.type === 'area' && !l.confirmCoverage;
}

/** The locality hub page may be indexed. */
export function isLocalityIndexable(l: Locality): boolean {
  return isRealArea(l) && !EXISTING_LOCATION_PAGE[l.slug];
}

export function isTestLocalityIndexable(l: Locality, t: LabTest): boolean {
  if (!isRealArea(l) || t.price == null) return false;
  return INDEX_ALL_TEST_LOCALITY_PAGES || PRIORITY_LOCALITIES.has(l.slug);
}

export function isTestCityIndexable(t: LabTest): boolean {
  // A page that redirects to the main test page must not be listed in a sitemap.
  return t.price != null && routes.testCity(t.slug).startsWith('/home-test-price/');
}

/**
 * Every listed place has a page, BBMP ward names included (owner's instruction, 23 Dec 2026).
 * Ward pages stay noindex and out of the sitemap: see isLocalityIndexable.
 */
export function hasOwnPage(_l: Locality): boolean {
  return true;
}
