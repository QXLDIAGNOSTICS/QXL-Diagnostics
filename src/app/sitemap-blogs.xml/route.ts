import { SITE_CONTENT_DATETIME } from "@/lib/dateUtils";
import { NextResponse } from "next/server";
import { defaultBlogs, getBlogCategory } from "@/lib/blogsData";
import { NIPAH_EN } from "@/content/nipah/en";
import { NIPAH_IMAGE, NIPAH_PUBLISHED } from "@/content/nipah/types";

const BASE_URL = "https://qxldiagnostics.com";

function escapeXml(unsafe: string): string {
  if (!unsafe) return "";
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const now = new Date(SITE_CONTENT_DATETIME).toISOString();

  // Root blog index entry
  const blogIndexEntry = `  <url>
    <loc>${BASE_URL}/blog</loc>
    <lastmod>${now}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>`;

  // Individual blog article entries with Google Image sitemap extension
  // A post whose canonical points to another URL is listed under that URL instead.
  const selfCanonical = (b: (typeof defaultBlogs)[number]) => {
    const c = (b as any).canonical_url as string | undefined;
    return !c || c.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") === `qxldiagnostics.com/blog/${b.slug}`;
  };
  const blogEntries = defaultBlogs.filter(selfCanonical).map((b) => {
    const rawDate = (b as any).created_at || (b as any).date;
    let lastmod = now;
    if (rawDate) {
      const parsed = new Date(rawDate);
      if (!isNaN(parsed.getTime())) {
        lastmod = parsed.toISOString();
      }
    }

    const priority =
      b.slug === "15-important-blood-tests-everyone-should-know-bangalore" ||
      b.slug === "hba1c-test-normal-range-meaning-importance-bangalore" ||
      b.slug === "lipid-profile-test-cholesterol-hdl-ldl-triglycerides-bangalore" ||
      b.slug === "thyroid-function-test-t3-t4-tsh-normal-range-bangalore" ||
      b.slug === "kidney-function-test-creatinine-egfr-bun-normal-range-bangalore" ||
      b.slug === "preventive-health-checkups-by-age-guide-bangalore" ||
      b.slug === "what-is-nabl-accreditation-iso-15189-patient-guide" ||
      b.slug === "std-sti-testing-bangalore-window-period-pcr-confidential" ||
      b.slug === "lipoprotein-a-lpa-genetic-heart-risk-test-bangalore" ||
      b.slug === "allergen-specific-ige-vs-total-ige-bangalore-allergy-test" ||
      b.slug === "typhoid-fever-testing-bangalore-widal-vs-typhidot-blood-culture" ||
      b.slug === "autoimmune-encephalitis-paraneoplastic-antibody-panels-bangalore" ||
      b.slug === "personalised-pregnancy-testing-bengaluru" ||
      b.slug === "glp-1-advanced-blood-tests-monitoring-bangalore" ||
      b.slug === "complete-blood-count-cbc-26-parameters-guide-bangalore" ||
      b.slug === "fatty-liver-masld-fib4-score-liver-fibrosis-tests-bangalore"
        ? "0.95"
        : b.slug === "getting-shorter-with-age-osteoporosis-warning-signs-bone-density-blood-tests" ||
          b.slug === "can-chronic-stress-affect-fertility-hormones-blood-tests" ||
          b.slug === "mini-stroke-tia-warning-signs-blood-tests-cardiovascular-risk" ||
          b.slug === "shingles-herpes-zoster-symptoms-pcr-test-vaccine-antibodies" ||
          b.slug === "apob-vs-ldl-c-atherogenic-cardiovascular-risk-guide" ||
          b.slug === "your-liver-works-in-silence-simple-blood-test" ||
          b.slug === "vitamin-b12-deficiency-memory-loss-brain-fog-nerve-damage" ||
          b.slug === "can-emotional-stress-affect-thyroid-cortisol-hashimotos-connection" ||
          b.slug === "high-uric-acid-kidney-damage-diabetes-2026-study"
        ? "0.90"
        : "0.85";

    const imageUrl = (b as any).image;
    const imageBlock = imageUrl
      ? `\n    <image:image>
      <image:loc>${escapeXml(imageUrl)}</image:loc>
      <image:title>${escapeXml(b.title)}</image:title>
      <image:caption>${escapeXml(b.excerpt)}</image:caption>
    </image:image>`
      : "";

    return `  <url>
    <loc>${BASE_URL}/blog/${b.slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>${imageBlock}
  </url>`;
  });

  // Nipah awareness article: its own route, not in defaultBlogs. lastmod only once a real
  // publication date is set (developer pack instruction).
  const nipahEntry = `  <url>
    <loc>${BASE_URL}${NIPAH_EN.path}</loc>${NIPAH_PUBLISHED ? `
    <lastmod>${new Date(NIPAH_PUBLISHED).toISOString()}</lastmod>` : ""}
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
    <image:image>
      <image:loc>${BASE_URL}${NIPAH_IMAGE}</image:loc>
      <image:title>${escapeXml(NIPAH_EN.title)}</image:title>
    </image:image>
  </url>`;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${blogIndexEntry}
${blogEntries.join("\n")}
${nipahEntry}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=43200",
    },
  });
}
