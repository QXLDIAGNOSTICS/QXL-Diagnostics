import { getBlogPublishedIso } from "@/lib/dateUtils";
import { NextResponse } from "next/server";
import { defaultBlogs, getBlogCategory } from "@/lib/blogsData";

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
  const rfc = (iso: string) => new Date(`${iso}T09:00:00+05:30`).toUTCString();
  const published = defaultBlogs.map((b) => getBlogPublishedIso(b as any)).filter((d): d is string => Boolean(d));
  const newest = published.sort().at(-1);

  const itemsXml = [...defaultBlogs]
    .sort((a, b) => (getBlogPublishedIso(b as any) ?? "").localeCompare(getBlogPublishedIso(a as any) ?? ""))
    .map((b) => {
      const category = getBlogCategory(b);
      const iso = getBlogPublishedIso(b as any);

      return `    <item>
      <title>${escapeXml(b.title)}</title>
      <link>${BASE_URL}/blog/${b.slug}</link>
      <guid isPermaLink="true">${BASE_URL}/blog/${b.slug}</guid>
      <description>${escapeXml(b.excerpt)}</description>
      <category>${escapeXml(category)}</category>
      <author>editorial@qxldiagnostics.com (${escapeXml(b.author)})</author>${iso ? `\n      <pubDate>${rfc(iso)}</pubDate>` : ""}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>QXL Diagnostics | Clinical Diagnostics &amp; Prenatal Health Guides Bengaluru</title>
    <link>${BASE_URL}/blog</link>
    <description>Evidence-based laboratory guides, prenatal testing timelines, cardiac markers, liver health, and diagnostic advances from the doctor-led team at QXL Bengaluru.</description>
    <language>en-IN</language>
${newest ? `    <lastBuildDate>${rfc(newest)}</lastBuildDate>\n` : ""}    <atom:link href="${BASE_URL}/blog/feed.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=43200",
    },
  });
}
