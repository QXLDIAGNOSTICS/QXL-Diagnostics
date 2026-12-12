import { getBlogPublishedIso } from "@/lib/dateUtils";
import { NextResponse } from "next/server";
import { defaultBlogs } from "@/lib/blogsData";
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

  // Root blog index entry
  const blogIndexEntry = `  <url>
    <loc>${BASE_URL}/blog</loc>
  </url>`;

  // Individual blog article entries with Google Image sitemap extension
  // A post whose canonical points to another URL is listed under that URL instead.
  const selfCanonical = (b: (typeof defaultBlogs)[number]) => {
    const c = (b as any).canonical_url as string | undefined;
    return !c || c.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") === `qxldiagnostics.com/blog/${b.slug}`;
  };
  const blogEntries = defaultBlogs.filter(selfCanonical).map((b) => {
    const lastmod = (b as any).updated_at?.slice(0, 10) ?? getBlogPublishedIso(b as any);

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
${lastmod ? `    <lastmod>${lastmod}</lastmod>` : ""}${imageBlock}
  </url>`;
  });

  // Nipah awareness article: its own route, not in defaultBlogs. lastmod only once a real
  // publication date is set (developer pack instruction).
  const nipahEntry = `  <url>
    <loc>${BASE_URL}${NIPAH_EN.path}</loc>${NIPAH_PUBLISHED ? `
    <lastmod>${new Date(NIPAH_PUBLISHED).toISOString()}</lastmod>` : ""}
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
