# QXL Diagnostics — SEO / AEO developer code pack (Nov 2026)

Copy-paste implementation for the audit "QXL Diagnostics Bangalore Search & AI Visibility Audit".
Stack assumed: Next.js App Router on Vercel, TypeScript, path alias `@/*` → project root, Node 20.

**Rule zero:** every public fact (address, phone, NABL number, hours, prices, TAT, PINs) comes from ONE
file (`lib/site-facts.ts`, the tests catalogue, `data/pincodes.csv`). Never type a fact into a page.
Search `CONFIRM` in this pack: those values must be checked by Dr. Muruda before deploy.

---

## 1. Order of work

| Week | Do | Files |
|---|---|---|
| 1 | Confirm facts; add single source of truth; kill sitewide FAQ schema; fix MC-6849 everywhere | `lib/site-facts.ts`, `lib/schema.ts`, `components/JsonLd.tsx`, `app/layout.example.tsx` |
| 1 | 301 qxldiagnostics.in → .com; legacy paths; noindex /book; security headers | `legacy-in/*`, `next.config.example.mjs`, `scripts/reconcile-legacy.mjs` |
| 1 | Verify Search Console, Bing Webmaster Tools, Meta domain; submit sitemap; IndexNow | `app/layout.example.tsx`, `scripts/indexnow.mjs` |
| 2 | Homepage H1 + metadata; sitemap dedupe; measure CWV baseline | `app/page.example.tsx`, `lib/sitemap-builder.ts`, `scripts/psi-benchmark.mjs` |
| 2–3 | Test-page template (clinical guide, price box, references, accreditation statement) | `lib/test-catalogue.ts`, `components/TestClinicalGuide.tsx`, `PriceBox.tsx`, `References.tsx` |
| 2–3 | Centre pages + Google Business Profiles; PIN serviceability | `app/centers/[slug]/page.tsx`, `app/api/serviceability/route.ts`, `components/PinChecker.tsx`, `scripts/verify-pincodes.mjs` |
| 3–4 | Performance: GTM, Cloudinary, chat widget, maps | `components/CldImage.tsx`, `LazyAssistant.tsx`, `MapFacade.tsx`, `WebVitals.tsx` |
| 4–6 | Locality pages, /for-doctors services, /partners, Kannada | `app/home-blood-collection-bangalore/[locality]/page.tsx`, `data/localities.ts`, `app/for-doctors/ClinicianServices.tsx`, `app/partners/page.tsx` |
| 4 → | Weekly CI checks + rank and AI tracking | `.github/workflows/seo-checks.yml`, `scripts/seo-audit.mjs`, `scripts/validate-accreditation.mjs`, `scripts/track-serp.mjs`, `scripts/track-ai.mjs` |

---

## 2. Tickets D10–D15 (runbook)

**D10 · Residual duplicate /for-doctors sitemap URL**
1. Find it: `node scripts/seo-audit.mjs --site https://qxldiagnostics.com --out seo-audit.csv` → read `seo-audit-sitemap.csv` (rows "DUPLICATE sitemap URL" name both child sitemaps).
2. Fix: build every child sitemap through `dedupeGroups()` in `lib/sitemap-builder.ts` (`app/sitemap-route.example.ts`). Put `b2b` before `static` so `/for-doctors` lives only in `sitemap-b2b.xml`. `normalizeUrl()` also collapses `/for-doctors/`, `?ref=` and `www.` variants.
3. Done when the audit prints `duplicates: 0` and lastmod values are real update times (not all 2026-10-20).

**D11 · Complete historical clinical page reconciliation**
1. Export every old URL: Search Console → Pages (both .in and .com properties) + Links → Top linked pages; and the old WordPress sitemap while it is up.
2. `node scripts/reconcile-legacy.mjs --old old-urls.txt --old-sitemap https://qxldiagnostics.in/wp-sitemap.xml --site https://qxldiagnostics.com`
3. Review `reconcile.csv`. For each `needs_review=yes` clinical page: map to the closest current page, recreate it as a reviewed test/condition page, or let it return 410. Edit `redirects/legacy-redirects.json`, then deploy (`next.config` reads it) and paste `legacy-in/htaccess-rules.txt` above the catch-all in `legacy-in/.htaccess`.
4. To return 410 for retired pages, add to `middleware.ts`: `if (GONE.has(req.nextUrl.pathname)) return new NextResponse(null, { status: 410 });`
5. Done when every old URL is 200 (live), one 301 hop, or 410 — none 404 — and Search Console Change of Address is filed.

**D12 · Verify all 55 displayed PIN codes against actual serviceability**
1. Operations fills `data/pincodes.csv` (one row per PIN; `verified_on` = date the ops lead confirmed it; example rows are placeholders).
2. `node scripts/verify-pincodes.mjs --csv data/pincodes.csv --site https://qxldiagnostics.com --all --postal --emit data/pincodes.json`
3. Fix every row in `pincode-check.csv`: shown-but-not-served PINs come off the site; served-but-not-shown go on.
4. Replace any hard-coded PIN list in pages with data from `data/pincodes.json` (`/api/serviceability`, `PinChecker`, locality pages).

**D13 · Measure Core Web Vitals**
1. Lab, now: `PSI_KEY=... node scripts/psi-benchmark.mjs` (QXL vs Orange Health, Redcliffe, Metropolis, Aster, Dr Lal).
2. Field, ongoing: mount `components/WebVitals.tsx` in the layout; in GTM create Custom Event trigger `web_vitals` → GA4 event `web_vitals` with params `metric_name, value, rating, page_path`. Search Console → Core Web Vitals for CrUX.
3. CI: `lighthouserc.json` + `.github/workflows/seo-checks.yml` (fails on CLS > 0.1, a11y < 90, SEO < 95).
4. Targets (mobile, p75): LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.

**D14 · Validate facility-specific and test-specific accreditation schema**
1. Facility: credentials live ONLY on each lab node (`location()` in `lib/schema.ts`, `hasCredential.identifier` = that lab's number).
2. Test: catalogue `scope[]` per facility (`performedHere`, `inNablScope`) drives the visible sentence (`accreditationStatement()`) and `availableTest` back-links. Never claim NABL for an out-of-scope assay.
3. Validate: `node scripts/validate-accreditation.mjs --site https://qxldiagnostics.com --certs scripts/certs.json --catalogue catalogue.json` (export `/api/tests-catalogue` to `catalogue.json` in the shape the script header describes). Also paste 3 URLs into https://validator.schema.org and Google's Rich Results Test.

**D15 · Independent ranking and AI recommendation measurement**
1. Rankings from Bengaluru on Google (mobile + desktop), Bing, Yahoo, DuckDuckGo: `SERPAPI_KEY=... node scripts/track-serp.mjs --keywords tracking/keywords.txt` → `tracking/serp-history.csv` (organic position, local pack, AI Overview present / cites QXL).
2. AI answers: `node scripts/track-ai.mjs` with OpenAI, Anthropic, Gemini, Perplexity keys → `tracking/ai-history.csv` + raw `tracking/ai-answers.jsonl`.
3. Copilot, Grok, Meta AI, DeepSeek (no comparable grounded API): log monthly by hand in `tracking/manual-ai-log.csv`, logged out, location on, screenshot each.
4. Report monthly: share of prompts naming QXL, share citing qxldiagnostics.com, facts-correct rate, top competitor named.

---

## 3. Engine-by-engine checklist

| Engine | Ship this | Code |
|---|---|---|
| ChatGPT | OAI-SearchBot reaches every page (no WAF/bot challenge); original clinical content; numbered references | `middleware.ts` (log bot hits), `audit-checks.sh` (status per bot UA), `TestClinicalGuide.tsx`, `References.tsx`; Bing work below |
| Gemini / AI Overviews | Google fundamentals: Search Console, sitemap, CWV, one H1, page-specific schema, named medical reviewer | `app/layout.example.tsx` (verification), `schema.ts` `testPage()` (reviewedBy, lastReviewed), `WebVitals.tsx` |
| Copilot (also Yahoo, DDG) | Bing indexability: Bing Webmaster Tools, sitemap, IndexNow, Bing Places, Site Move for .in | `msvalidate.01` in layout, `scripts/indexnow.mjs`, `public/<key>.txt` |
| Perplexity | Evidence-based pages with clear references and dates; PerplexityBot allowed | `References.tsx`, `citation` in `testPage()`, visible "Last reviewed" date |
| Claude | Public crawlable HTML (no facts behind JS/login); a facts page; consistent llms.txt; inbound links (Claude uses Brave Search) | `public/llms-facts-block.md`, `/about/facts` page from `site-facts.ts` |
| Grok | Verified, consistent X account; genuine medical education posts by named doctors | `twitter.site` in layout metadata, X URL in `ORG.sameAs` |
| Meta AI | Website, Facebook and Instagram show identical name, address, phone, hours; domain verified | `facebook-domain-verification` in layout, correct OG tags, FB/IG in `ORG.sameAs` |
| DeepSeek | Accessible multilingual, structured facts: Kannada pages with hreflang; plain HTML tables of facts | `alternates.languages` in `page.example.tsx`, at-a-glance table in `TestClinicalGuide.tsx` |

---

## 4. Competitor differentiation builds

| Beat | With | Files |
|---|---|---|
| Metropolis (advanced test pages) | Assay-specific clinical guidance: method + analyser, sample stability, interferences, reflex rules, facility + NABL scope, reviewer | `lib/test-catalogue.ts`, `components/TestClinicalGuide.tsx` |
| Redcliffe (cheap prices, locality pages) | All-in transparent price with "price checked" date; locality pages with real facts | `components/PriceBox.tsx`, `data/localities.ts`, locality page |
| Aster Labs (network) | Hyperlocal clinical + home-collection content: hub, first slot, TAT, landmarks, partner facilities | `app/home-blood-collection-bangalore/[locality]/page.tsx` |
| Apollo Diagnostics (ecosystem) | Better local booking: PIN check with hub/slot/TAT, WhatsApp hand-off; speciality hubs | `components/PinChecker.tsx`, `app/api/serviceability/route.ts` |
| Neuberg (reference lab) | Clinician services: consults, test directory, critical values, pickup, HLM, referral | `app/for-doctors/ClinicianServices.tsx`, `clinicianServicesPage()` |
| Anand Diagnostic (heritage) | Digital accessibility (Lighthouse a11y ≥ 90 in CI), bilingual pages, public partner list | `lighthouserc.json`, `alternates.languages`, `app/partners/page.tsx` |

---

## 5. robots.txt — two edits only (the rest is good)
- Delete the `Host:` line (only Yandex used it).
- Leave `/book` crawlable for now so crawlers see its `noindex` header; add `Disallow: /book` after it has dropped out of the index.

## 6. Other one-off tasks
- Wikidata: `wikidata-quickstatements.txt`.
- llms.txt: paste `public/llms-facts-block.md` at the top.
- After .in redirects are live: Search Console → Settings → Change of address; Bing Webmaster Tools → Site Move.

## 7. Verify (run before and after)
```bash
bash audit-checks.sh
node scripts/seo-audit.mjs --site https://qxldiagnostics.com --out seo-audit.csv
node scripts/validate-accreditation.mjs --site https://qxldiagnostics.com --certs scripts/certs.json
```
