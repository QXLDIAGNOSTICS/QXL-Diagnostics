/**
 * Canonical and hreflang for English and Kannada pages.
 *
 * Only pages that are true translations of each other are paired (data/kannada-pairs.json).
 * Kannada-only articles (/kn/blog/...) get a canonical and no alternates, which is correct:
 * hreflang must only join equivalent pages.
 */
import pairsData from '../../data/kannada-pairs.json';
import { absoluteUrl } from './facts';
import { normalizePath } from './review';

const data = pairsData as { pairs: { kn: string; en: string }[]; kannadaOnly: string[] };
const enToKn = new Map(data.pairs.map((p) => [p.en, p.kn]));
const knToEn = new Map(data.pairs.map((p) => [p.kn, p.en]));

export interface Alternates {
  canonical: string;
  languages?: Record<string, string>;
}

/** Use in generateMetadata(): `alternates: alternatesFor('/hba1c')`. */
export function alternatesFor(pathOrUrl: string): Alternates {
  const p = normalizePath(pathOrUrl);
  const en = knToEn.get(p) ?? (enToKn.has(p) ? p : undefined);
  const kn = enToKn.get(p) ?? (knToEn.has(p) ? p : undefined);
  if (en && kn) {
    return {
      canonical: absoluteUrl(p),
      languages: {
        'en-IN': absoluteUrl(en),
        'kn-IN': absoluteUrl(kn),
        'x-default': absoluteUrl(en),
      },
    };
  }
  return { canonical: absoluteUrl(p) };
}

/** For the Pages Router or plain HTML: the <link> tags to place in <head>. */
export function hreflangLinkTags(pathOrUrl: string): string[] {
  const a = alternatesFor(pathOrUrl);
  const tags = [`<link rel="canonical" href="${a.canonical}">`];
  for (const [lang, href] of Object.entries(a.languages ?? {})) {
    tags.push(`<link rel="alternate" hreflang="${lang}" href="${href}">`);
  }
  return tags;
}

export const KANNADA_PAIRS = data.pairs;
