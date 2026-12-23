/**
 * Canonical Metadata Helper for QXL Diagnostics
 * Guarantees standard canonical URL, clean title deduplication, and OpenGraph/Twitter consistency.
 */

import { fitTitle } from "@/lib/seo/title";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
const SITE = "https://qxldiagnostics.com";

export function buildMetadata({
  title,
  description,
  path
}: {
  title: string;
  description: string;
  path: string;
}) {
  const cleanedTitle = title
    .replace(/\s*\|\s*QXL Diagnostics.*$/i, "")
    .trim();

  const fullTitle = fitTitle(`${cleanedTitle} | QXL Diagnostics`);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonical = `${SITE}${normalizedPath === "/" ? "" : normalizedPath}`;

  return {
    title: fullTitle,
    description,
    alternates: {
      canonical
    },
    openGraph: { images: [DEFAULT_OG_IMAGE],
      type: "website",
      url: canonical,
      title: fullTitle,
      description,
      siteName: "QXL Diagnostics",
      locale: "en_IN"
    },
    twitter: {
      card: "summary_large_image" as const,
      title: fullTitle,
      description
    }
  };
}
