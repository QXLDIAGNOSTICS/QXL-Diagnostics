/**
 * Test-page aliases are handled by src/config/redirects.json; this list covers everything else.
 * Paths that must never appear in XML sitemaps because they redirect to another
 * canonical URL (next.config.ts / proxy) or have no rendered page (404).
 * Found by crawling every sitemap entry against a production build (25 Nov 2026).
 * Re-run the crawl after adding routes or redirects and keep this list current.
 */
export const NON_CANONICAL_SITEMAP_PATHS = new Set<string>([
  // Redirect to a canonical equivalent
  "/home-collection", // -> /home-blood-collection-bangalore
  "/b2b-reference-lab", // -> /for-hospitals
  "/apob-test-bangalore", // -> /apob-test
  "/apob", // -> /apob-test
  "/complete-blood-count", // -> /cbc-test-bangalore
  "/corporate", // -> /corporate-health-packages
  // No page renders (404)
  "/ferritin",
  "/annual-health-checkup",
  "/comprehensive-health-checkup",
  "/executive-health-checkup",
  "/senior-citizen-health-checkup",
  "/diabetes-health-checkup",
  "/heart-health-checkup",
  "/womens-health-checkup",
  "/mens-health-checkup",
  "/super-speciality-reference-lab-bengaluru",
  "/b2b-reference-laboratory-bengaluru",
]);

export function isSitemapEligible(path: string): boolean {
  return !NON_CANONICAL_SITEMAP_PATHS.has(path);
}
