/**
 * Title, meta description and H1 for the priority pages (src/config/page-meta.json).
 * If a price or report time in a title changes, change it here as well.
 */
import raw from '../../config/page-meta.json';
import { normalizePath } from './review';

export interface PageMeta {
  title: string;
  description: string;
  h1: string;
}

const META = raw as Record<string, PageMeta>;

export function pageMeta(pathOrUrl: string): PageMeta | undefined {
  return META[normalizePath(pathOrUrl)];
}

/** For pages known to be in page-meta.json; throws at build time if the entry is missing. */
export function requirePageMeta(path: string): PageMeta {
  const m = pageMeta(path);
  if (!m) throw new Error(`No title/description for ${path} in src/config/page-meta.json`);
  return m;
}
