import type { Metadata } from "next";
import { SITE_URL } from "@/lib/businessInfo";
import { NIPAH_EN_PATH, NIPAH_IMAGE, NIPAH_KN_PATH, NIPAH_PUBLISHED, NIPAH_REVIEWER, type NipahContent } from "./types";

/** Page metadata with an en-IN / kn-IN hreflang pair (English is x-default). */
export function nipahMetadata(c: NipahContent): Metadata {
  const url = `${SITE_URL}${c.path}`;
  const enUrl = `${SITE_URL}${NIPAH_EN_PATH}`;
  const knUrl = `${SITE_URL}${NIPAH_KN_PATH}`;
  const isEn = c.lang === "en-IN";
  const image = { url: `${SITE_URL}${NIPAH_IMAGE}`, width: 1200, height: 630, alt: c.imageAlt };
  return {
    title: { absolute: c.seoTitle },
    description: c.metaDescription,
    alternates: {
      canonical: url,
      languages: { "en-IN": enUrl, "kn-IN": knUrl, "x-default": enUrl },
    },
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    openGraph: {
      type: "article",
      title: c.title,
      description: c.metaDescription,
      url,
      siteName: "QXL Diagnostics",
      locale: isEn ? "en_IN" : "kn_IN",
      alternateLocale: [isEn ? "kn_IN" : "en_IN"],
      section: "Infectious Diseases",
      ...(NIPAH_PUBLISHED ? { publishedTime: NIPAH_PUBLISHED, modifiedTime: NIPAH_PUBLISHED } : {}),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: c.seoTitle,
      description: c.metaDescription,
      images: [image],
    },
    other: {
      "geo.region": "IN-KA",
      "geo.placename": "Bengaluru",
      ...(isEn ? { "medical-reviewed-by": `${NIPAH_REVIEWER.name}, ${NIPAH_REVIEWER.qualification}` } : {}),
    },
  };
}
