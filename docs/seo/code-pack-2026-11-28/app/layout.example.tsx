/**
 * app/layout.tsx  (merge into your existing root layout; don't replace it wholesale)
 *
 * - GTM loads after hydration (was in <head>)
 * - Organization + WebSite JSON-LD once, sitewide. NO sitewide FAQPage.
 * - Search-engine and Meta verification tags (Gemini/Google, Copilot/Bing, Meta AI)
 * - Real-user Core Web Vitals (D13) and lazy AI assistant
 *
 * npm i @next/third-parties
 */
import type { Metadata } from "next";
import { GoogleTagManager } from "@next/third-parties/google";
import { JsonLd } from "@/components/JsonLd";
import { WebVitals } from "@/components/WebVitals";
import { LazyAssistant } from "@/components/LazyAssistant";
import { graph, organization, website } from "@/lib/schema";
import { ORG, SITE_URL } from "@/lib/site-facts";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "NABL Accredited Diagnostic Lab in Bangalore | QXL Diagnostics", template: "%s | QXL Diagnostics" },
  applicationName: ORG.brand,
  openGraph: { siteName: ORG.brand, locale: "en_IN", type: "website" },
  twitter: { card: "summary_large_image", site: "@qxldiagnostics" }, // CONFIRM handle once the X account exists
  verification: {
    google: "GOOGLE_SITE_VERIFICATION_TOKEN",                        // Search Console (or use DNS)
    other: {
      "msvalidate.01": "BING_WEBMASTER_TOKEN",                      // Bing Webmaster Tools -> Copilot, ChatGPT, Yahoo, DDG
      "facebook-domain-verification": "META_DOMAIN_TOKEN",          // Meta Business Suite -> Brand Safety -> Domains
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <GoogleTagManager gtmId={ORG.gtmId} />
      <body>
        <JsonLd data={graph(organization(), website())} />
        <WebVitals />
        {children}
        <LazyAssistant />
      </body>
    </html>
  );
}
