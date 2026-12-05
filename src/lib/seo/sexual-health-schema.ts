// JSON-LD builders for QXL sexual-health pages.
// The live pages currently ship no JSON-LD; these add MedicalWebPage (with reviewedBy,
// lastReviewed, citation), FAQPage, BreadcrumbList and the publishing lab.

import {
  SITE_URL,
  REVIEW_DATE,
  REVIEWERS,
  APPROVER_ID,
  PRIMARY_REFERENCE,
  GUIDELINE_REFERENCES,
  type ReviewerId,
} from "../sexual-health/reviewers";
import { getReviewAssignment } from "../sexual-health/review-map";

export interface FaqItem {
  q: string;
  a: string;
}

const physician = (id: ReviewerId) => {
  const r = REVIEWERS[id];
  return {
    "@type": "Physician",
    "@id": `${SITE_URL}${r.profilePath}#physician`,
    name: r.name,
    url: `${SITE_URL}${r.profilePath}`,
    jobTitle: r.role,
    medicalSpecialty: r.specialty,
    hasCredential: r.qualification,
    worksFor: { "@id": `${SITE_URL}/#organization` },
  };
};

/** The lab organisation, matching the accreditation numbers shown on the live site. */
export const labOrganization = {
  "@type": ["MedicalOrganization", "DiagnosticLab"],
  "@id": `${SITE_URL}/#organization`,
  name: "QXL Diagnostics",
  legalName: "Qualitify Healthtech Pvt Ltd",
  url: SITE_URL,
  telephone: "+91-9964639639",
  email: "info@qxldiagnostics.com",
  areaServed: { "@type": "City", name: "Bengaluru" },
  department: [
    {
      "@type": "DiagnosticLab",
      name: "QXL Diagnostics — Kengeri Main Lab",
      address: {
        "@type": "PostalAddress",
        streetAddress: "3rd Floor, SLN Complex, Mysore Road, Kengeri",
        addressLocality: "Bengaluru",
        postalCode: "560060",
        addressRegion: "Karnataka",
        addressCountry: "IN",
      },
      hasCredential: {
        "@type": "EducationalOccupationalCredential",
        credentialCategory: "NABL accreditation (ISO 15189:2022)",
        identifier: "NABLM1126KA10694",
      },
    },
    {
      "@type": "DiagnosticLab",
      name: "QXL Diagnostics — North Hub, Yelahanka",
      address: {
        "@type": "PostalAddress",
        streetAddress: "1st Floor, North City Specialities, Yelahanka New Town",
        addressLocality: "Bengaluru",
        postalCode: "560064",
        addressRegion: "Karnataka",
        addressCountry: "IN",
      },
      hasCredential: {
        "@type": "EducationalOccupationalCredential",
        credentialCategory: "NABL accreditation (ISO 15189:2022)",
        identifier: "MC-10025",
      },
    },
  ],
};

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

  const reviewerIds = Array.from(new Set<ReviewerId>([...assignment.reviewers, APPROVER_ID]));
  const pageUrl = `${SITE_URL}${input.path}`;

  const graph: Record<string, unknown>[] = [
    labOrganization,
    ...reviewerIds.map(physician),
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
      lastReviewed: REVIEW_DATE,
      ...(input.datePublished ? { datePublished: input.datePublished } : {}),
      dateModified: REVIEW_DATE,
      reviewedBy: reviewerIds.map((id) => ({ "@id": `${SITE_URL}${REVIEWERS[id].profilePath}#physician` })),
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
