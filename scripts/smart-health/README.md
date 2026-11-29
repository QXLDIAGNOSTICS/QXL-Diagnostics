# QXL Smart Health — 45 interactive tools (16–60)

Clinical-review-confirmed deployment candidate 1.0.0 · 28 November 2026 · QXL Diagnostics Super Speciality Lab, Bengaluru

Medical reviewer: Dr Shantakumar Muruda, MD (Medical Biochemistry), Senior Consultant Biochemist and Founder & CEO, QXL Diagnostics Super Speciality Lab, Bengaluru. On 28 November 2026, the reviewer confirmed in chat that clinical validation was completed with reference to standard medical textbooks and medically reviewed online content. This records the reviewer’s attestation, not independent clinical verification by the code generator. Retain the clinical review record and reference cases. Technical acceptance and live deployment remain pending.

## Quick start (no npm dependencies)

```sh
QXL_CLINICAL_RELEASE=1 QXL_REVIEW_DATE=2026-11-28 QXL_BASE_URL=https://www.qxldiagnostics.com python3 build.py
node tests.mjs
python3 -m http.server 8080 --directory public
```

Visit http://localhost:8080/health-tools/ . All 45 pages are static HTML with browser-side JavaScript. The build uses standard Python; CairoSVG is optional (raster social image generation). A raster social image is already included. The included `public/` is an indexable deployment candidate with medical reviewer attribution and a public sitemap. Complete integration, privacy, security and browser release checks before deployment. A plain `python3 build.py` intentionally regenerates a noindex staging version. Serve via HTTP(S), not file://.

### Integration with qxldiagnostics.com

1. Back up current routes and check whether `/health-tools/` already exists. Merge the new hub without removing the existing 1–15 tools. No source repo or CMS access was available for this project. This is a framework-neutral static implementation, not a patch tested against QXL's actual application framework.
2. Copy `public/health-tools/` into the site's static web root; configure the reverse proxy/router to serve `index.html` on each directory route *before* the SPA fallback. Ensure `.mjs` is served as JavaScript (`text/javascript` or `application/javascript`) and JSON/SVG/PNG with correct MIME types. Keep paths under `/health-tools/` or adapt asset/link paths in `build.py` consistently. If QXL uses Next.js or another SSR framework, use `tools.json` for static routes, import `engine.mjs` into client components, and preserve rendered explanatory HTML, canonical tags and schema server-side. Replace the header/footer with existing QXL components only after privacy review.
3. Confirm the canonical hostname (www versus apex) against the live site; `QXL_BASE_URL` defaults to https://www.qxldiagnostics.com. Redirect duplicate host and slash variants with 301s; no duplicate canonicals. Verify `/packages`, `/book`, and QXL WhatsApp contact. Current candidate uses the general catalogue rather than invented package IDs, prices or test IDs. Map tests to live catalogue IDs in a separately reviewed mapping, and do not auto-add tests to cart. The public catalogue link is a general navigation link, never a mandatory next step.
4. Add navigation links from homepage, footer, related speciality/test pages and educational content. Create links to each individual tool. Existing tools 1–15 must be reconciled with the hub by the developer.
5. Use QXL's official logo asset (not supplied as a file in this request). The supplied original vector is a stylised South Indian adult woman, not a photograph of a real patient or doctor. Do not imply endorsement. Original SVG and PNG may be used with the project; no third-party stock photo was embedded. Add diverse original or properly licensed visuals to specific pages if desired. Keep visible alt text accurate; decorative images should have empty alt text.
6. Clinical review record: retain the reviewer’s confirmation and supporting evidence for thresholds, patient populations, exclusions, Indian screening policies, urgent referral language, applicability, assay and unit limitations, pregnancy scope and medication warnings. Retain the source citations and relevant textbook chapter details from the reviewer’s clinical review. The code generator has not independently inspected chapter/page contents. Do not claim an exact chapter or guideline endorsement without verification. STOP-Bang is not reproduced: this candidate uses a non-scored educational questionnaire to avoid licensing concerns. Check intellectual property and local legal/regulatory requirements before commercial launch.
7. Privacy: no API, third-party libraries, tracking pixels, cookies, storage, or health-value network transmission are implemented in the standalone tool pages. Disable existing site's session replay, analytics form capture, ad pixels, query-string health parameters and error logging of inputs on these routes. Do not place medical answers in WhatsApp prefill, referrers or share URLs. Link to privacy notice; separately obtain explicit consent for future accounts/reminders. Review applicable DPDP obligations with counsel. Set a restrictive CSP, at minimum `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'self'; frame-ancestors 'none'` on standalone routes, test in browser, adjust only if necessary for integration. Inline JSON scripts are data, not executable. Use HTTPS, strict referrer policy and no third-party assets.
8. Full QA: run supplied tests; add clinician-authored reference cases and regression tests (each boundary, pregnancy exception, high-risk situation, wrong unit, medication, symptom triage). Run mobile/desktop browser end-to-end tests, screen reader, accessibility and Core Web Vitals. Test with JavaScript disabled (button remains disabled), refresh, back/forward, cross-origin requests, form clearing, mobile date picker, locale, daylight/date behavior. The current tests are engine and static HTML checks only, not clinical validation or browser automation.
9. To reproduce the release build using the date of the reviewer’s confirmation (update the date only after a subsequent review):

```sh
QXL_CLINICAL_RELEASE=1 QXL_REVIEW_DATE=2026-11-28 QXL_BASE_URL=https://www.qxldiagnostics.com python3 build.py
node tests.mjs
```

Deploy reviewed output to the site. Merge `public/sitemap-health-tools.xml` into the existing sitemap index, only after pages respond 200 and canonical URLs agree. If returning to staging, delete any stale public sitemap. Never publish `noindex` pages in the live sitemap. Verify actual reviewer attribution, then notify search engines. Do not submit patient-specific results or private URLs.

## Search engine and AI discoverability

All 45 pages have individual H1, descriptive title, meta description, canonical, static explanatory content, formula or method, limitations, references, related links, visible Kannada topic label, and MedicalWebPage/WebApplication/BreadcrumbList JSON-LD. Open Graph title, description and image and social card metadata included. Schema must reflect visible content; no fake reviews, no fabricated author or ratings. The medical reviewer schema is emitted only on explicit release. `social-campaigns.csv` contains one 30-second storyboard and direct URL per tool; publish only after the corresponding page is live. VideoObject schema should be added only when a real video and transcript exist, with verified upload date, duration and thumbnail URL. No videos are rendered by this deliverable.

| Surface | Implementation / verification |
|---|---|
| Google Search, Gemini, Google AI Search | Google Search Console sitemap and URL Inspection; check rendered HTML, canonical, mobile usability, CWV and indexing. Google AI search features rely on ordinary search eligibility and high-quality content; no special AI markup or ranking guarantee. |
| Bing, Yahoo, DuckDuckGo, Copilot | Bing Webmaster Tools, sitemap, URL inspection, IndexNow for changed URLs; test Yahoo and DuckDuckGo separately because their index sources and features vary. |
| ChatGPT | Permit OAI-SearchBot on public reviewed pages; GPTBot training controls are independent; monitor referral traffic and citations. |
| Perplexity | Check current official Perplexity crawler documentation, robots and CDN/WAF rules; test source citations in neutral prompts. |
| Claude | Check Anthropic's current search/retrieval crawler documentation; distinguish search from model training; no guarantee of citation. |
| Grok | Check xAI's current published crawl/search access policies and external search indexing. |
| Meta AI | Check current Meta public crawler policies and Facebook/Instagram link previews; search and training permissions are separate. |
| DeepSeek | Verify public search functionality and sources per mode, rather than inventing a crawler or guaranteed submission endpoint. |

Robots: preserve all existing privacy exclusions. Do not replace robots.txt wholesale. Make sure Googlebot, Bingbot and OAI-SearchBot are not blocked from public approved tool pages; robots.txt is not an access-control mechanism. Keep internal reports, booking forms with identifiers, patient portals and staging deployments authenticated. WAF should not challenge verified crawlers; verify published IP ranges if supported. For other AI engines verify official user-agent names and policies first. No llms.txt is required for indexing and no prompt injection text should be published. If an existing llms.txt is maintained, add simple human-readable links after approval.

References for SEO: https://developers.google.com/search/docs/appearance/ai-features ; https://developers.google.com/search/docs/fundamentals/ai-optimization-guide ; https://developers.openai.com/api/docs/bots ; https://www.bing.com/webmasters/ ; https://www.indexnow.org/ .

Kannada: the generated pages include Kannada topic names (drafts), not full translated questions or outputs. Translate all visible content, input labels, decision logic messages and medical terms with a medical Kannada reviewer before launching `/kn/health-tools/...`. Emit separate canonical URLs and reciprocal `hreflang="en-IN"`, `hreflang="kn-IN"` and suitable x-default only after both language versions are live. Do not advertise full Kannada functionality yet. Avoid machine-generated keyword stuffing or near-duplicate location doorway pages.

Measurement: use Search Console and Bing impressions/clicks, public AI citation sampling, organic visits and privacy-safe aggregate counts. Do not send medical values, symptoms, classifications, test choices or patient identifiers to advertising platforms. No GA4 events are shipped intentionally. If aggregate counts are added, review privacy and consent; avoid user-level health-related remarketing and sensitive URL tracking. Rank/AI visibility cannot be guaranteed.

## Clinical references and decisions

See each page for linked primary studies or guideline landing pages and the two background textbooks. Selected checks: ADA Standards of Care 2026 (diagnosis); NLA 2024 and ACC/AHA 2026 dyslipidemia; KDIGO 2024 CKD; CDC sleep; ICMR–NIN 2024 protein reference; ACOG pregnancy dating; Indian NHM cervical and antenatal programmes; USPSTF CRC 2021 and osteoporosis 2025; ACS 2026 prostate guideline alongside USPSTF; NICE B12 and heavy menstrual bleeding; BSG 2026 coeliac. Some references are broad guideline landing pages; retain exact recommendation references in the internal clinical review record. Screening guidelines from the US/UK are labelled as international discussion aids, not Indian policy. No unvalidated probabilities or automatic broad panels. All questionnaires use explicitly answered fields. Some numeric tools use approximate or population equations; these are not diagnostic measurements. All numerical and date inputs are range-checked; clinical review confirmed by the designated reviewer; ongoing clinical regression review is recommended after changes.

Shared ChatGPT link provided by sponsor opened to a sign-in/shared-content shell without the conversation body; this candidate uses the current conversation's complete list instead. No live deployment or changes to website have been performed.

## Files

- `tools.tsv` — edit the 45 clinical content definitions here (pipe-separated, field syntax in build.py).
- `engine.mjs` — calculation and decision logic, no dependencies.
- `client.mjs` — event handling, required input and output rendering.
- `build.py` — static page generation, metadata, structured data and campaign manifest.
- `style.css`, `woman.svg` — responsive styling, original illustrative artwork.
- `tools.json` — generated machine-readable tool catalogue.
- `public/health-tools/` — prebuilt indexable deployment candidate HTML pages and assets.
- `tests.mjs` — engine tests, known examples, invalid input tests and urgent conditions.
- `sitemap-health-tools.xml` — release sitemap (submit only after live deployment and URL verification).
- `social-campaigns.csv` — 45 campaign scripts, captions, links and visual direction.
