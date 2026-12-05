import type { Metadata } from "next";
import type { ArticleContent } from "./types";
import { SITE_URL, REVIEW_DATE } from "@/lib/sexual-health/reviewers";

/** Next.js metadata (title, description, canonical, Open Graph) for a sexual-health article. */
export function articleMetadata(c: ArticleContent): Metadata {
  const url = `${SITE_URL}${c.path}`;
  return {
    title: { absolute: c.metaTitle },
    description: c.metaDescription,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      type: "article",
      url,
      title: c.metaTitle,
      description: c.metaDescription,
      siteName: "QXL Diagnostics",
      locale: "en_IN",
      publishedTime: c.datePublished,
      modifiedTime: REVIEW_DATE,
    },
    twitter: { card: "summary", title: c.metaTitle, description: c.metaDescription },
  };
}
