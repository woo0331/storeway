# HANPORT static release

Vercel cleanUrls maps /path to public/path.html. The original build ran validate.mjs only. No middleware or challenge rules apply to static content in this repo. API throttles remain isolated in api/ and database functions. Only content-addressed assets under /assets/built/ can safely use immutable caching. Old and dynamic paths must revalidate.

Home dependencies in original source order (all scripts defer until DOM parse):

* CSS: kokoway-v2 base → travel-v1 → launch-v1 → mobile-home-v1 → growth-v1 → locale-v2 → life-v3 → daily-v1 → fonts/home → hanport → today-v1 → club-quest-v1 → hp-daily-cycle → hp-life-v2 → hp-global → hp-directory.
* JS: hp-global-bootstrap reads preferences → hp-global-data provides packs → customer-lang-v1 → kokoway-v2 (data-t, cards, search, modal) → live-links-v1 → locale-v2 (data-kw-locale, locale event) → life-v3 → daily-v1 → hanport (data-hp) → today-home-v1 → quest-home-v1 → hp-life-home → hp-global-ui → market-schema-v1 → hp-directory-data → hp-directory.
* Preserve translation events, global declarations and stylesheet order. The directory depends on the market schema and category data. Recheck third-party CSS paths relative to each source before bundling.

## Preview verification

Use Node 22.12+ or 24 and run `npm ci && npm run build`. Only deploy `dist` plus the Vercel API functions. The build runs checks for unique metadata, canonical URLs, hreflang, sitemap, hashes and legal navigation. Source files under public/ are not the generated site.

For browser checks install Python Playwright and Chromium at /usr/bin/chromium. From the repository root run `node site/qa/server.cjs` in one terminal, then `python site/qa/pages.py` and `python site/qa/flows.py` in another. The loopback-only server uses synthetic JSON for API calls. This isolates static routing and navigation from real client and partner records. These tests cannot establish real login, server data correctness, Vercel challenges or a WCAG conformance claim.
