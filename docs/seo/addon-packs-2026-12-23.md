# Add-on packs: what was applied, 23 Dec 2026

Source: the git-ignored `add on/` folder (six packs and three loose files).

## Already on the site before this change

- QXL 2: 118 `/test-guides` pages and 147 inserts on existing pages.
- qxl-home-collection-seo: area, area + test, price and FAQ pages, sitemap and llms files.
- qxl-diagnostics-seo-geo-bangalore: all 347 areas are covered by the home-collection data.
- Transformation 2027: search synonyms, "already included" cart notice, refund policy, editorial policy,
  package list schema, speciality hubs, security headers.
- Loose files: free-collection progress bar, alternate names.

## Applied in this change

| Pack finding | Change |
|---|---|
| A02 price mismatch | LFT, KFT, vitamin D and B12 page copy and the condition-page cards now read catalogue prices (`src/lib/seoPages/cataloguePrice.ts`) |
| A05 FAQ schema | Blog FAQ schema lists only questions visible on the page |
| B03 PIN check | 562xxx PINs are told "we will confirm" instead of "outside Bengaluru" |
| B12 titles | Own title, description and canonical for five pages that reused the homepage title |
| B15 locations | Breadcrumb schema on every area page |
| Pilot: visit total | Test pages below the free threshold show test + collection total |
| Links | Internal links point to final URLs; broken links on condition pages fixed |
| `/corporate` | Placeholder page removed; redirects to `/corporate-health-packages` |
| Monitoring | Keyword, prompt, KPI and review sheets in `docs/seo/tracking/`; audit in `scripts/seo-pack/site-audit.mjs` |

## Second pass, 23 Dec 2026: more pages and stronger audit results

| Change | Where |
| --- | --- |
| 28 new condition guides. **Doctor sign-off is still needed before deployment** | `src/lib/conditionsExtra.ts` |
| Full test price list at `/home-test-price`, built from the catalogue. Replaces the `/test-directory` placeholder, which redirects to it | `src/app/home-test-price/page.tsx` |
| 98 addresses the packs use, which returned 404, now redirect to the matching page | `src/config/redirects.json` |
| JSON-LD that was added by JavaScript is now in the server HTML, so crawlers that do not run scripts can read it | `<Script>` to `<script>` across `src/` |
| Share image on every page (was missing on 1,265) | `src/lib/seo/ogImage.ts` |
| Titles and descriptions fitted to search-result length, without cutting words in titles | `src/lib/seo/title.ts`, `description.ts` |
| Breadcrumb schema on hand-written, Kannada, speciality and blog pages | `src/components/qxl/BreadcrumbLd.tsx` |

## Third pass, 23 Dec 2026: owner asked for everything

| Change | Where |
| --- | --- |
| All proposed duplicate-page redirects are applied, on the owner's instruction and without Search Console data. To undo one, delete its entry | `src/config/redirects.json` (reason "owner asked for all proposed redirects") |
| 871 `/specialities/<test>` addresses open that topic inside the test guides instead of being thin copies | `src/config/speciality-topic-redirects.json`, `src/proxy.ts` |
| Homepage follows the pack's keep/remove table: two promo sliders and the moving ticker removed, 3 hero slides, 4 collection steps, map loads on click | `src/components/HomeClient.tsx`, `LifestyleHeroSlider.tsx`, `HomeCollectionSection.tsx` |
| Hard-coded reviews labelled "Google" removed. Only reviews published in the admin panel show | `src/components/ReviewsSection.tsx` |
| Mobile bar: Home, Search, Book, Cart, Reports. Ask AI is in the Help button | `src/components/Header.tsx` |

Payment orders, signature check, Razorpay webhook, slot rules, LIS sync and patient records already exist on the `backend` branch, so the pack's sample routes were not copied here.

## Recheck against the folder, 23 Dec 2026

Confirmed present: all 1,000 QXL 2 topics on 251 pages, all 347 and 323 localities, all 174 FAQs, all keyword and AI-prompt target pages.

| Gap found and closed | Where |
| --- | --- |
| Package comparison table (T11) | `src/components/qxl/PackageCompare.tsx` |
| Booking funnel events: add_to_cart, search, begin_checkout, purchase, payment_failed. Counts only, no test names | `src/lib/qxl/analytics.ts` |
| Sort menus on `/book` had no label (B05) | `src/app/book/page.tsx` |
| The prescription popup on `/book` showed "submitted" but sent nothing. The button now opens the working upload page | `src/app/book/page.tsx` |

Still open from the packs: therapeutic drug monitoring hub (the pack says confirm the test menu first), merging duplicate packages (B08), evidence for struck-through prices (B09), Google Translate widget (C03), AI training-crawler policy (D2), family booking in one order (B06).

## Full crawl, 23 Dec 2026

All 1,625 sitemap URLs on a local build return 200 with one h1, own title and description, self canonical, share image and valid JSON-LD.

| Change | Where |
| --- | --- |
| Package comparison: "Add to cart" and "Details" under each column, larger tap targets, keyboard focus ring | `src/components/qxl/PackageCompare.tsx` |
| 35 health-tool pages had a meta description under 110 characters; a standard context line is appended (page text unchanged) | `scripts/smart-health/build.py`, `public/health-tools/` |
| Audit read child sitemaps from the live site even when pointed at a local build, and reported FAQs with an apostrophe as hidden | `scripts/seo-pack/site-audit.mjs` |

The audit's only remaining failures are the "Medically reviewed by" checks on five test pages (B10, below). 97 titles are longer than 65 characters because words are never cut; they were left as they are.

## Owner instructions and second crawl, 23 Dec 2026 (evening)

| Change | Where |
| --- | --- |
| Beta HCG (quantitative) is ₹550 | `src/lib/masterCatalogue.ts` |
| Home collection charge is ₹220 on orders of ₹1,000 or less (was ₹150) | `src/data/facts.json` (`chargeInr`), AI prompts, `public/llms.txt`, `public/llms-full.txt`, QXL Collect portal |
| `/book` showed a test twice when the admin panel holds a second entry for it (30 cases). Each test now shows once; where the two entries differ in price, the one matching the site's price list is sold | `src/app/book/page.tsx` |
| 16 repeated entries whose prices disagree with the site's, for the owner to settle in the admin panel | `docs/seo/tracking/repeated-tests-price-conflicts.csv` |
| Links that pointed at redirected or missing pages now go straight to the final page (homepage carousel, area lists, doctor list, links inside blog articles); blog links to our own site open in the same tab | `MostBookedTestsCarousel.tsx`, `locations/[slug]/page.tsx`, `doctors/page.tsx`, `blog/[id]/page.tsx` |
| Screen-reader labels on booking, callback, search and HIV-calculator fields | 15 component files |
| Footer links to five service pages no other page linked to | `src/components/Footer.tsx` |

Every page the packs expect was checked against a local build: 118 test-guide pages, all 1,000 topics on 251 pages, 221 keyword target pages, 21 FAQ and home-collection hubs, and all 347 areas.

| Gap found in that check | Change |
| --- | --- |
| 30 BBMP ward names in the area list had no page | They now have one, noindex and out of the sitemap (`src/home-collection/lib/indexing.ts`) |
| 31 alternate spellings ("J P Nagar", "Madivala") returned 404 | They redirect to the area's page (`next.config.ts`, built from the aliases in `localities.ts`) |
| 4 area addresses used by the Number One pack returned 404 | Redirects in `src/config/redirects.json` |

The geo pack's `/<test>-in-<area>` addresses were never live; the same content is at `/blood-test-at-home/<area>/<test>`.

**Needs the backend:** online payments add the server's `HOME_COLLECTION_FEE` (150 in the backend's `.env.example`). Set it to 220 on the server, or card payments will charge ₹150 while the site says ₹220.

New loose files in `add on/` (Dr Suhas card, FAQ review copy, `labMetadata.ts`, the "(1)" copies) were checked: their content is already on the site. `labMetadata.ts` still says ₹150 and was not used.

## Not applied, and why

| Item | Needed first |
|---|---|
| "Medically reviewed by" + date on test pages (B10) | Each doctor's sign-off. Record it in `src/data/review-register.json` |
| Removing area + test pages | Decision D3. They are already noindex except the priority set |
| 15 data discrepancies (parameter counts, report hours, duplicate packages) | `docs/seo/tracking/data-discrepancies.csv` |
| Server-side order amount (A04) | `/book` charges the amount returned by the API, per `src/lib/api.ts`; confirm in the backend repository |
| 562xxx serviceable PINs | Operations' confirmed list |
| Patient reviews | Real Google Business Profile data |
| Pack robots.txt, llms.txt and FAQ copy that cite MC-6849, 60-minute pickup, unconditional free collection or `www` | Not used: they contradict current site facts |

## Re-run the audit

    npm run build && npx next start -p 4310
    node scripts/seo-pack/site-audit.mjs http://localhost:4310
