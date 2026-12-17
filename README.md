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

Test: `node --check public/assets/kokoway-v1.js`. Browser smoke test: `node test.mjs` with Playwright installed and Chromium available. Set CHROME_PATH to use a system Chromium, or let Playwright launch its bundled browser. 
