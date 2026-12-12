/**
 * Pages about sexual health and HIV. Ads remarketing and session-recording tools must not
 * collect data on these pages, and bookings for these tests carry extra steps:
 * every sexual-health test is adults-only and booked in the patient's own name, and any
 * test that includes HIV needs written consent and pre-test counselling.
 */
import { normalizePath } from './review';

// Whole slug words only: "sti" must not match "testing" or "fasting", but "/blog/hiv-…" must match.
const blogWord = (...w: string[]) => new RegExp(`^/blog/(?:.*[/-])?(?:${w.join('|')})(?:[/-]|$)`);

const SENSITIVE: RegExp[] = [
  /^\/sexual-health(?:\/|$)/,
  /^\/health-hub\/(?:hiv|after-unprotected-sex|genital)/,
  /^\/tests\/(?:hiv|std|vdrl|syphilis|chlamydia|hsv)/,
  /^\/hiv-1-2-antibody$/,
  /^\/packages\/(?:triple-sti-pcr-screen|essential-sti-screening|vaginal-infection-profile|oral-rectal-sti-screening)$/,
  /^\/kn\/(?:sexual-health|blog\/hiv-test)$/,
  blogWord('hiv', 'sti', 'std', 'hpv'),
];

/**
 * Tests and packages that include an HIV test: the HIV tests themselves and every STI profile
 * (confirmed by QXL, 11 Dec 2026). The booking form shows the HIV consent step for these.
 */
export const HIV_CONTAINING_PATHS = new Set<string>([
  '/tests/hiv-test-bangalore',
  '/tests/hiv-4th-generation-test',
  '/hiv-1-2-antibody',
  '/tests/std-sti-panel',
  '/packages/essential-sti-screening',
  '/packages/triple-sti-pcr-screen',
  '/packages/oral-rectal-sti-screening',
]);
// Any future STI profile or package (a slug word "sti" or "std") is treated as including HIV too.
const STI_PROFILE = /^\/(?:packages|tests)\/(?:.*[/-])?(?:sti|std)(?:[/-]|$)/;

export function includesHivTest(pathOrUrl: string): boolean {
  const p = normalizePath(pathOrUrl);
  return HIV_CONTAINING_PATHS.has(p) || STI_PROFILE.test(p);
}

export function isSensitivePath(pathOrUrl: string): boolean {
  const p = normalizePath(pathOrUrl);
  return SENSITIVE.some((re) => re.test(p));
}

export interface SexualHealthRequirements {
  /** Patient must be 18 or over and the booking must be in the patient's own name. */
  adultOnly: boolean;
  /** Written HIV consent and pre-test counselling are needed before collection. */
  hivConsent: boolean;
}

export function sexualHealthRequirements(paths: string[]): SexualHealthRequirements {
  const norm = paths.map(normalizePath);
  return {
    adultOnly: norm.some(isSensitivePath),
    hivConsent: norm.some(includesHivTest),
  };
}
