import "server-only";
import guidesData from "@/data/test-guides/guides.json";
import insertsData from "@/data/test-guides/inserts.json";
import { doctor } from "@/lib/qxl/doctors";
import { getReviewRecord, isMedicallyReviewed } from "@/lib/qxl/review";
import { schemaIds } from "@/lib/qxl/schema";

/** QXL's approved patient test guides. Regenerate the data with scripts/import-test-guides.py. */
export const TEST_GUIDES_UPDATED = "2026-12-22";

type GuideSection = { html: string; graph: Record<string, unknown> };
export type TestGuide = GuideSection & { title: string; description: string };

const guides = new Map(Object.entries(guidesData as unknown as Record<string, TestGuide>));
const inserts = new Map(Object.entries(insertsData as unknown as Record<string, GuideSection>));

export const testGuidePaths = () => [...guides.keys()];

/** The guide with its reviewer line and schema dates, taken only from the review register. */
export function getTestGuide(path: string): TestGuide | undefined {
  const guide = guides.get(path);
  if (!guide) return undefined;
  const review = getReviewRecord(path);
  if (!isMedicallyReviewed(review)) return guide;
  const lead = doctor(review.reviewer);
  const date = new Date(review.reviewedOn).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const byline = `<p class="mini">Medically reviewed by <a href="${lead.path}">${lead.name}</a> · <time datetime="${review.reviewedOn}">${date}</time></p>`;
  const nodes = (guide.graph["@graph"] as Record<string, unknown>[]).map((n) =>
    n["@type"] === "MedicalWebPage"
      ? { ...n, reviewedBy: { "@id": schemaIds.doctor(review.reviewer) }, lastReviewed: review.reviewedOn }
      : n,
  );
  return { ...guide, html: guide.html.replace("<!--review-->", byline), graph: { ...guide.graph, "@graph": nodes } };
}

export const getTestGuideInsert = (path: string) => inserts.get(path);
