/**
 * Which health packages get their own page at /packages/<slug>, fed by the CMS (admin → Packages).
 *
 * A page goes live only when packageBlockers() is empty: the listed parameters add up to the
 * advertised count, price / sample / fasting / report time are filled in, and a doctor has
 * approved /packages/<slug> in src/data/review-register.json. Until then the URL is a 404, the
 * card on /packages has no link and the sitemap leaves it out.
 * `npm run packages:check` prints what each package still needs.
 */
import type { HealthPackage } from '../api';
import { getParameterCount, getPricing, getTat } from '../packageFacts';
import { isPublicPackage } from '../packageMapper';
import { getReviewRecord, isMedicallyReviewed } from './review';

export const packagePath = (slug: string) => `/packages/${slug}`;

export interface PackageGroup {
  name: string;
  tests: string[];
}

export function packageGroups(p: HealthPackage): PackageGroup[] {
  return (p.details?.detailed_breakdown ?? []).map((g) => ({
    // CMS headings carry their own count ("Lipid Profile (5)"); the page prints the real one.
    name: g.categoryName.replace(/\s*\(\d+\)\s*$/, ''),
    tests: g.testsList,
  }));
}

/** Everything still missing before this package may have a public page. Empty = publishable. */
export function packageBlockers(p: HealthPackage): string[] {
  const out: string[] = [];
  const count = getParameterCount(p);
  const listed = packageGroups(p).reduce((n, g) => n + g.tests.length, 0);
  if (!isPublicPackage(p)) out.push('not a public package');
  if (p.contact_for_price || !getPricing(p).price) out.push('no fixed price');
  if (!count) out.push('no parameter count');
  else if (listed !== count) out.push(`lists ${listed} of ${count} parameters`);
  if (!p.details?.sample_type) out.push('no sample type');
  if (!p.details?.fasting_hours) out.push('no fasting instruction');
  if (!getTat(p)) out.push('no report time');
  if (!isMedicallyReviewed(getReviewRecord(packagePath(p.slug)))) out.push('no doctor sign-off in review-register.json');
  return out;
}

export const isPublishablePackage = (p: HealthPackage) => packageBlockers(p).length === 0;
