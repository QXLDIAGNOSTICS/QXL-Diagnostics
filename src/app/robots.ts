import type { MetadataRoute } from "next";

const SITE = "https://qxldiagnostics.com";

/**
 * One rule set for every crawler: search engines and AI assistants (Googlebot, Bingbot,
 * OAI-SearchBot, GPTBot, ClaudeBot, PerplexityBot and the rest) all follow it.
 * Only private patient areas, checkout and admin are excluded.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/tests-catalogue"],
      disallow: [
        "/api/",
        "/admin/",
        "/dashboard",
        "/account/",
        "/patient/",
        "/profile",
        "/login",
        "/my-bookings",
        "/my-reports",
        "/report/",
        "/reports/",
        "/checkout/",
        "/cart",
        "/unsubscribe/",
        "/delivery-control-centre",
      ],
    },
    sitemap: [`${SITE}/sitemap.xml`, `${SITE}/blog/feed.xml`],
  };
}
