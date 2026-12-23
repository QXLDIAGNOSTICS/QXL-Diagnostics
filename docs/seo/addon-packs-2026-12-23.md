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
| 16 new condition guides. **Doctor sign-off is still needed before deployment** | `src/lib/conditionsExtra.ts` |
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

## Not applied, and why

| Item | Needed first |
|---|---|
| "Medically reviewed by" + date on test pages (B10) | Each doctor's sign-off. Record it in `src/data/review-register.json` |
| Removing area + test pages | Decision D3. They are already noindex except the priority set |
| 15 data discrepancies (parameter counts, report hours, duplicate packages) | `docs/seo/tracking/data-discrepancies.csv` |
| Server-side order amount (A04) | `/book` charges the amount returned by the API, per `src/lib/api.ts`; confirm in the backend repository |
| Slot capacity, multi-patient orders, payment webhook, database schema, LIS | Backend repository and its database; the pack code assumes a new PostgreSQL backend |
| 562xxx serviceable PINs | Operations' confirmed list |
| Homepage section removal and mobile bar test | Owner's choice of sections; the pack asks for a two-week A/B test |
| Patient reviews | Real Google Business Profile data |
| Pack robots.txt, llms.txt and FAQ copy that cite MC-6849, 60-minute pickup, unconditional free collection or `www` | Not used: they contradict current site facts |

## Re-run the audit

    npm run build && npx next start -p 4310
    node scripts/seo-pack/site-audit.mjs http://localhost:4310
