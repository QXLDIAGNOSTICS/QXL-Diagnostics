import { alternatesFor } from "@/lib/qxl/alternates";
import { KN_PATHS } from "@/content/kn/common";
import { KN_BLOG_POSTS } from "@/content/kn/blog/posts";
import { urlsetXml, xmlResponse, type SitemapEntry } from "@/lib/qxl/sitemap";

/** Kannada pages. Only true translations carry hreflang; Kannada-only articles are listed without it. */
export async function GET() {
  const paths = [...new Set([...Object.values(KN_PATHS), ...KN_BLOG_POSTS.map((p) => `/kn/blog/${p.slug}`)])];
  const entries: SitemapEntry[] = paths.map((path) => ({ path, alternates: alternatesFor(path).languages }));
  return xmlResponse(urlsetXml(entries));
}
