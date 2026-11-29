# 28 Nov 2026 audit add-ons: what was integrated

Source: `add on/qxl-seo-code-pack` and `add on/qxl-smart-health` (the "2" copy is identical).
This folder keeps the original pack (README, ALL-CODE.md, example TSX, legacy-in, Wikidata) as reference.
The example `.ts/.tsx` files here are excluded from type-check and lint; they are not live code.

## Live in the app

| Item | Where |
|---|---|
| QXL Smart Health, 45 tools + hub at `/health-tools` | source `scripts/smart-health/`, output `public/health-tools/`, rewrites + CSP in `next.config.ts` |
| Health-tools sitemap in the index | `public/sitemap-health-tools.xml`, `src/app/sitemap.xml/route.ts` |
| Facts page `/about/facts` (reads businessInfo, accreditationMaster, doctorMaster) | `src/app/about/facts/page.tsx`; linked from footer, llms.txt, static sitemap |
| No sitewide FAQPage schema (root layout + root graph) | `src/app/layout.tsx`, `src/lib/seo/schema.ts` |
| MC-10025 only on the North Hub JSON-LD node (D14) | `src/app/layout.tsx` |
| Stale 2024–2026 Kengeri validity in root Certification node | `src/lib/businessInfo.ts` now reads accreditationMaster |
| D10: `/for-doctors` only in `sitemap-b2b.xml` | `src/app/sitemap-knowledge.xml/route.ts` |
| `/book` noindex, follow (meta + X-Robots-Tag) and out of the sitemap | `src/app/book/layout.tsx`, `next.config.ts`, `sitemap-static.xml` |
| robots.txt `Host:` line removed | `src/app/robots.ts` |
| AI / search crawler hit logging (`[ai-bot]` in Vercel logs) | `src/proxy.ts` |
| Audit + tracking scripts (D10–D15) | `scripts/seo-pack/`, `npm run seo:pack:*`, data in `docs/seo/tracking/` |
| Weekly CI + Lighthouse budgets | `.github/workflows/seo-checks.yml`, `lighthouserc.json` |

Rebuild the tools after editing `scripts/smart-health/tools.tsv`: `npm run health-tools:build`.

## Needs a decision or data before code (CONFIRM)

1. **North Hub / Yelahanka address.** NABL certificate MC-10025, accreditationMaster, the footer and the
   root schema say *1st Floor, North City Specialities, Yelahanka New Town*. `businessInfo.LOCATIONS`,
   `cmsStore`, `qxl-config`, `/qxl/*` pages, `qxlAiSystemPrompt` and 30 blog schema blocks say
   *L Square, opposite RMZ Galleria Mall*. If L Square is a separate patient collection centre, name it
   so everywhere; if it is the old address, replace it. Not changed in code.
2. **Mysore Road vs Mysuru Road** (66 uses of "Mysuru Road"). Match the Google Business Profile.
3. **Self-declared `aggregateRating` 4.8 / 500** in the root LocalBusiness schema: keep only if it is
   backed by real, visible reviews.
4. **Partner names** (`/partners` page in the pack): needs each partner's written consent. Not built.
5. **PIN codes (D12):** operations fills `docs/seo/tracking/pincodes.csv`, then `npm run seo:pack:pincodes`.
6. **Smart Health tools 1–15** ("previously proposed") are not in this repo; only tools 16–60 shipped.
7. **Kannada versions of the tools**: need medical Kannada review before `/kn/health-tools`.

## Not built (already covered by existing code)

Centre pages (`/diagnostic-lab-*`, `/locations/*`), locality pages (`/locations/*`), PinChecker
(`LocalityCheckWidget`), `.in` host redirect (`next.config.ts`), WebVitals, IndexNow (`scripts/indexnow.mjs`).
The clinical test template (`TestClinicalGuide`, `test-catalogue.ts`) needs consultant-written method,
analyser, stability and scope data per test before it can replace the current test pages.

## After deploy

- Submit `https://qxldiagnostics.com/sitemap-health-tools.xml` in Search Console and Bing Webmaster Tools.
- `npm run seo:pack:audit` and `npm run seo:pack:accreditation` against the live site. The weekly CI uses
  `--fail-on-error`, so it stays red until the CONFIRM items above are resolved (retired strings such as
  "L Square" and "Mysuru Road" are flagged on purpose).
- Search Console Change of Address and Bing Site Move for qxldiagnostics.in once the domain is attached.
