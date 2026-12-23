import type { NextConfig } from "next";
import path from "path";
import { mergeRedirects } from "./src/config/merge-redirects";
import { LOCALITIES } from "./src/home-collection/data/localities";

/** Other spellings of an area ("J P Nagar", "Madivala") open that area's page instead of a 404. */
function localitySpellingRedirects() {
  const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const taken = new Set(LOCALITIES.map((l) => l.slug));
  return LOCALITIES.flatMap((l) =>
    l.aliases
      .map(slug)
      .filter((a) => a && !taken.has(a))
      .flatMap((a) => [
        { source: `/blood-test-at-home/${a}`, destination: `/blood-test-at-home/${l.slug}`, permanent: true },
        { source: `/blood-test-at-home/${a}/:test`, destination: `/blood-test-at-home/${l.slug}/:test`, permanent: true },
      ]),
  );
}
import qxlRedirects from "./src/config/redirects.json";

const isDev = process.env.NODE_ENV !== "production";
const backendUrl =
  process.env.BACKEND_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.USE_LOCAL_BACKEND === "true"
    ? "http://localhost:8000"
    : "https://qxl-diagnostics-production.up.railway.app");

// Patient, account, auth, upload and payment routes (QXL-007 / QXL-009 / QXL-017).
const PRIVATE_ROUTES =
  "my-reports|my-bookings|profile|checkout|payment|report|reports|login|dashboard|bookings|appointment|upload-prescription|cart|collect|admin|delivery-control-centre";
const PRIVATE_HEADERS = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  { key: "Cache-Control", value: "private, no-store, max-age=0" },
  { key: "Referrer-Policy", value: "no-referrer" },
];

// Content-Security-Policy in REPORT-ONLY mode, enabled only where QXL_CSP_REPORT_ONLY=1 (staging).
// Trial it, collect violations from the browser console, tighten the allowlist, and only then
// switch to an enforced header (QXL-009). Never ship 'unsafe-inline' as a final enforced policy.
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' https://api.razorpay.com",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.clarity.ms https://bzrcdn.openai.com https://checkout.razorpay.com https://translate.google.com https://translate.googleapis.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://translate.googleapis.com",
  "img-src 'self' data: blob: https://res.cloudinary.com https://images.unsplash.com https://www.googletagmanager.com https://www.google-analytics.com https://*.clarity.ms https://translate.google.com https://www.gstatic.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  `connect-src 'self' ${backendUrl} https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.clarity.ms https://bzr.openai.com https://api.razorpay.com https://lumberjack.razorpay.com`,
  "frame-src https://api.razorpay.com https://checkout.razorpay.com https://www.google.com https://www.youtube.com",
].join("; ");
const cspHeaders =
  process.env.QXL_CSP_REPORT_ONLY === "1"
    ? [{ key: "Content-Security-Policy-Report-Only", value: CSP_REPORT_ONLY }]
    : [];

// Staging must never be indexed (QXL-027): set QXL_NOINDEX=1 on the staging deployment.
const stagingHeaders =
  process.env.QXL_NOINDEX === "1" ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : [];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: {
    QXL_SYMPTOM_CONTENT_APPROVED: process.env.QXL_SYMPTOM_CONTENT_APPROVED || "true",
    QXL_SEXUAL_FAQ_APPROVED: process.env.QXL_SEXUAL_FAQ_APPROVED || "true",
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || "https://qxldiagnostics.com",
  },
  turbopack: {
    root: path.resolve(__dirname),
  },
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "recharts",
      "clsx",
      "tailwind-merge",
      "embla-carousel-react",
    ],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  // Next.js's built-in gzip compression buffers streamed responses (Node's
  // zlib doesn't flush per-chunk by default), which breaks real-time SSE
  // delivery for the chat streaming route. Disable it here; in production
  // this should sit behind a reverse proxy/CDN (nginx, Cloudflare, etc.)
  // that handles compression for non-streaming responses instead.
  compress: true,
  async rewrites() {
    return {
      // QXL Smart Health: 45 static, prebuilt tool pages in public/health-tools/<slug>/index.html
      // (source: scripts/smart-health). Served at clean, slash-less URLs before app routes.
      beforeFiles: [
        { source: "/health-tools", destination: "/health-tools/index.html" },
        { source: "/health-tools/:slug((?!assets$)[a-z0-9-]+)", destination: "/health-tools/:slug/index.html" },
      ],
      afterFiles: [
        {
          source: "/api/:path*",
          destination: `${backendUrl}/api/:path*`,
        },
      ],
      fallback: [],
    };
  },
  async redirects() {
    // Canonical test/location redirects (src/config/redirects.json) are merged in by mergeRedirects.
    return mergeRedirects([
      ...localitySpellingRedirects(),
      // ── Host canonicalisation: one indexable host (https://qxldiagnostics.com) ──
      // www.qxldiagnostics.com currently serves a duplicate 200; qxldiagnostics.in is a legacy domain
      // (takes effect once the .in domain is attached to this Vercel project).
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.qxldiagnostics.com" }],
        destination: "https://qxldiagnostics.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "(?:www\\.)?qxldiagnostics\\.in" }],
        destination: "https://qxldiagnostics.com/:path*",
        permanent: true,
      },
      // Patient test guides have clean URLs only
      { source: "/test-guides.html", destination: "/test-guides", permanent: true },
      { source: "/test-guides/:path(.*)\\.html", destination: "/test-guides/:path", permanent: true },
      // ── Pancreatic pack: planned /health/pancreas/* URLs live under /blog ──
      { source: "/health/pancreas/early-warning-signs", destination: "/blog/pancreatic-cancer-early-warning-signs", permanent: true },
      { source: "/health/pancreas/ca-19-9-test", destination: "/blog/ca-19-9-test-pancreatic-cancer", permanent: true },
      { source: "/health/pancreas/blood-tests-imaging-biopsy", destination: "/blog/pancreatic-cancer-blood-tests-imaging-biopsy", permanent: true },
      { source: "/health/pancreas/new-diabetes-weight-loss", destination: "/blog/new-diabetes-weight-loss-pancreatic-cancer", permanent: true },
      { source: "/health/pancreas/jaundice-dark-urine-pale-stools", destination: "/blog/jaundice-dark-urine-pale-stools-pancreas-liver", permanent: true },
      { source: "/health/pancreas/greasy-stool-fecal-elastase", destination: "/blog/greasy-stool-faecal-elastase-test", permanent: true },
      { source: "/health/pancreas/family-history-screening", destination: "/blog/pancreatic-cancer-family-history-screening", permanent: true },
      { source: "/health/pancreas/gastritis-reflux-vs-pancreatic-pain", destination: "/blog/gastritis-reflux-vs-pancreatic-pain", permanent: true },
      { source: "/health/pancreas", destination: "/blog/pancreatic-cancer-vs-acidity", permanent: true },
      // ── Condition URLs Canonical 301 Redirects ──────────────────────────────
      {
        source: "/conditions/food-sensitivity",
        destination: "/conditions/food-intolerance-digestive",
        permanent: true,
      },
      {
        source: "/conditions/food-sensitivity/",
        destination: "/conditions/food-intolerance-digestive",
        permanent: true,
      },
      {
        source: "/conditions/hair-fall-investigation",
        destination: "/conditions/hair-fall",
        permanent: true,
      },
      {
        source: "/conditions/hair-fall-investigation/",
        destination: "/conditions/hair-fall",
        permanent: true,
      },
      {
        source: "/conditions/joint-pain-arthritis",
        destination: "/conditions/joint-pain",
        permanent: true,
      },
      {
        source: "/conditions/joint-pain-arthritis/",
        destination: "/conditions/joint-pain",
        permanent: true,
      },
      {
        source: "/conditions/allergy-testing",
        destination: "/conditions/allergy",
        permanent: true,
      },
      {
        source: "/conditions/allergy-testing/",
        destination: "/conditions/allergy",
        permanent: true,
      },
      {
        source: "/conditions/fever-infections",
        destination: "/conditions/fever-season",
        permanent: true,
      },
      {
        source: "/conditions/fever-infections/",
        destination: "/conditions/fever-season",
        permanent: true,
      },
      {
        source: "/conditions/thyroid-health",
        destination: "/conditions/thyroid",
        permanent: true,
      },
      {
        source: "/conditions/thyroid-health/",
        destination: "/conditions/thyroid",
        permanent: true,
      },
      {
        source: "/conditions/heart-health",
        destination: "/conditions/cardiac-risk-heart-health",
        permanent: true,
      },
      {
        source: "/conditions/heart-health/",
        destination: "/conditions/cardiac-risk-heart-health",
        permanent: true,
      },
      {
        source: "/conditions/womens-health",
        destination: "/conditions/pcos-pcod-hormone-testing",
        permanent: true,
      },
      {
        source: "/conditions/womens-health/",
        destination: "/conditions/pcos-pcod-hormone-testing",
        permanent: true,
      },
      {
        source: "/hospital-lab-management",
        destination: "/hospital-laboratory-management",
        permanent: true,
      },
      {
        source: "/hospital-lab-management/",
        destination: "/hospital-laboratory-management",
        permanent: true,
      },
      {
        source: "/diagnostic-partnerships",
        destination: "/doctor-partnership",
        permanent: true,
      },
      {
        source: "/diagnostic-partnerships/",
        destination: "/doctor-partnership",
        permanent: true,
      },
      {
        source: "/corporate-wellness",
        destination: "/corporate-health-packages",
        permanent: true,
      },
      {
        source: "/corporate-wellness/",
        destination: "/corporate-health-packages",
        permanent: true,
      },
      {
        source: "/health-hub/sti-testing-after-oral-sex",
        destination: "/sexual-health/sti-testing-after-oral-sex",
        permanent: true,
      },
      {
        source: "/health-hub/sti-testing-after-oral-sex/",
        destination: "/sexual-health/sti-testing-after-oral-sex",
        permanent: true,
      },
      {
        source: "/reference-lab",
        destination: "/for-hospitals",
        permanent: true,
      },
      {
        source: "/b2b",
        destination: "/for-hospitals",
        permanent: true,
      },
      {
        source: "/b2b-reference-lab",
        destination: "/for-hospitals",
        permanent: true,
      },
      {
        source: "/quality-and-accreditation",
        destination: "/quality-accreditation",
        permanent: true,
      },
      {
        source: "/quality-and-accreditation/",
        destination: "/quality-accreditation",
        permanent: true,
      },
      {
        source: "/quality",
        destination: "/quality-accreditation",
        permanent: true,
      },
      {
        source: "/quality/",
        destination: "/quality-accreditation",
        permanent: true,
      },
      {
        source: "/home",
        destination: "/",
        permanent: true,
      },
      {
        source: "/home/",
        destination: "/",
        permanent: true,
      },
      {
        source: "/founder",
        destination: "/team",
        permanent: true,
      },
      {
        source: "/founder/",
        destination: "/team",
        permanent: true,
      },
      {
        source: "/my-bookings",
        destination: "/dashboard",
        permanent: true,
      },
      {
        source: "/my-reports",
        destination: "/report",
        permanent: true,
      },
      {
        source: "/doctors/dr-shantakumar-muruda-6f7b6161",
        destination: "/dr-shantakumar-muruda",
        permanent: true,
      },
      {
        source: "/doctors/dr-shantakumar-muruda-6f7b6161/",
        destination: "/dr-shantakumar-muruda",
        permanent: true,
      },
      {
        source: "/doctors/dr-shantakumar-muruda-:hash",
        destination: "/dr-shantakumar-muruda",
        permanent: true,
      },
      {
        source: "/our_team/dr-shantakumar-muruda-md",
        destination: "/dr-shantakumar-muruda",
        permanent: true,
      },
      {
        source: "/our_team/dr-shantakumar-muruda-md/",
        destination: "/dr-shantakumar-muruda",
        permanent: true,
      },
      {
        source: "/our_team/naveen-kumar",
        destination: "/dr-naveen-kumar-n",
        permanent: true,
      },
      {
        source: "/our_team/naveen-kumar/",
        destination: "/dr-naveen-kumar-n",
        permanent: true,
      },
      {
        source: "/our_specialities",
        destination: "/speciality-tests",
        permanent: true,
      },
      {
        source: "/our_team/:slug*",
        destination: "/doctors",
        permanent: true,
      },
      {
        source: "/tests/complete-blood-count-test-bangalore",
        destination: "/tests/cbc-test-bangalore",
        permanent: true,
      },
      {
        source: "/tests/lft-test-bangalore",
        destination: "/tests/liver-function-test-bangalore",
        permanent: true,
      },
      {
        source: "/tests/kft-test-bangalore",
        destination: "/tests/kidney-function-test-bangalore",
        permanent: true,
      },
      {
        source: "/diagnostic-lab-whitefield",
        destination: "/locations/whitefield",
        permanent: true,
      },
      {
        source: "/health/chronic-stress-fertility-blood-tests/",
        destination: "/health/chronic-stress-fertility-blood-tests",
        permanent: true,
      },
      {
        source: "/blog/chronic-stress-fertility-blood-tests",
        destination: "/health/chronic-stress-fertility-blood-tests",
        permanent: true,
      },
      {
        source: "/blog/chronic-stress-fertility-blood-tests/",
        destination: "/health/chronic-stress-fertility-blood-tests",
        permanent: true,
      },
      {
        source: "/home-blood-test-bangalore",
        destination: "/home-blood-collection-bangalore",
        permanent: true,
      },
      {
        source: "/home-sample-collection-bangalore",
        destination: "/home-blood-collection-bangalore",
        permanent: true,
      },
      {
        source: "/blood-sample-collection",
        destination: "/home-blood-collection-bangalore",
        permanent: true,
      },
      {
        source: "/home-collection",
        destination: "/home-blood-collection-bangalore",
        permanent: true,
      },
      {
        source: "/tests/blood-test-at-home-bangalore",
        destination: "/home-blood-collection-bangalore",
        permanent: true,
      },
      {
        source: "/tests/home-blood-collection-bangalore",
        destination: "/home-blood-collection-bangalore",
        permanent: true,
      },
      {
        source: "/tests/home-sample-collection-bangalore",
        destination: "/home-blood-collection-bangalore",
        permanent: true,
      },
      // Sexual-health typed/linked URLs that 404 today → existing pages (add-on snippet 6, 4 Dec 2026)
      { source: "/sti-test-bangalore", destination: "/sexual-health", permanent: true },
      { source: "/std-test-bangalore", destination: "/sexual-health", permanent: true },
      { source: "/std-test", destination: "/sexual-health", permanent: true },
      { source: "/sti-test", destination: "/sexual-health", permanent: true },
      { source: "/hiv-test-bangalore", destination: "/tests/hiv-test-bangalore", permanent: true },
      { source: "/hiv-test", destination: "/tests/hiv-test-bangalore", permanent: true },
      { source: "/std-test-at-home-bangalore", destination: "/sexual-health/sti-home-sample-collection", permanent: true },
      { source: "/confidential-testing", destination: "/sexual-health/confidential-sti-testing-bangalore", permanent: true },
      { source: "/sexual-health/how-soon-to-test", destination: "/sexual-health/sti-testing-window-periods", permanent: true },
      { source: "/sexual-health/after-unprotected-sex", destination: "/health-hub/after-unprotected-sex", permanent: true },
      { source: "/sexual-health/condom-broke", destination: "/sexual-health/condom-break-sti-testing", permanent: true },
      { source: "/sexual-health/pep-within-72-hours", destination: "/sexual-health/hiv-pep-prep-testing", permanent: true },
      { source: "/sexual-health/premarital-hiv-test", destination: "/sexual-health/couples-sti-screening", permanent: true },
      { source: "/sexual-health/results/hiv-reactive-meaning", destination: "/sexual-health/hiv-reactive-result-meaning", permanent: true },
      { source: "/sexual-health/results/vdrl-false-positive", destination: "/sexual-health/vdrl-rpr-reactive-result-meaning", permanent: true },
      { source: "/sexual-health/results/hbsag-positive", destination: "/sexual-health/hbsag-positive-result-meaning", permanent: true },
      { source: "/sexual-health/medical-review-team", destination: "/sexual-health/medical-review-panel", permanent: true },
      // P2.1 & P2.4 Thin specialty route & slug deduplication redirects
      { source: "/hematology", destination: "/specialities/hematology", permanent: true },
      { source: "/cardiology", destination: "/specialities/cardiology", permanent: true },
      { source: "/endocrinology", destination: "/specialities/endocrinology", permanent: true },
      { source: "/neurology", destination: "/specialities/neurology", permanent: true },
      { source: "/oncology", destination: "/specialities/oncology", permanent: true },
      { source: "/urology", destination: "/specialities/urology", permanent: true },
      { source: "/gastroenterology", destination: "/specialities/gastroenterology", permanent: true },
      { source: "/specialities/women-s-health", destination: "/specialities/womens-health", permanent: true },
      { source: "/specialities/womenshealth", destination: "/specialities/womens-health", permanent: true },
      // P2.3 Legacy WordPress & Short Doctor URL mappings
      { source: "/urology-3", destination: "/specialities/urology", permanent: true },
      { source: "/urology-3/", destination: "/specialities/urology", permanent: true },
      { source: "/doctors/dr-shantakumar-muruda-6f7b6161", destination: "/dr-shantakumar-muruda", permanent: true },
      { source: "/doctors/dr-shantakumar-muruda", destination: "/dr-shantakumar-muruda", permanent: true },
      { source: "/doctors/dr-pritilata-rout", destination: "/dr-pritilata-rout", permanent: true },
      { source: "/doctors/dr-ajitha-pillai", destination: "/dr-ajitha-pillai", permanent: true },
      { source: "/doctors/dr-naveen-kumar-n", destination: "/dr-naveen-kumar-n", permanent: true },
      { source: "/endocrinology-2/:slug*", destination: "/specialities/endocrinology", permanent: true },
      { source: "/endocrinology-2", destination: "/specialities/endocrinology", permanent: true },
      { source: "/author/:slug*", destination: "/doctors", permanent: true },
      { source: "/uncategorized/:slug*", destination: "/blog", permanent: true },
      { source: "/uncategorized", destination: "/blog", permanent: true },
      { source: "/hello-world", destination: "/blog", permanent: true },
      { source: "/hello-world/", destination: "/blog", permanent: true },

      // ── Legacy /tests/:slug → Direct Clean Top-Level URLs ─────────────────────
      { source: "/tests/complete-blood-count", destination: "/cbc-test-bangalore", permanent: true },
      { source: "/tests/hba1c", destination: "/hba1c-test-bangalore", permanent: true },
      { source: "/hba1c", destination: "/hba1c-test-bangalore", permanent: true },
      { source: "/hba1c/", destination: "/hba1c-test-bangalore", permanent: true },
      { source: "/thyroid-test-bangalore", destination: "/thyroid-test", permanent: true },
      { source: "/thyroid-test-bangalore/", destination: "/thyroid-test", permanent: true },
      { source: "/tests/fasting-blood-sugar", destination: "/fasting-blood-sugar", permanent: true },
      { source: "/tests/post-prandial-blood-sugar", destination: "/post-prandial-blood-sugar", permanent: true },
      { source: "/tests/random-blood-sugar", destination: "/random-blood-sugar", permanent: true },
      { source: "/tests/thyroid-profile", destination: "/thyroid-profile", permanent: true },
      { source: "/tests/tsh", destination: "/tsh", permanent: true },
      { source: "/tests/free-t3", destination: "/free-t3", permanent: true },
      { source: "/tests/free-t4", destination: "/free-t4", permanent: true },
      { source: "/tests/lipid-profile", destination: "/lipid-profile", permanent: true },
      { source: "/tests/liver-function-test", destination: "/liver-function-test", permanent: true },
      { source: "/tests/kidney-function-test", destination: "/kidney-function-test", permanent: true },
      { source: "/tests/creatinine", destination: "/creatinine", permanent: true },
      { source: "/tests/uric-acid", destination: "/uric-acid", permanent: true },
      { source: "/tests/crp", destination: "/crp", permanent: true },
      { source: "/tests/erythrocyte-sedimentation-rate", destination: "/erythrocyte-sedimentation-rate", permanent: true },
      { source: "/tests/vitamin-d", destination: "/vitamin-d", permanent: true },
      { source: "/tests/vitamin-b12", destination: "/vitamin-b12", permanent: true },
      { source: "/tests/ferritin", destination: "/ferritin", permanent: true },
      { source: "/tests/iron-profile", destination: "/iron-profile", permanent: true },
      { source: "/tests/calcium", destination: "/calcium", permanent: true },
      { source: "/tests/magnesium", destination: "/magnesium", permanent: true },
      { source: "/tests/electrolytes", destination: "/electrolytes", permanent: true },
      { source: "/tests/urine-routine-microscopy", destination: "/urine-routine-microscopy", permanent: true },
      { source: "/tests/total-protein", destination: "/total-protein", permanent: true },

      // ── P0 Cannibalisation Fix: Redirect Duplicate Intent Slugs → Canonical URLs ────
      { source: "/cbc-test", destination: "/cbc-test-bangalore", permanent: true },
      { source: "/cbc-test/", destination: "/cbc-test-bangalore", permanent: true },
      // Placeholder "under construction" page; the real page is /corporate-health-packages
      { source: "/corporate", destination: "/corporate-health-packages", permanent: true },
      { source: "/complete-blood-count", destination: "/cbc-test-bangalore", permanent: true },
      { source: "/complete-blood-count/", destination: "/cbc-test-bangalore", permanent: true },
      { source: "/hba1c-test", destination: "/hba1c-test-bangalore", permanent: true },
      { source: "/hba1c-test/", destination: "/hba1c-test-bangalore", permanent: true },
      { source: "/hospital-services", destination: "/hospital-laboratory-management", permanent: true },
      { source: "/hospital-services/", destination: "/hospital-laboratory-management", permanent: true },

      // ── Short Test Slugs → Canonical Test Landing Pages ──────────────────────
      { source: "/tests/cbc", destination: "/cbc-test-bangalore", permanent: true },
      { source: "/tests/hba1c", destination: "/hba1c-test-bangalore", permanent: true },
      { source: "/tests/tsh", destination: "/tsh", permanent: true },
      { source: "/tests/thyroid", destination: "/thyroid-profile", permanent: true },
      { source: "/tests/vitamin-d", destination: "/vitamin-d", permanent: true },
      { source: "/tests/vitamin-b12", destination: "/vitamin-b12", permanent: true },
      { source: "/tests/lipid-profile", destination: "/lipid-profile", permanent: true },
      { source: "/tests/lft", destination: "/liver-function-test", permanent: true },
      { source: "/tests/kft", destination: "/kidney-function-test", permanent: true },

      // ── Canonical slug suffix: -bengaluru → -bangalore (301 permanent) ──────
      // Test pages: resolve SEO master plan -bengaluru URLs to canonical -bangalore
      { source: "/tests/cbc-test-bengaluru", destination: "/tests/cbc-test-bangalore", permanent: true },
      { source: "/tests/thyroid-profile-bengaluru", destination: "/tests/thyroid-test-bangalore", permanent: true },
      { source: "/tests/thyroid-test-bengaluru", destination: "/tests/thyroid-test-bangalore", permanent: true },
      { source: "/tests/vitamin-d-test-bengaluru", destination: "/tests/vitamin-d-test-bangalore", permanent: true },
      { source: "/tests/hba1c-test-bengaluru", destination: "/tests/hba1c-test-bangalore", permanent: true },
      { source: "/tests/lipid-profile-bengaluru", destination: "/tests/lipid-profile-test-bangalore", permanent: true },
      { source: "/tests/liver-function-test-bengaluru", destination: "/tests/liver-function-test-bangalore", permanent: true },
      { source: "/tests/kidney-function-test-bengaluru", destination: "/tests/kidney-function-test-bangalore", permanent: true },
      { source: "/tests/vitamin-b12-test-bengaluru", destination: "/tests/vitamin-b12-test-bangalore", permanent: true },
      { source: "/tests/blood-sugar-test-bengaluru", destination: "/tests/blood-sugar-test-bangalore", permanent: true },
      { source: "/tests/urine-routine-test-bengaluru", destination: "/tests/urine-test-bangalore", permanent: true },
      { source: "/tests/crp-test-bengaluru", destination: "/tests/crp-test-bangalore", permanent: true },
      { source: "/tests/esr-test-bengaluru", destination: "/tests/esr-test-bangalore", permanent: true },
      { source: "/tests/creatinine-test-bengaluru", destination: "/tests/creatinine-test-bangalore", permanent: true },
      { source: "/tests/uric-acid-test-bengaluru", destination: "/tests/uric-acid-test-bangalore", permanent: true },
      { source: "/tests/iron-profile-bengaluru", destination: "/tests/iron-profile-test-bangalore", permanent: true },
      { source: "/ferritin-test-bangalore", destination: "/ferritin-test", permanent: true },
      { source: "/tests/ferritin-test-bengaluru", destination: "/ferritin-test", permanent: true },
      { source: "/tests/amh-test-bengaluru", destination: "/tests/amh-test-bangalore", permanent: true },
      { source: "/tests/pcos-profile-bengaluru", destination: "/tests/pcos-test-bangalore", permanent: true },
      { source: "/tests/beta-hcg-test-bengaluru", destination: "/tests/beta-hcg-test-bangalore", permanent: true },
      { source: "/tests/double-marker-test-bengaluru", destination: "/tests/double-marker-test-bangalore", permanent: true },
      { source: "/tests/ana-test-bengaluru", destination: "/tests/ana-test-bangalore", permanent: true },
      { source: "/tests/anti-ccp-test-bengaluru", destination: "/tests/anti-ccp-test-bangalore", permanent: true },
      { source: "/tests/psa-test-bengaluru", destination: "/tests/psa-test-bangalore", permanent: true },
      { source: "/tests/ca-125-test-bengaluru", destination: "/tests/ca-125-test-bangalore", permanent: true },
      { source: "/tests/cea-test-bengaluru", destination: "/tests/cea-test-bangalore", permanent: true },
      { source: "/tests/troponin-test-bengaluru", destination: "/tests/troponin-test-bangalore", permanent: true },
      { source: "/tests/testosterone-test-bengaluru", destination: "/tests/testosterone-test-bangalore", permanent: true },
      { source: "/tests/prolactin-test-bengaluru", destination: "/tests/prolactin-test-bangalore", permanent: true },
      { source: "/tests/d-dimer-test-bengaluru", destination: "/tests/d-dimer-test-bangalore", permanent: true },
      // Generic pattern: any remaining /tests/*-bengaluru → /tests/*-bangalore
      { source: "/tests/:slug*-bengaluru", destination: "/tests/:slug*-bangalore", permanent: true },
      // Location variants
      { source: "/diagnostic-lab-bengaluru", destination: "/diagnostic-lab-bangalore", permanent: true },
      { source: "/home-blood-collection-bengaluru", destination: "/home-blood-collection-bangalore", permanent: true },
      { source: "/packages/full-body-checkup-bengaluru", destination: "/full-body-checkup-bangalore", permanent: true },
      // Duplicate test intents canonical consolidation
      { source: "/apob-test-bangalore", destination: "/apob-test", permanent: true },
      { source: "/apob", destination: "/apob-test", permanent: true },
      { source: "/apob/", destination: "/apob-test", permanent: true },
      { source: "/tests/apob", destination: "/apob-test", permanent: true },
      { source: "/tests/apob/", destination: "/apob-test", permanent: true },
      { source: "/apolipoprotein-b", destination: "/apob-test", permanent: true },
      { source: "/apolipoprotein-b/", destination: "/apob-test", permanent: true },
      // Restore 287-food sensitivity panel URL (301/308 to canonical test page)
      { source: "/food-sensitivity-test-bangalore", destination: "/tests/food-sensitivity-test-bangalore", permanent: true },
      { source: "/food-sensitivity-test-bangalore/", destination: "/tests/food-sensitivity-test-bangalore", permanent: true },
      // ── QXL SEO fix kit: duplicate test, location and landing URLs ──
      // Skip the 5 sources that would conflict/loop with existing canonical rules above.
      ...qxlRedirects
        .filter(
          (r) =>
            ![
              "/cbc-test",
              "/hba1c-test-bangalore",
              "/hba1c-test",
              "/thyroid-test-bangalore",
              "/thyroid-test",
            ].includes(r.source),
        )
        .map(({ source, destination, permanent }) => ({ source, destination, permanent })),
    ]);
  },
  async headers() {
    const embedFrameAncestors =
      process.env.QXL_EMBED_ALLOWED_ORIGINS?.trim() || "'self' https://qxldiagnostics.com";
    return [
      {
        source: "/:path((?!health-tools/embed).*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(self)" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          ...cspHeaders,
          ...stagingHeaders,
        ],
      },
      {
        // Isolated embeddable calculator routes: no X-Frame-Options, explicit frame-ancestors only.
        source: "/health-tools/embed/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'self'; frame-ancestors ${embedFrameAncestors}`,
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        // Smart Health tools: no third-party code, no network calls with health values.
        source: "/health-tools/:path((?!embed).*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'self'; frame-ancestors 'none'",
          },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/health-tools",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'self'; frame-ancestors 'none'",
          },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        // Booking flow: keep out of the index, let crawlers follow links (audit P1).
        source: "/book",
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
      {
        // Patient / account / payment areas: never cached by browsers, CDNs or proxies, never
        // indexed, no referrer leakage (audit 30 Nov 2026, QXL-007 / QXL-009).
        source: `/(${PRIVATE_ROUTES})/:path*`,
        headers: PRIVATE_HEADERS,
      },
      {
        source: `/(${PRIVATE_ROUTES})`,
        headers: PRIVATE_HEADERS,
      },
      {
        source: "/images/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, must-revalidate" },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, must-revalidate" },
        ],
      },
      {
        source: "/(favicon.ico|manifest.json|robots.txt|sitemap.xml|llms.txt|llms-full.txt)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, must-revalidate" },
          { key: "Access-Control-Allow-Origin", value: "*" },
        ],
      },
      {
        source: "/(llms.txt|llms-full.txt)",
        headers: [
          { key: "Content-Type", value: "text/plain; charset=utf-8" },
          { key: "X-Robots-Tag", value: "index, follow" },
        ],
      },
    ];
  },
};

export default nextConfig;

