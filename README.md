# KokoWay — Phase 1
A standalone static, responsive foreign-resident lifestyle platform. This branch replaces the former site tree, while its main branch and Git history remain unchanged until a separately verified production cutover.

## Preview
Run `python3 -m http.server 8787 --directory public` and visit http://localhost:8787.
The build requires no third party dependencies. Configure Vercel static output using vercel.json.

## Implemented
- Responsive home, 12 service categories, keyword search, relevant service routes (accessible dialogs).
- English, Korean and Vietnamese interface and guides.
- Service checklist and saved services persisted locally on the device.
- Deterministic multilingual service routing; no external AI or real-time offers.
- Landing information for planned B2B services.

## Next stages
1. Verified partner onboarding and permission-scoped admin, new data model and audit logs.
2. Real internet, mobile, rental and moving offers plus comparison and application lifecycle.
3. Authentication and privacy controls; server-side saved items and localization QA.
4. AI integration, human escalation, abuse handling, verified jobs/housing marketplace and transaction tracking.
5. Paid business subscriptions and reconciliation.

This preview accepts no PII, submits no applications, displays no invented prices, discounts, partner or customer counts, and is blocked from search indexing. It does not call the prior site's APIs or databases. Do not deploy to production until partner terms, privacy policies, regulatory checks, end-to-end testing and operational readiness are verified.

The hero photograph is AI generated for this project, not a photograph of real customers. KokoWay is a working brand name; trademark clearance is still pending.

Test: `node --check public/assets/kokoway-v2.js`. Browser smoke test: `node test.mjs` with Playwright installed and Chromium available. Set CHROME_PATH to use a system Chromium, or let Playwright launch its bundled browser. 

## Phase 2 — first category: Internet · TV
Standalone route `/services/internet` with reusable category-detail styling and English/Korean/Vietnamese localization. Main service grid, search, saved services, journey and assistant pathways lead to this page; other categories retain their existing guide dialogs.
- Educational speed comparison (100/500/1 Gbps categories), usage-based suggestion and selectable comparison table.
- Installation requirement form, local-only request summary and downloadable text file. No personal information, partner transmission, address-availability lookup, carrier quotes or actual application submission.
- Saved service and installation checklist use the same local storage keys as the homepage.
- Responsive layout and localized FAQs.

## Phase 3 — complete category preview and local planning workflows
All 12 category routes now provide individual detail pages. The 11 added pages share one data-driven, multilingual detail UI (English/Korean/Vietnamese) with tailored service options, selectable comparison, specific preparation fields, user-input calculators/date planners, checklist, FAQ and related service links.
All categories now route from home search, service grid, guided assistant, recommended journeys and saved activity to each service detail. My plans (/my-plans) aggregates locally saved service plans, favorites and checklist progress, with filtering and combined text export. The partner workspace (/partners) supports private service catalogue draft creation, editing, deleting and JSON export. It does not perform partner approval or publish a listing.
Category images were created for KokoWay as a single AI-generated editorial contact sheet and separately cropped for each service; they are not real customers, listings or providers. Assets: public/assets/category-*.webp.
Production integration is intentionally not live: no real provider offers, address lookup, PII intake, authentication, job/housing listings, application dispatch, publication, payment, settlement or external AI inference. Official links for administrative and employment preparation: Hi Korea, Government24, Work24 and Danuri. The app does not decide immigration, work or driving eligibility. User-entered calculator results are simple arithmetic rather than market estimates or advice.
