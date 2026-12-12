# Pixelate Nest – SEO Audit (source-code audit)

Scope: all 7,030 HTML files in `final-pixelate/website` (purge-output excluded), plus robots.txt, sitemap.xml, llms.txt, vercel.json, _redirects, .htaccess.
Method: static analysis of the source. **Not covered** (needs the live site / Google data): real Core Web Vitals, indexing status in Search Console, backlinks, rankings, rendered screenshots. Numbers below are exact counts from the files.

Business type: Local-service software and digital agency (Muzaffarpur, Bihar) with a huge programmatic "city x service/product" page set.

## Site inventory

| Group | Pages | In sitemap |
|---|---|---|
| City x Product pages (`locations/*/*/products/`) | 3,703 | **70** |
| City x Service pages (`locations/*/*/services/`) | 2,604 | ~2,281 |
| State pages (`states/`) | 603 | yes |
| Services (industry combos + core) | 40 | yes |
| Industry combos (`industry/`) | 32 | yes |
| Industries hubs | 7 | yes |
| Products | 12 | yes |
| Core pages (`pages/`), legal, blog, home, location hubs | ~30 | mostly |
| Total sitemap URLs | 3,060 (2 duplicates) | |

## Health score (estimate): 66 / 100

| Category | Weight | Score | Note |
|---|---|---|---|
| Technical SEO | 22% | 58 | hosting config conflict, canonical/redirect mismatch, sitemap gaps |
| Content quality | 23% | 62 | strong depth, but doorway/duplicate risk on city pages |
| On-page | 20% | 78 | titles/descriptions/H1 mostly in place |
| Schema | 10% | 72 | good coverage, ~1,860 pages missing product schema |
| Performance | 10% | 50 | ~46 images/page, 72% without width/height, 5,943 pages with 3+ inline style blocks |
| AI search readiness | 10% | 80 | llms.txt present, AI bots allowed, FAQ schema on 1,144 pages |
| Images | 5% | 55 | see below |

## Critical

1. **3,589 indexable city-product pages are not in the sitemap** (only 70 of 3,703 are listed) and another 323 city-service pages. Google may find them only through internal links, which is slow and unreliable at this scale. Decide per page: either add to the sitemap, or noindex/redirect if they are not meant to rank (vercel.json already redirects 173 old ones, so some pruning was done).
2. **Doorway / near-duplicate risk on city pages.** A city-service page for Guntur vs Surat is 97% identical once the city and state names are swapped (1,576 vs 1,580 words). City-product pages are about 65% similar. With 6,300+ such pages this can trigger Google's "scaled content" / doorway filters and drag the whole domain down. Each page needs genuinely local content (local clients, pricing in the city, local industry, real examples) or the set must be cut to the cities where you really have demand.
3. **Canonical points to a URL that redirects.** `.htaccess` 301-strips `.html` (`/page.html` becomes `/page`), but every canonical and every sitemap URL ends in `.html` (all 3,058 sitemap URLs except `/` and `/blog/`). Google gets redirect -> canonical -> redirect loops of signals. Pick one form (with or without `.html`) and make canonical, sitemap, internal links and redirects agree. The repo also holds three hosting configs at once (`.htaccess` for Apache, `_redirects` for Netlify, `vercel.json` for Vercel); only one applies, and the other two should be removed to avoid confusion. 168 of the 173 Vercel redirects send to `.html` targets, which contradicts the Apache rule.
4. **1,860 city-product pages have only BreadcrumbList schema**, no SoftwareApplication/Offer (e.g. `locations/andaman-and-nicobar-islands/diglipur/products/fmcg-retail-software-in-diglipur.html`). The other ~1,843 do. Looks like two template generations; the older one is missing rich-result data.

## High

5. **Home page title is 63 characters and its meta description is fine, but og:title and twitter:title differ from the `<title>`** and from each other (three different headlines). Align them.
6. **389 titles are over 60 characters** (320 of them city-product pages, the rest services/industry). Partly inflated because the HTML contains `&amp;`, but many are genuinely long (e.g. "Smart School CRM & ERP Solution in Muzaffarpur | Pixelate Nest"). Expect truncation in Google results. **573 meta descriptions exceed 160 characters** (almost all city-product pages).
7. **Duplicate titles:** the four `services/detailed/*/index.html` pages share one title ("Web Development, Video Editing, App & Software Development"; they are noindex, so low impact). Two city-product pages named Udaipur collide (Rajasthan and Tripura) with the identical title "Sports Academy & Club Management Software in Udaipur"; add the state.
8. **Images:** 326,585 `<img>` tags across the site, average 46 per page (max 397). 236,519 (72%) lack width/height (causes layout shift, CLS), 57,386 have no `loading` attribute. Hero/above-the-fold images should be eager with `fetchpriority="high"`, everything else lazy. Also ~47 broken asset references found in a 600-page sample, e.g. `assets/images/products/hotel-mgmt-*.png`, `library-mgmt-*.png`, `fmcg-*.png` (35, 33 and 30 pages respectively): the files are missing (likely renamed to .webp).
9. **No favicon link on 6,617 pages** (all location/state pages). The home page has one, the templates don't. Browsers fall back to /favicon.ico, but Google needs the link tag for the favicon in mobile results.
10. **Render-blocking scripts:** 2,889 pages have 3+ synchronous external scripts; 5,943 pages carry 3+ inline `<style>` blocks. Home and `pages/locations.html` and `states/bihar/muzaffarpur.html` exceed 200 KB of HTML.

## Medium

11. `blog/post.html` is noindex, has no H1, no canonical and 63 words; `blog/index.html` has **no `lang` attribute**, two H1s, only 365 words. The blog is effectively empty, which hurts topical authority. If you plan content marketing, this is the biggest content gap.
12. `pages/product.html` has no H1. `legal/privacy-policy.html` has two H1s. `pages/nesthr-user-manual.html` and `pages/nestleads-user-manual.html` are thin (under 150 words) and have no schema or Twitter card.
13. `pages/image-credits.html`, `portal.html`, `dashboard-add-work.html` have no meta description / no analytics. They should stay out of the index (portal and dashboard are noindex already; `image-credits.html` is indexable and thin).
14. 56 city-product pages are noindex but not in the sitemap (consistent); fine, but keep the intent documented.
15. hreflang appears on only 374 pages and only `en-IN` + `x-default` (self-referential). Not wrong, just unnecessary on a single-language site.
16. Sitemap has no priority/changefreq (fine; Google ignores them) but `lastmod` takes only 9 distinct dates, i.e. it is set in bulk and not per file. Google learns to ignore bulk lastmod; use real modified dates. Two duplicate URLs in the sitemap.
17. Content-Security-Policy `<meta>` on the home page includes `http://localhost:*` in `connect-src`; remove for production.
18. `vercel.json` sets `X-Robots-Tag: noindex` on `/data/*` and `*.json`, which is good. It sets cache headers with only a 1-day lifetime for CSS/JS; use versioned file names and a long cache.

## Positive findings

- robots.txt is clean: explicit Googlebot and AI crawler rules (GPTBot, ClaudeBot, PerplexityBot, Google-Extended allowed), sitemap declared.
- `llms.txt` exists with company facts; good for AI search.
- Every indexable page has a title, a canonical (except the noindex utilities), viewport tag, H1 (only 3 exceptions) and Open Graph tags; 4 pages are missing og:image.
- Rich schema: Organization/LocalBusiness, BreadcrumbList on nearly all pages, Service on all service pages, FAQPage on 1,144 pages, SoftwareApplication on products. No invalid JSON-LD found (0 parse errors).
- Content depth is good: average 1,700-2,200 words on service/product/industry pages.
- Security headers present (nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy).
- GA4 and Meta pixel present on all public pages.

## Page-by-page results

| Page / group | Issues |
|---|---|
| `index.html` (home) | Title 63 chars; og/twitter titles inconsistent with title; 229 KB HTML; heavy inline CSS; schema good (FAQ, rating) |
| `pages/about.html`, `team-leadership`, `technologies`, `pricing`, `portfolio-details`, `careers`, `contact` | Titles over 60 on 6 pages; `portfolio-details` is noindex and thin; otherwise OK |
| `pages/product.html` | No H1; 2 pages in this folder lack canonical |
| `pages/locations.html` | Title shorter than 30 chars; 200 KB+ HTML |
| `pages/image-credits.html` | No description, no schema, no twitter card, indexable and thin |
| `pages/nesthr-user-manual.html`, `nestleads-user-manual.html` | Under 150 words, no schema |
| `blog/index.html` | No lang, 2 H1, 365 words |
| `blog/post.html` | noindex, no H1, no canonical, 63 words (placeholder) |
| `industries/*` (7) | Clean (one image alt gap each; check) |
| `industry/*` (32) | 22 titles over 60 chars; 10 pages only have Organization/SoftwareApplication schema (no breadcrumb) |
| `products/*` (12) | 6 titles over 60; 6 lack breadcrumb schema; 1 description too long |
| `services/*` (40) | 25 titles over 60; 4 duplicate titles; 5 duplicate descriptions; 4 pages with identical body; `services/detailed/*` noindex |
| `legal/*` (5) | `privacy-policy` has 2 H1; 3 duplicate descriptions; refund/privacy descriptions too short |
| `states/*` (603) | Fine structurally; avg 1,286 words, min 641; in sitemap; 3 titles over 60 |
| `locations/*/*/services/` (2,604) | 97% text-identical across cities (doorway risk); 323 not in sitemap |
| `locations/*/*/products/` (3,703) | 3,589 not in sitemap; 1,860 missing SoftwareApplication schema; 320 long titles; 570 long descriptions; 2 duplicate titles (Udaipur) |
| `404.html` | noindex (correct) but title 66 chars, no canonical (fine) |
| `portal.html`, `dashboard-add-work.html` | noindex, no description (fine, internal) |

## How I counted
All figures come from a script that parsed every HTML file (titles, meta, canonicals, headings, image attributes, JSON-LD, scripts). Description/alt checks were treated carefully; items where my parser could be fooled (apostrophes inside attribute values, empty alt on tracking pixels) are not reported as findings. Duplicate similarity was measured on two sample page pairs, not all pairs.
