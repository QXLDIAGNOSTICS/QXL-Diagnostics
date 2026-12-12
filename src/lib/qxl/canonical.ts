/**
 * One URL per orderable test.
 * data/test-url-map.json lists each test's canonical path and every alias (city variant,
 * catalogue slug, typo or synonym). Aliases 301 to the canonical path (config/redirects.json).
 */
import testMap from '../../data/test-url-map.json';
import redirects from '../../config/redirects.json';
import { normalizePath } from './review';

export interface TestEntry {
  key: string;
  name: string;
  canonical: string;
  aliases: string[];
  department: string;
  reviewer: string;
}

export interface RedirectRule {
  source: string;
  destination: string;
  permanent: boolean;
  reason?: string;
}

export const TESTS = testMap as TestEntry[];
export const REDIRECTS = redirects as RedirectRule[];

const testByPath = new Map<string, TestEntry>();
for (const t of TESTS) {
  testByPath.set(t.canonical, t);
  for (const a of t.aliases) testByPath.set(a, t);
}

const redirectBySource = new Map<string, string>(REDIRECTS.map((r) => [r.source, r.destination]));

export function testForPath(pathOrUrl: string): TestEntry | undefined {
  return testByPath.get(normalizePath(pathOrUrl));
}

/** Alias to canonical; any other path is returned normalised and unchanged. */
export function canonicalTestPath(pathOrUrl: string): string {
  const p = normalizePath(pathOrUrl);
  return testByPath.get(p)?.canonical ?? p;
}

/** True for every URL that now redirects (it must not appear in sitemaps, llms.txt or internal links). */
export function isRedirectSource(pathOrUrl: string): boolean {
  return redirectBySource.has(normalizePath(pathOrUrl));
}

/** Where a redirected path now lives, or the path itself. */
export function resolveRedirect(pathOrUrl: string): string {
  const p = normalizePath(pathOrUrl);
  return redirectBySource.get(p) ?? p;
}
