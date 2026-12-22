import { MASTER_CATALOGUE } from "@/lib/masterCatalogue";
import { canonicalTestPath } from "@/lib/qxl/canonical";
import { facts } from "@/lib/qxl/facts";
import { catalogueItem, schemaIds } from "@/lib/qxl/schema";

/**
 * GET /api/tests-catalogue: the machine-readable feed llms.txt points AI crawlers to.
 * Every url is the test's canonical page, each test appears once, and report time, sample and
 * fasting are structured fields. Packages are booked by query string, so they are not listed.
 */
export async function GET() {
  const seen = new Set<string>();
  const tests = MASTER_CATALOGUE.filter((t) => {
    if (t.slug.includes("?")) return false;
    const path = canonicalTestPath(t.slug);
    // Not recommended for diagnosis, and the same IgG panel is listed once already.
    if (path === "/food-specific-igg-panel" || seen.has(path)) return false;
    seen.add(path);
    return true;
  });

  const body = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${facts.brand.name} test catalogue`,
    description: `Laboratory tests offered by ${facts.brand.name}, Bengaluru, with price in INR, sample, fasting and report time. Home collection: ${facts.homeCollection.freeCondition}.`,
    provider: { "@id": schemaIds.organization },
    numberOfItems: tests.length,
    itemListElement: tests.map((t, i) =>
      catalogueItem(
        {
          path: canonicalTestPath(t.slug),
          name: t.name,
          alternateNames: t.aliases.filter((a) => a.toLowerCase() !== t.name.toLowerCase()),
          priceInr: t.price,
          mrpInr: t.mrp,
          turnaround: t.tat,
          sampleType: t.sampleType,
          fasting: t.fastingInstruction,
        },
        i + 1,
      ),
    ),
  };

  return Response.json(body, {
    headers: {
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET",
    },
  });
}
