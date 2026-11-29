# Where UAE competitors are ahead of MubinFlow: product and daily use

Date: 2026-11-29. Lens: product capability and day-to-day use only. The
other agent covers security, hosting, IT procurement and commercial trust;
where a point belongs there, this note gives one line and moves on.
Research only: no product code changed, nothing pushed, no pull request.
Branch `research/gap-product`, based on `claude/affectionate-carson-0qoxdu`
at `ba2eee4a`.

## 0. How to read this, and the limits

- Every competitor capability below is what the vendor says about itself
  (tier: vendor primary, and so MARKETING) unless it is marked as a
  customer review (tier: secondary). I did not log in to, trial or demo
  any competitor product. "Ahead" therefore means "claims a capability
  MubinFlow does not have", not "proven to work better".
- Retrieval date for every source: 2026-11-29. Some pages came from the
  scraper's cache of the same day (cache hit); that is noted nowhere else.
- Our side is read from the repo at `ba2eee4a`. Status words:
  BUILT+TESTED, DEMO ONLY, API ONLY, IN PROGRESS, NOT BUILT.
  "Demo only" means the web screen runs on in-browser demo data
  (`apps/web/DEMO.md`: "no backend, no network calls"; review 2026-11-29,
  finding 2). Test counts are from `docs/verification/2026-11-29-merged-
  build.md` line 17 (api 1048, engine 584, web 738, wps 173, 0 failed) and
  prove the code does what its tests say, not that a client can use it.
- Older audits were re-checked against HEAD before use. Review finding 1
  (pay run computes nothing) still holds at HEAD
  (`packages/api/src/payroll/compute.ts:184`, `net: gross`; the file
  imports only the money helpers `fils` and `parseAed` from the engine,
  not `calculatePayslip`). Finding 4
  (open signup) and finding 5 (IBAN) are fixed per LEDGER 24ab and 24ac;
  I read those entries, I did not re-run the tests.
- Not opened or not usable: see section 7.

## 1. Direct answer

Yes, there are several, and the biggest is not a feature. Keka, Bayzat,
ZenHR, Zoho and the others sell products that run payroll today, on a
phone, in Arabic, with accounting connectors and attendance devices,
and say thousands of companies use them. MubinFlow today is a very
complete demo web app on in-browser data, plus an API whose pay run adds
up the amounts HR types in (net equals gross) and does not yet call the
payroll engine that does the real, traced calculation. So a client cannot
yet pay anyone from MubinFlow; every competitor in the list can, by their
own account. Behind that, the real feature gaps are: no native mobile
app, no attendance-device integration, no accounting or ERP connectors,
Arabic hidden and not native reviewed, UAE-national pension shown as "Not
computed", and no finance screens. Some claimed competitor strengths
matter little to a bank: the Ministry page lists "banks and financial
institutions" as employers excluded from WPS, and a bank does not buy
health-insurance brokerage or prepaid cards from its HR vendor. Where we
are genuinely ahead is design: a sourced, line-by-line traced payroll
engine, a database-enforced audit and separation-of-duties model, and
per-client configuration. Those advantages only count once the engine is
what the API pays from.

## 2. Ranked gaps (bank first, then SME)

Ranking is by how much it would hurt in a bank's evaluation, then an SME's.
Effort: S under a week, M weeks, L months (one team). Control: whether
closing it is in our hands.

### G1. Payroll that really computes and pays, on real data

- Who is ahead: all of them, by claim. Keka (S6): "Automatically
  calculate gratuity based on UAE labor laws and ensure accurate final
  settlements during employee exits." Bayzat (S1): "Once you complete
  payroll, Bayzat generates a compliant SIF ... all validated before
  submission." Zoho (S11) lists "Automatic payroll calculation" and
  "Auto generated SIF files". All vendor primary, marketing, 29 Nov 2026.
  Customer evidence that payroll works exists only at the scale of
  G2 (Keka 2,533 reviews, S8; Bayzat 14, S3).
- Our state: IN PROGRESS and the largest honest gap.
  - Engine `calculatePayslip` (`packages/engine/src/payroll/payslip.ts`):
    proration, sick and maternity pay, overtime, Article 25 caps,
    traces. BUILT+TESTED (engine 584 tests). Used by demo data only.
  - API pay run (`packages/api/src/payroll/compute.ts:184`): `net:
    gross`, "NOT_COMPUTED_PAY" list; HR types every component.
    API ONLY, not computing. SIF generation and mod-97 IBAN checks at
    approval are BUILT+TESTED (LEDGER 24ab, 24ac).
  - Web: every screen runs on demo data; `VITE_API_MODE` defaults to
    "mock" (`apps/web/src/config.ts:13`). DEMO ONLY.
  - A leaver's settlement is shown but not paid or fully booked
    (review 1.2; I did not re-verify that it is fixed).
- Care: bank, critical (nothing else matters until this is true). SME,
  critical.
- Close: M to L. Wire the engine into `computePayRun` (attendance, leave,
  loans, deductions as inputs), store traces, make the file read net,
  then mount the web payroll slice on the API and re-run the e2e suite.
  The engine exists and is tested; the cost is integration and
  reconciling the demo's headline numbers with the API's.
- Control: yes.

### G2. Mobile app for employees and managers

- Who is ahead: Bayzat, Keka, ZenHR. Bayzat App Store listing (S5, vendor
  primary on a store page, 4.6 out of 5, 35 ratings): "I could not be
  happier with Bayzat! Our employees love it" is a user review quoted
  there. Bayzat (S1): "The app supports both Arabic and English." Keka
  (S7): "Mobile App: Download our app today from Playstore or Appstore
  and access all features." ZenHR (S9): "through the ZenHR mobile app
  (Arabic & English)". Customer view of the weak side: a Keka G2 review
  (S8) says "The mobile app experience could also be more seamless."
  Bayzat's G2 text (S3, vendor-written, marketing) calls its app
  "highly rated"; the store rating is the better evidence.
- Our state: NOT BUILT as an app. No native app, no PWA manifest or
  service worker (`apps/web/index.html`, `apps/web/public/` hold icons
  only). The web has a phone layout (DEMO ONLY; laptop first by owner
  rule; Safari and real-phone testing not done: HANDOVER "Known gaps").
  No push, no offline, no biometric unlock.
- Care: bank, medium to high (branch and non-desk staff, a manager
  approving on the move; many banks would first ask whether a managed
  device policy allows an app at all). SME, high; it is often the
  reason an employee likes a product.
- Close: M for an installable PWA with push and a fast clock-in; L for
  native iOS and Android. Reason: the phone layout exists; store release,
  push, secure storage and device testing are the work.
- Control: mostly yes (store review and a managed-device policy are not).

### G3. Pension (GPSSA) for UAE nationals in the pay run

- Who is ahead: Keka (S6): "Handle UAE pension contributions and
  statutory payroll requirements automatically based on employee
  eligibility." Zoho (S11): "Compliance - WPS, Pension, Gratuity across
  UAE". Zoho People Plus (S12): "assists in managing employee pensions".
  Darwinbox (S15, a competitor-written blog, marketing): "pension
  contributions for national employees". All marketing, 29 Nov 2026.
- Our state: IN PROGRESS, deliberately. The engine has GPSSA code
  (`packages/engine/src/payroll/gpssa.ts`) but the rule pack marks the
  fund parameters unsourced (`packages/engine/src/rules/gpssa-pack.ts`
  `UNSOURCED`). The screens read "Not computed" (HANDOVER rule;
  `docs/demo/coverage-3.md` R08 "partial ... fund rate unconfirmed (WP20)",
  P44 register has 14 nationals, no figures; employer cost leaves
  pension out and says so).
- Care: bank, high: a UAE bank employs many Emiratis, and a payroll that
  leaves out their pension is visibly incomplete. SME, medium (few
  nationals). Insurer, probably high; not checked.
- Close: S to M in code, but blocked on a primary source for the rates
  and the advisor's sign-off (24t). Control: partly. The data and the
  decision are outside the code.

### G4. Accounting and ERP connectors, and posting payroll to the books

- Who is ahead: Bayzat (S4, vendor primary): "Xero", "Quickbooks",
  "Tally"; page text "Integrate data from accounting systems, ERPs,
  government portals, and third-party tools in real-time." Bayzat's
  G2 text (S3, marketing) adds "Oracle NetSuite, Workday, Salesforce,
  ... Muqeem, Mudad and GOSI". Zoho Payroll (S11): "Integrations - Zoho
  Books, Zoho People, Zoho Expense". Keka (S6): "Sync payroll with ERPs
  and accounting systems". Odoo (S17): the payroll module
  `l10n_ae_hr_payroll_account` "Includes all accounts related to the
  payroll module" (vendor documentation, so it posts to Odoo's own
  ledger). Yomly (S13): "API-based integrations with ERPs, accounting
  tools". A customer view, dated 2021 (S3, verified user, financial
  services): "No accounting system integrations, but do let us download
  in custom formats so we can upload it." Treat as old.
- Our state: API ONLY for the ledger (double-entry journals, month end,
  payables, posting rules; LEDGER 24aa to 24ad; BUILT+TESTED in api).
  Web: DEMO ONLY and thin: `apps/web/src/nav/areas/erp.ts` has pages
  for "ERP connection", "General ledger" and "Chat messages", and its own
  comment says "Nothing is connected in the demo; each page says so
  first." No finance screens exist under `apps/web/src` (grep for
  journal, ledger, payables finds only the payroll journal report and
  nav entries). No Xero, QuickBooks, Zoho Books, Oracle or SAP connector:
  NOT BUILT.
- Care: bank, high (the finance head's first question is "how does this
  post into our general ledger, and in whose format"; the bank's ledger
  is not Xero). SME, high (Xero, QuickBooks, Zoho Books are expected).
- Close: M per SME connector; L for a bank ERP, because it needs the
  bank's chart of accounts, a test environment and their IT's time.
- Control: partly. The client must give access; a file-based journal
  export in the client's layout is within our control and is the
  quickest honest answer.

### G5. Arabic that a client can switch on

- Who is ahead: Bayzat (S1, S3: "Arabic, English"), ZenHR (S9: "both the
  web and mobile app are fully bilingual"), Paylite (S14: "bilingual
  functionality including Arabic and English payroll reports, payslips,
  employee portals, and HR documentation"), Keka (S8, G2 page, vendor
  field "Languages Supported" lists Arabic and 12 others), Darwinbox
  (S15, marketing: "Arabic and bilingual payslips").
  `docs/design/2026-11-29-uae-visual-benchmark.md` s.3 also saw full
  mirrored Arabic marketing pages at ZenHR and Paylite (prior,
  marketing pages only; in-product RTL not observable).
- Our state: IN PROGRESS and hidden. Arabic strings exist (about 1,540
  lines against about 1,480 English) but the switch is off
  (`apps/web/DEMO.md`: "?ar=1 shows the Arabic switch ... DEMO_AR_REVIEWED
  ... false today"), nav group names carry "NEEDS NATIVE REVIEW", web PDFs
  stay English until shaping is proven (LEDGER 24x, `docs/arabic/`), and
  by the owner's ruling (24u) Arabic is never called reviewed. No native
  reviewer. The API can issue Arabic letters only in a "checked by the
  advisor method, not native reviewed" state.
- Care: bank, high (Emirati staff, Arabic letters, a regulator-facing
  institution). SME, medium.
- Close: M. Strings, parity checks and an RTL browser pass; the PDF
  shaping is the risky part. Native review is the thing we cannot buy
  back later.
- Control: partly (a native reviewer is the owner's call and cost).

### G6. Attendance devices and face clock-in

- Who is ahead: Bayzat (S3, marketing): "captures clock-ins by facial
  recognition and geofencing on the mobile app, or on-site biometric
  devices (ZKTeco, Suprema, Matrix and others)". ZenHR (S9): "fingerprint
  devices (such as ZKTeco)". GulfHR (S10): "biometric integrations, mobile
  check-ins, and real-time syncing directly into payroll." Keka (S7,
  Strength plan): "Selfie clock-in", "Geo Fencing".
- Our state: clock-in with one photo and one location fix is DEMO ONLY
  (LEDGER 24r, tenant setting); attendance routes exist in the API (API
  ONLY; `packages/api/src/attendance`, `time`). No device integration of
  any kind (grep for ZKTeco and biometric finds only research and legal
  notes): NOT BUILT. No face matching: NOT BUILT, and the owner's
  work-from-home rules rule out some tracking on purpose.
- Care: bank, medium (branches usually have access-control systems; the
  question is whether a feed is possible). SME, high for shift teams.
- Close: M for a file or API import of device punches; L for live vendor
  SDKs. Control: partly (device vendors, the client's network).

### G7. Reports and screens a client builds for themselves

- Who is ahead: Keka (S7, Growth plan): "Custom Reports Builder: Build
  comprehensive reports with blocks of desired information" and
  "Workflow Automation ... triggered by specific, user-defined events".
  Bayzat (S3, marketing): "Bayzat Studio lets teams build their own apps,
  workflows, service desks and integrations". Bayzat (S1): "Over 100
  customized payroll templates". Customers say the opposite for both:
  Keka G2 "Limited Customization Options (61)" and "reporting and
  dashboard features could provide more customization options" (S8);
  Bayzat G2 2021 "there should be some flexibility on basic things, like
  the kind of reports u can generate etc." (S3).
- Our state: DEMO ONLY for reports (`apps/web/src/reports`, grid mode,
  PDF templates, report areas in `nav/areas/reports.ts`). Per-client
  configuration is done by us through packs (LEDGER 24m, 24q), signing
  chains and rule screens exist; there is no client-side no-code builder:
  NOT BUILT.
- Care: bank, medium (they ask for a report on day one; a request to us
  is acceptable if the turnaround is short). SME, medium. Note the
  customer evidence: nobody is happy with competitors here either.
- Close: M for ad hoc filters and saved reports; L for a workflow builder.
- Control: yes.

### G8. Finance beyond payroll: payables, receipt and invoice capture

- Who is ahead: Bayzat (S3, marketing): "OCR receipt-capture expense
  claims reimbursed through payroll, accounts payable with AI invoice
  capture and cross-border payments". Keka (S6): "Capture receipts, track
  employee expenses, and automate approvals in one system."
- Our state: payables, suppliers with sealed bank details, bills with
  two-person sign-off, ledger and month end are API ONLY (LEDGER 24aa:
  "BACKED on the API and tested on PostgreSQL; the web screens are not
  built"). Receipt OCR: NOT BUILT (`packages/api/src/receipts/reader.ts`:
  "The default: no OCR is built, so nothing is suggested"). Expense
  claim and two-step sign-off flow: DEMO ONLY plus API routes.
- Care: bank, low to medium (a bank's AP lives in its ERP; it wants
  payroll posted to it, G4). SME, medium to high.
- Close: L for screens plus OCR. Control: yes.

### G9. Assistant and natural-language reporting

- Who is ahead: Bayzat (S1): "using AI to deliver intelligent insights
  ... automatically highlighting unusual patterns or anomalies"; (S3)
  "an HR Knowledge Hub chatbot". Keka (S6): "AI-powered error checks:
  Catch incorrect hours, missing deductions, and outliers before you run
  payroll". HONO (S16, page title): "The World's First Headless, Zero-UI
  AI HRMS". All marketing; no customer evidence found for any of them.
- Our state: DEMO ONLY and rule-based. A command palette and a concierge
  that "routes words to screens" (`apps/web/src/desk/concierge`);
  anomaly and fraud screens are rules, not a model. No language model
  anywhere in the product (grep). NOT BUILT as an assistant.
- Care: bank, low to medium (an AI feature in a bank's HR needs
  governance first and may count against us). SME, medium (it demos
  well).
- Close: M. Control: yes. Do not claim more than the evidence supports.

### G10. Performance, hiring, learning and engagement depth

- Who is ahead: Keka (S7): "Performance Calibration ... 9-Box Grid
  Matrix and Bell-Curve method", 360 reviews, "Candidate CV - JD match
  score", add-ons "Learning Management" and "Rewards and Recognition",
  "Social Wall". Bayzat (S3): "review cycles, weighted goals,
  competency ... 360 feedback, with employee engagement surveys".
  Yomly (S13): "ATS, shift scheduling, performance reviews".
- Our state: DEMO ONLY with API routes behind some (appraisals, OKRs,
  hiring, recruiting, onboarding, offers, referral bounty). No learning
  system, no social wall, AI resume matching deliberately not built
  (`docs/demo/coverage-3.md`). Calibration and 9-box not confirmed in
  the code I read: not found.
- Care: bank, medium (annual appraisal cycles matter to HR, but a bank
  often already has a talent suite). SME, low to medium.
- Close: M to L. Control: yes.

### G11. Multi-entity and multi-currency payroll

- Who is ahead: Keka (S7, add-on): "Payroll for Multiple Legal Entities";
  GulfHR (S10): "Manage multiple entities, cost centres, and projects";
  Bayzat (S1): "supports over 130 currencies with real-time exchange
  rates" (S3 says "140+"; the vendor's own pages disagree).
- Our state: one company per tenant; the review notes that ledger
  posting is skipped "when finance has not exactly one entity" (finding
  7, not re-verified). No multi-currency payroll found in the payroll
  code. NOT BUILT; I found no group-company concept in the HR contract.
- Care: bank, medium (a bank group has subsidiaries); multi-currency,
  low. SME, low to medium.
- Close: L for entities, L for currency. Control: yes.

### G12. Things sold with the software that we will not have

- Bayzat is "a licensed insurance broker" (S3, marketing) and sells
  "prepaid Mastercard corporate cards with per-employee limits".
  Our state: NOT BUILT, and out of scope by owner decision (HANDOVER:
  "Insurance is out of scope"). Bank: low. SME: high; this is the reason
  an SME picks Bayzat. Control: no (a regulated activity).

### Pointers to the other lens (no analysis here)

Certifications (Bayzat "ISO 27001 : 2022 & SOC 2 Type 2", S1; ZenHR "SOC 2
Type II", S9; Keka "SOC2, ISO 27001, GDPR", S6), UAE data hosting (Keka
"Local payroll data hosting", S6), named support (Keka "Named contacts,
in-person support", S6), customer counts, published price (Zoho's AED 35
to 75 a month plus per-employee, S11; Keka and Bayzat publish none, I
found no figure on Keka's UAE page) and track record are for the security
and commercial agent.

## 3. Where we are ahead or equal

Marked honestly: "ahead" is on design or on evidence I can read in the
repo, and often depends on G1 being closed.

1. Traced, sourced payroll arithmetic. Every money field in the engine
   carries its rule parameter and a source status, and unsourced rules say
   "unsourced" instead of guessing (`packages/engine/src/rules/`; review
   1.4: "unusually careful (exact bigint money, one rounding per figure,
   sourced rule packs...)"). No competitor page I read shows a per-line
   source. Keka's equivalent is "AI-powered error checks" (S6, marketing).
   Caveat: not what the API pays from yet (G1). Status: BUILT+TESTED in
   the engine; DEMO ONLY on screen.
2. Tamper-evident audit and separation of duties. Hash-chained audit,
   insert-only balanced journals, row-level security forced on every
   tenant table, MFA and a second person enforced in the database for
   sign-off (review 2.1 and 1.4; LEDGER 24ab to 24ai). Competitors claim
   "audit-ready controls" (Bayzat S1) or list "Audit Trail" (Zoho S11);
   I cannot see how theirs works, so this is "ahead on documented
   design", not proven ahead. Status: API ONLY, BUILT+TESTED.
3. A bank-shaped WPS position. The u.ae page (S20, government, "Updated
   on 14 Oct 2026") lists "banks and financial institutions" among
   employers excluded from WPS compliance, and our engine models a
   tenant salary-file route (`required`, `excluded`, `unconfirmed`;
   `packages/api/src/tenant/wps-route.ts`). No competitor page I read
   shows that choice. For the insurer I do not know whether the exclusion
   applies; do not assume. Status: API ONLY.
4. Per-client configuration without code copies: tenant packs, module
   flags, role grants, signing chains (LEDGER 24m, 24q, 24ag). Bayzat
   Studio (S3) is the comparable offer and is client-operable, which ours
   is not (G7). Equal in intent; behind in self-service. Caveat: review
   finding 3 says module and role limits were enforced on screen only;
   24ag reports follow-up work, which I did not verify.
5. Decision and signing flows with clear words ("sign off, book,
   decline"), exceptions-first Home per role, "why this number"
   explanations, an as-of view, hide amounts. DEMO ONLY; competitor
   mock-ups I saw lead with a table and a small warning (benchmark doc
   section 4, prior). Evidence is screenshots, not a user test.
6. UAE rule breadth in the engine: gratuity tiers (21 and 30 days,
   two-year cap), Emiratisation pack, deadlines, VAT and corporate-tax
   packs, e-invoicing pack. Equal on gratuity (Oracle S18: "21 days
   salary for the first 5 years and 30 days salary for each additional
   year"; Bayzat S1; Keka S6; SAP S19). Possibly ahead on the VAT, tax
   and e-invoicing packs: I found no HR vendor above claiming them
   (Wafeq and Zoho Books are accounting products, a different market).
7. Security-sensitive entry points are closed by default: signup is off
   unless enabled (LEDGER 24ab), SSO through OIDC, API keys, webhooks and
   a WhatsApp channel exist in the API (`packages/api/src/sso`,
   `webhooks`, `whatsapp`). API ONLY. Equal to Keka (S7: add-on
   "API & Webhooks", "Single Sign-on") and Bayzat ("open API", S3). The
   web does not use them yet.

## 4. Questions a bank would ask in a demo that we cannot yet answer well

HR head
1. Can I run October payroll for 1,000 staff from this, today, and give
   you the file the bank's own payroll uses? (G1: not on the API.)
2. Does it compute pension for my Emirati staff? (G3: "Not computed".)
3. Can employees use it on their phone, and can my managers approve
   from it? (G2: web only, no app.)
4. Can I switch the whole thing to Arabic and print an Arabic letter?
   (G5: hidden, not native reviewed, PDFs English.)
5. Can I load our existing 1,000 employee records and 10 years of
   history, and what does the move cost? (Import tooling not found;
   `apps/web/src/desk/paste` exists as a paste screen, DEMO ONLY.)
6. Does it feed our attendance and access-control system? (G6.)
7. Our appraisal cycle uses calibration and a forced curve. (G10: not
   confirmed.)
8. Show me one real tenant in production with a bank's volume. (Commercial
   and hosting lens; there is none: Neon and Render are demo only, LEDGER
   24an.)

Finance head
1. How do payroll costs post to our general ledger, in our chart of
   accounts and format, and how do I reverse a posted run? (G4: no
   connector, no finance screens; API has journals.)
2. Show the payroll cost by cost centre and by legal entity for our
   subsidiaries. (G11: not built.)
3. How does a run that was approved with a mistake get corrected?
   (Review finding 5; LEDGER 24ac adds a re-issue path for bad accounts;
   a general correction of an approved run was not confirmed.)
4. Who can approve, and can the same person prepare and approve?
   (Strong answer: database-enforced; but shown on the web only as demo.)
5. Is the end-of-service provision on the balance sheet and does it match
   the settlement at exit? (Engine yes; review 1.2 said leave pay for
   some leavers was not posted; fix not verified.)
6. How do you handle the bank's own salary payment, since we are excluded
   from WPS? (We model the route; the bank's actual file or ledger
   posting for its own staff is not specified. Ask the client.)
7. Does the expense claim reach our AP and our card system? (G8.)
8. What is the evidence that your calculation is right? (Good answer:
   per-line trace and sources. But the trace is not what the API pays.)

## 5. The five gaps to close first, and the five claims not to match

Close first, in this order:
1. G1. Wire the engine into the API pay run and put the web payroll
   slice on the API. Nothing else is credible until a client can pay
   someone from it.
2. G3. Source and enable GPSSA pension for nationals (primary source,
   advisor sign-off, then the code). Cheap in code, decisive for a bank.
3. G4. A journal export in a configurable layout, then one named
   connector for the first client's ledger. Do not start with Xero.
4. G5. Arabic on, with parity tests, an RTL browser pass and Arabic
   letters; decide who reviews natively before the bank asks.
5. G2. An installable mobile web app first (push, fast approvals, clock-in),
   then native if clients ask. Pair it with a punch import for G6.

Do not try to match:
1. Insurance brokerage and bundled health cover ("a licensed insurance
   broker"; regulated, and a bank does not buy it from HR software).
2. Prepaid corporate cards, cross-border payments and 130 plus
   currencies. Different product, licences, and no bank buyer.
3. Compliance-guarantee wording: "Full Compliance with Regulatory Laws",
   "protected from penalties" (S1), "100% WPS-compliant" (S9). Our rule
   forbids it (24s, 24t) and nobody can prove it.
4. Numbers of logos, integrations or time saved: "4,000+ companies",
   "90+ integrations", "99% fewer errors" (S1, S3). Match depth for the
   first client's systems, never a count.
5. "AI-native, zero-UI" HR (S16) and quantified AI claims. Build the
   narrow, checkable assistant if the owner wants one; do not race.

## 6. Customer voice: what real users say (secondary, with dates)

- Keka, G2, 2,533 reviews, 4.4 out of 5 (S8). Reviewers are mostly small
  and mid-market (500 and 1,750) and the platform is Indian-origin; the
  page does not isolate UAE users, so treat it as general. Counts of
  cons: Slow Support Resolution (66), Slow Platform Loading (64), Limited
  Customization Options (61), Features Hard To Learn (60), Missing Work
  Features (45). Likes: Easy to Use (537), Responsive Support (172).
  Quote: "Customization is sometimes limited in areas like shift settings,
  complex salary structures, or policy exceptions".
- Bayzat, G2, 14 reviews, 4.6 out of 5 (S3): 13 from the Middle East,
  9 small business, 4 mid-market, none enterprise. Dislikes are old: 2021
  (lack of recruitment and performance integration, rigid report
  options, no accounting integration), 2023 (pricing "may not be suitable
  for ... smaller companies"), 2024 ("Turn around time sometimes on
  requests for information"). Two 2021 gaps are now contradicted by the
  vendor's own pages (it now lists performance and accounting
  integrations), so read them as history. Reviews flagged by G2 as
  incentivised or as business partners are not counted here.
- Prior repo research (25 Nov, secondary, not re-verified by me):
  `docs/research/2026-11-25-competitor-analysis.md` lists slow support
  and claim friction for Bayzat, and payroll errors for ZenHR. I could
  not re-find those review pages on 29 Nov (the Capterra and Trustpilot
  fetches returned nothing).
- Reading across: customers praise ease of use and mobile apps and
  complain about support speed and rigid reports and customisation. An
  ease-of-use bar is what we must meet, and a flexible report layer is
  the place to beat them.

## 7. What I could not verify or open

- No competitor product was used. All capability statements are vendor
  claims or reviews.
- Opened in full: Bayzat payroll page and G2 page; Keka UAE payroll and
  pricing pages and G2 page; Zoho Payroll UAE pricing; u.ae wage page.
- Opened with a targeted extract (the scraper returned only the lines I
  asked for, so I cannot say I read the whole page): Bayzat integrations;
  ZenHR UAE; GulfHR payroll; Zoho People Plus UAE; Yomly home; Paylite
  WPS; Darwinbox blog.
- Seen only as search excerpts of vendor documentation or pages (page
  body was not scraped in full): Odoo UAE payroll doc (S17), Oracle
  gratuity doc (S18), SAP end-of-service help (S19), Bayzat App Store
  listing (S5), Bayzat home page (S2, long excerpt).
- Opened but yielded nothing quotable on UAE capability: HONO home
  (only its title and the claim "400+ enterprises across 50+ countries").
- Not found: Keka app store page (404 on the guessed address); any AED
  price on Keka's UAE page; Capterra and Trustpilot review pages; Gartner
  Peer Insights; a SAP or Oracle UAE customer review; any bank
  testimonial for any competitor; Odoo, SAP and Oracle product pages for
  mobile, Arabic or UAE-specific features (Oracle and SAP UAE gratuity
  only).
- Not verified against HEAD: that review findings 1.2 (leaver pay), 3
  (server-side module limits) and 7 (single entity) are unchanged. I
  confirmed 1 and the fixes for 4 and 5 by reading LEDGER and code.
- Whether the insurer is also excluded from WPS: the page says "banks and
  financial institutions" and I did not check how MoHRE defines it.
- Competitor feature lists drawn from G2 vendor-written profiles are
  marketing; they do not corroborate the vendors' own sites.

## 8. Source register

Tier: P = vendor or government primary (vendor ones are marketing);
S = secondary review site; C = competitor-written; R = repo.

- S1 P. Bayzat payroll, full page.
  https://www.bayzat.com/payroll
- S2 P. Bayzat home, long excerpt.
  https://www.bayzat.com/
- S3 P/S. Bayzat on G2: vendor-written profile (P, marketing) and 14 user
  reviews (S), full page, G2 shows "Last updated: November 27, 2026".
  https://www.g2.com/products/bayzat-bayzat/reviews
- S4 P. Bayzat integrations, extract.
  https://www.bayzat.com/integrations
- S5 P. Bayzat App Store listing, excerpt.
  https://apps.apple.com/us/app/bayzat-the-work-life-platform/id1057593226
- S6 P. Keka UAE payroll, full page.
  https://www.keka.com/ae/payroll-software
- S7 P. Keka UAE pricing, full page (no prices on it).
  https://www.keka.com/ae/pricing
- S8 S. Keka on G2, full page, "Last updated: November 4, 2026".
  https://www.g2.com/products/keka/reviews
- S9 P. ZenHR UAE, extract.
  https://www.zenhr.com/en/hr-software-uae
- S10 P. GulfHR payroll, extract.
  https://gulfhr.ae/payroll-feature-enhancement/
- S11 P. Zoho Payroll UAE pricing, full page.
  https://www.zoho.com/en-ae/payroll/pricing/
- S12 P. Zoho People Plus UAE payroll, extract.
  https://www.zoho.com/en-ae/peopleplus/hcm-payroll-software.html
- S13 P. Yomly home, extract.
  https://yomly.com/
- S14 P. Paylite WPS page, extract.
  https://www.paylitehr.com/wps.html
- S15 C. Darwinbox blog (written by a competitor), extract.
  https://darwinbox.com/blog/10-best-payroll-software-uae-gcc-middle-east
- S16 P. HONO home, opened, no UAE text extracted.
  https://www.hono.ai/
- S17 P. Odoo 20 UAE payroll documentation, excerpt.
  https://www.odoo.com/documentation/20.0/applications/hr/payroll/
  payroll_localizations/united_arab_emirates.html
- S18 P. Oracle gratuity for UAE, excerpt.
  https://docs.oracle.com/en/cloud/saas/human-resources/fapua/
  gratuity-entitlement-and-payment-for-uae.html
- S19 P. SAP help, End of Service (UAE), excerpt.
  https://help.sap.com/docs/ERP_HCM/1103c43bc19c442e88752abce17e42fc/
  6a89a1d44599427f995eb00dc98844c5.html
- S20 P. UAE Government portal, payment of wages, "Updated on 14 Oct
  2026", text provided by MoHRE, full page.
  https://u.ae/en/information-and-services/jobs/Sector-of-employment/
  employment-in-the-private-sector/payment-of-wages

Repo evidence used: `docs/verification/2026-11-29-full-code-review.md`,
`-idea-coverage.md`, `-write-reflect-audit.md`, `-blank-pages.md`,
`-merged-build.md`; `docs/design/2026-11-29-uae-visual-benchmark.md`;
`docs/demo/coverage-3.md`; `HANDOVER.md`; `LEDGER.md` 24, 24m, 24q, 24r,
24s, 24t, 24u, 24x, 24aa, 24ab, 24ac, 24an, 24ap; `apps/web/DEMO.md`;
`apps/web/src/nav/areas` (55 area files); `packages/api/src` (41 areas,
about 50 route files); `packages/engine/src`.
