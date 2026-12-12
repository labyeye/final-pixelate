# Pixelate Nest – SEO Action Plan

## Critical (this week)
1. Fix the .html / clean-URL conflict. Choose one form, then make canonical tags, sitemap, internal links and redirect rules match. Remove the unused hosting config (`.htaccess` vs `_redirects` vs `vercel.json`).
2. Reduce doorway risk on city pages: add real local content to each page or prune to cities with real demand (noindex or 301 the rest to the state page). City-service pages are 97% identical.
3. Sitemap: add the indexable city pages you want ranked (3,589 product + 323 service pages are missing) and drop what you don't. Remove the 2 duplicate URLs. Use real `lastmod` per file.
4. Regenerate the 1,860 city-product pages that only have BreadcrumbList so they get SoftwareApplication/Offer schema like the newer ones.

## High (within 1 week after)
5. Add a `<link rel="icon">` to the location/state/product templates (6,617 pages).
6. Shorten titles to 60 characters and descriptions to 155 on the 389 / 573 pages affected; add the state name to the two Udaipur titles; give `services/detailed/*` unique titles.
7. Add `width` and `height` to images (236,519 missing), `loading="lazy"` to below-the-fold images, `fetchpriority="high"` to the hero; fix ~47 broken image paths (`hotel-mgmt-*.png`, `library-mgmt-*.png`, `fmcg-*.png`).
8. Align home `<title>`, `og:title`, `twitter:title`.
9. Move inline CSS into shared files; add `defer` to the synchronous scripts on 2,889 pages.

## Medium (within 1 month)
10. Blog: write real posts (currently only a placeholder), add `lang`, a single H1 and a canonical to the blog templates.
11. Add an H1 to `pages/product.html`; one H1 on `legal/privacy-policy.html`; expand or noindex the two user-manual pages and `image-credits.html`.
12. Remove `localhost` from the CSP, set long cache lifetimes on versioned CSS/JS.
13. Drop unneeded hreflang tags (single language) or keep them consistent.

## Low
14. Add `sameAs` profiles beyond Instagram/Twitter (LinkedIn, Google Business Profile) to Organization schema.
15. Keep `llms.txt` updated whenever products or services change.

## What I could not check from source
Real Core Web Vitals, Google index coverage, rankings, backlinks, and rendered mobile layout. Connect Search Console / run PageSpeed on a few template URLs (home, one city-service page, one city-product page) to confirm items 5-9.
