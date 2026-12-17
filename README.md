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

## Phase 4 — minimal-data live consultation pilot
- `/request` sends consultation and partner/rights inquiries to a same-origin Vercel Node API. All 12 service pages link to the real intake and prefill selected conditions (customer reviews before sending).
- `/inbox` authenticates an individual request with a cryptographically random 256-bit key; the DB stores a hash, and no key appears in URLs. Customer replies, cancellation, and erasure are real. Expired cases cannot be viewed and opportunistic maintenance purges them.
- `/admin` authenticates an existing confirmed-email Storeway administrator through Supabase; HttpOnly Secure SameSite cookie, role enforcement at DB; request processing, replies, partner approval, verified offer publication/unpublication, confirmed transaction/commission manual ledger. No actual payments, funds movement, provider contracts, external transfer, or eligibility decisions.
- `/catalog` only lists operator-approved offers, initially empty; `/privacy` is a minimal-data data-processing and service notice. No contact/identity/document/payment information requested; do not enter personal details. Personal contact intake, identity/legal entity details, full commercial privacy/legal review, real partner feeds, automated payment and live AI remain blocked pending operator details/agreements/credentials. Search indexing deliberately disabled until commercial launch.
- Uses only namespaced `kokoway_private` tables and a gated RPC in existing active Seoul Supabase DB; historical Storeway and Golf tables are not changed. All KokoWay tables have RLS without direct user grants. Deployment configuration uses `KOKOWAY_DB_URL`, `KOKOWAY_DB_PUBLIC_KEY`, `KOKOWAY_DB_GATE` set privately in Vercel; never put the gate in source or browser. Database migration: `db/kokoway_launch.sql`. The configuration row holds SHA-256 of the separately provisioned gate, not plaintext. 
- Data scope: private inbox requests expire in 30 days, no phone/email signup; existing admin email password auth is separately available. Support staff must check admin queue for new messages (email/SMS notification not wired).
- Security QA: direct anon SQL data access denied; no public table reads; gate required, admin role enforced, receipt isolation, retry idempotency, PII pattern check, consent, reply, cancellation, deletion, partner approval, offer publication/hide, manual revenue record. Do not populate with fictitious providers. 
- Launch hardening: `db/kokoway_launch_hardening.sql` narrows operator access to the initially verified existing Storeway email-admin allowlist, checks live Supabase Auth session IDs, hides withdrawn partner offers, and limits public offers to those verified within 30 days. No role is assigned to an unrelated customer or partner.
