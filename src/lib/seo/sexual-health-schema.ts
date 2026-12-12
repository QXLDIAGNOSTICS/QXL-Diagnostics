// JSON-LD builders for QXL sexual-health pages.
// MedicalWebPage, FAQPage and BreadcrumbList. The organisation, labs and doctors are in the
// sitewide graph (root layout) and referenced by @id; reviewedBy needs an approved register entry.

import { SITE_URL, PRIMARY_REFERENCE, GUIDELINE_REFERENCES } from "../sexual-health/reviewers";
import { getReviewRecord, isMedicallyReviewed } from "../qxl/review";
import { schemaIds } from "../qxl/schema";
import { getReviewAssignment } from "../sexual-health/review-map";

export interface FaqItem {
  q: string;
  a: string;
}

interface PageSchemaInput {
  path: string; // e.g. "/sexual-health/syphilis-rpr-tpha-testing"
  title: string; // the page H1
  description: string; // the meta description
  breadcrumb: Array<{ name: string; path: string }>; // excluding Home
  faqs?: FaqItem[];
  /** Set only for pages first published in this update. Existing pages keep their own history. */
  datePublished?: string;
}

/** Builds the full @graph for one sexual-health page. Returns null for non-sexual-health paths. */
export function buildSexualHealthSchema(input: PageSchemaInput) {
  const assignment = getReviewAssignment(input.path);
  if (!assignment) return null;

  const review = getReviewRecord(input.path);
  const pageUrl = `${SITE_URL}${input.path}`;

  const graph: Record<string, unknown>[] = [
    {
      "@type": "MedicalWebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: input.title,
      description: input.description,
      inLanguage: "en-IN",
      isPartOf: { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: "QXL Diagnostics" },
      about: { "@type": "MedicalCondition", name: assignment.topic },
      audience: { "@type": "PeopleAudience", geographicArea: { "@type": "City", name: "Bengaluru" } },
      ...(input.datePublished ? { datePublished: input.datePublished } : {}),
      ...(isMedicallyReviewed(review)
        ? { reviewedBy: { "@id": schemaIds.doctor(review.reviewer) }, lastReviewed: review.reviewedOn }
        : {}),
      publisher: { "@id": `${SITE_URL}/#organization` },
      citation: [
        {
          "@type": "Book",
          name: PRIMARY_REFERENCE.name,
          author: PRIMARY_REFERENCE.author,
          publisher: PRIMARY_REFERENCE.publisher,
          datePublished: PRIMARY_REFERENCE.year,
        },
        ...GUIDELINE_REFERENCES.map((g) => ({ "@type": "CreativeWork", name: g.name, url: g.url })),
      ],
      breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: [{ name: "Home", path: "/" }, ...input.breadcrumb].map((b, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: b.name,
        item: `${SITE_URL}${b.path === "/" ? "" : b.path}`,
      })),
    },
  ];

  if (input.faqs?.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${pageUrl}#faq`,
      mainEntity: input.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}
