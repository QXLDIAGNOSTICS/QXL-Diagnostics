import { fitTitle } from "@/lib/seo/title";
import { fitDescription } from "@/lib/seo/description";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from "next";
import type { ArticleContent } from "./types";
import { SITE_URL } from "@/lib/sexual-health/reviewers";

/** Next.js metadata (title, description, canonical, Open Graph) for a sexual-health article. */
export function articleMetadata(c: ArticleContent): Metadata {
  const url = `${SITE_URL}${c.path}`;
  return {
    title: { absolute: fitTitle(c.metaTitle) },
    description: fitDescription(c.metaDescription),
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: { images: [DEFAULT_OG_IMAGE],
      type: "article",
      url,
      title: fitTitle(c.metaTitle),
      description: fitDescription(c.metaDescription),
      siteName: "QXL Diagnostics",
      locale: "en_IN",
      publishedTime: c.datePublished,
    },
    twitter: { card: "summary", title: fitTitle(c.metaTitle), description: fitDescription(c.metaDescription) },
  };
}
