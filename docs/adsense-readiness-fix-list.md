# AdSense readiness fix list

**Status:** The previously completed trust, metadata, image-loading, and social-image fixes are build-verified and deployed to Cloudflare Pages (latest known preview: `https://33072ceb.hellomacha.pages.dev`). The working tree still contains uncommitted changes. No calculator noindexing or article consolidation has been deployed. The October 25, 2026 email only says the site is not ready; it does not identify a policy issue. The current issue details in AdSense's Sites page have not been provided.

## 1. Confirm the review status

- [ ] In AdSense, open **Sites** and record the current status and any specific issue labels or explanations for hellomacha.com.
- [ ] Check whether the October 25 review is still the latest review or whether a newer status is available.
- [ ] Confirm whether AdSense explicitly labels the issue “Low value content.” That wording was not present in the email shared so far.
- [ ] Do not assume traffic volume or any one item below caused the rejection.

## 2. Verify and correct trust disclosures

- [x] Add an affiliate/referral disclosure near the top of article pages and align the homepage and editorial policy with the site’s affiliate and sponsorship practices.
- [x] Replace blanket hands-on-testing claims on the editorial policy and author profiles with a distinction between documented research and testing actually performed.
- [ ] Audit individual product articles for unsupported “tested” or “reviewed” claims; remove or substantiate them.
- [x] Normalize known Sivarama Krishna author-name variants in rendered article bylines and structured data to match the author profile.
- [ ] Verify author credentials and the About page. State professional registrations only if current and verifiable.
- [ ] Do not publish identifiable client examples without permission. Use properly anonymized real examples only when they cannot identify a client; otherwise use clearly labeled hypothetical examples.

## 3. Improve article accuracy and originality

- [x] Correct the Money Management article’s title and introduction to match its 11 numbered tips, make the 30-day plan a separate section, and expand its emergency-fund FAQ answer.
- [ ] Check the reported duplicated lists and invisible characters in the Money Management article.
- [x] Make a first-pass structural comparison of the 13th- and 14th-generation laptop articles. Both contain overlapping Lenovo LOQ RTX 5050/5060 product cards and a repeated payment-guide section, but their generation-specific sections and product details differ. This is not enough evidence to merge the full articles.
- [x] Make a first-pass structural comparison of the TV guides. Product cards recur across 4K, OLED, QLED, and power-efficiency guides, while the sections and selection criteria differ. No articles have been merged.
- [ ] Decide whether to retain the separate guides with more unique analysis or consolidate specific overlapping product reviews. Preserve relevant URLs with appropriate redirects if consolidation is approved.
- [ ] Remove unsupported audience-distribution figures from the Slice Bank article or cite a credible source and explain the methodology.
- [x] Remove the repeated generic source boilerplate; only article-specific source lists are displayed.
- [x] Remove the generated site-wide “last editorial review” date; article headers now distinguish publication dates from recorded update dates.

## 4. Verify image rights and presentation

- [ ] Inventory externally hosted images and identify the rights and permitted use for each one.
- [ ] Replace images whose rights or permitted embedding cannot be established. Do not treat hotlinking or a search thumbnail as proof of permission.
- [ ] If using affiliate-program product images, check the program’s current image-use rules and use an approved method.
- [x] Generate a 1200×630 PNG social share image from the existing site artwork and point Open Graph and Twitter/X metadata to it.

## 5. Check site and URL behavior

- [x] Verify CMS publishing: a successful publish saves the article in D1, POSTs the Cloudflare Pages deploy hook, and returns HTTP 202 with `rebuildStarted: true`. No VS Code/Git commit is part of this flow. If the hook is missing, publish returns 503; if starting the rebuild fails, the article remains published and the API returns 502.
- [ ] Open the Terms page directly and confirm its body is present in the rendered page, not just in source or a search snippet.
- [ ] Check the PhonePe URL’s live HTTP response, canonical URL, sitemap inclusion, and any redirect. Fix or remove stale references as appropriate.
- [ ] Check the footer contact address and use a stable, site-appropriate contact address if desired.
- [ ] Use one consistent author name in bylines and structured metadata.
- [x] Check URL variants. `http://hellomacha.com` reaches the apex HTTPS URL in one redirect; slashless article URLs are served directly and trailing-slash article URLs redirect once to the slashless URL. `https://www.hellomacha.com/` currently serves a 200 response without redirecting, although its canonical tag points to `https://hellomacha.com`.
- [ ] Add a Cloudflare zone-level redirect for `www.hellomacha.com` to `https://hellomacha.com`, preserving the requested path and query string. A Pages middleware was tested but the current `public/_routes.json` only sends `/api/*` through Functions; expanding it to every route would add function execution to static-page and asset requests, so it is not the preferred fix.

## 6. Make scope and indexing decisions deliberately

- [ ] Decide whether HelloMacha should remain a broad publication or focus on Indian personal finance.
- [ ] Before removing or noindexing US calculators or unrelated reviews, review their traffic, links, and usefulness. Source metadata identifies 42 US-region calculators, including FHA/VA mortgages, 401(k), Social Security, IRA/Roth IRA, US tax, and USD-denominated loan tools. Plan redirects or canonical handling for any URLs that change.
- [ ] Do not delete pages or apply broad noindex rules until this review and the site-owner decision are complete.

## 7. Technical audit still pending

The user-reported audit says it crawled 19 of 176 sitemap URLs, scored on-page SEO at 99.7/100, found response times of 115–300 ms, mobile LCP of 16.6 seconds, desktop LCP of 2.2 seconds, desktop CLS of 0.28, and about 0.6 seconds spent on redirects. These results have not been independently reproduced here; the crawl covers only a subset, and its test date, page list, and measurement method were not supplied.

- [ ] Save the audit's tested URLs, date, device profiles, and whether LCP/CLS are field or lab measurements. Reconcile its 176-page sitemap count with the current sitemap.
- [ ] Re-run mobile and desktop performance checks on representative templates: homepage, article, calculator, and policy page.
- [ ] Identify the actual LCP element on the homepage and article templates. Resize/compress it and serve an appropriate responsive format; set intrinsic width and height on images to reduce layout shift.
- [ ] Treat the integrated-browser homepage probe as a limited lab observation, not a replacement for the supplied audit: one run reported LCP around 2.14 seconds and CLS 0.344, while viewport and buffered measurements were not consistent across reloads. The LCP element was not identified.
- [x] Mark MDX article-body images lazy-loaded and asynchronous, and prioritize the article’s featured image. This is a source-level improvement, not a measured LCP fix.
- [ ] Prioritize the above-the-fold/LCP image rather than lazy-loading it. Lazy-load below-the-fold images, and verify any third-party images can be served reliably and legally.
- [ ] Investigate the reported desktop CLS and verify fixes against a repeat measurement.
- [ ] Run mobile usability, accessibility, layout, and color-contrast checks; the reported audit did not cover color/contrast.
- [ ] Treat the reported 99.7 SEO score and zero broken links as results for the crawled sample, not proof that all 176 pages are clean.
- [ ] The requested OpenSEO connector is not available in the current session, so no OpenSEO audit has been run here.

## 8. Content decisions to make after verification

- [ ] Review calculators individually for distinct audience, assumptions, examples, and useful explanation. Do not blanket-noindex US or template-like calculators without reviewing their value and URL impact.
- [ ] Add firsthand examples only when they are genuine and safe to share. Do not invent client experience or disclose identifiable client information.

## Suggested order

1. Get the exact current AdSense Sites status.
2. Verify and fix disclosures and unsupported claims.
3. Correct factual, duplicated, and templated article content.
4. Verify image rights and the reported technical issues.
5. Decide on niche and indexing changes only after reviewing impact.
6. Run and record the technical audit, then request a new AdSense review when the identified issues are addressed.
