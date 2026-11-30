# Zoho research for the comparison sheet (UAE HR, payroll and finance)

Retrieved 30 Nov 2026 with Firecrawl (`firecrawl_scrape`, `firecrawl_search`). Companion files: `docs/research/2026-11-30-bayzat-*.md`, `2026-11-30-keka-*.md`, `docs/research/2026-11-25-competitor-analysis.md`, rows in `docs/marketing/src/compare_rows.py`.

## Method (read this first)

- Scope: Zoho Payroll UAE edition, Zoho People, and Zoho Books, Expense, Recruit and Workerly only where they bear on UAE HR, payroll and finance for a mid-size company. Zoho's own pages only; two review sites for cross-checking (Z23, Z24).
- Read modes. "MD" = full markdown (Z01, Z02, Z03 were read in full). "Q" = Firecrawl `query` extraction: wording is near-verbatim, and an "absent" answer is weak evidence. "S" = search-result excerpt only (page not opened). Quotes below come from MD pages unless the source is marked Q or S.
- Status words, as in `compare_rows.py`: **documented by the vendor** (D), **partial** (P: a genuine subset, named), **not documented in the pages we read** (ND). ND never means Zoho lacks it.
- No price appears in this file. Pricing model is described in section 3.
- Not read: Zoho People's UAE-specific help articles, the Payroll UAE help centre beyond Z09 to Z11, the Zoho marketplace listing, logged-in products. No UAE-specific Zoho People features page could be fetched (`/en-ae/people/features.html` and `/people/pricing.html` returned 404).
- Conflicts found, kept visible: (a) Z03 says the SIF is downloaded and then submitted "manually to the Wages Protection System (WPS) or through your bank's website"; Z05 says "you review it, click submit, and it goes to your bank". We treat file generation as documented and direct submission as unclear. (b) Audit trail plan gating: the UAE comparison page read directly (Z02) ticks it on all three plans; an older excerpt (Z13, S) shows it only on the higher of two plans. (c) The 25 Nov analysis said no Emiratisation feature was found; Z08 (18 Nov 2026) now says Zoho People can hold it as custom fields only.

## 1. Sources (all retrieved 30 Nov 2026)

| ID | URL | Mode | What it gave (cache or page date) |
|---|---|---|---|
| Z01 | https://www.zoho.com/en-ae/payroll/features/ | MD | UAE feature list (cache 30 Nov) |
| Z02 | https://www.zoho.com/en-ae/payroll/pricing-comparison/ | MD | Plan-by-plan feature gating, certifications (cache 29 Nov; prices not used) |
| Z03 | https://www.zoho.com/en-ae/payroll/whats-new/ | MD | Dated release notes Jan 2024 to 8 Sep 2026 (cache 29 Nov) |
| Z04 | https://www.zoho.com/payroll/gcc/ | Q | GCC page: WPS, gratuity, pension for nationals, Books journals (cache 29 Nov) |
| Z05 | https://www.zoho.com/en-ae/payroll/academy/payroll-operations/wps-payroll-software.html | Q | Zoho's WPS how-to (modified 12 May 2026) |
| Z06 | https://www.zoho.com/en-ae/payroll/academy/payroll-compliance/wps-in-uae.html | Q | WPS employer guide, validation claims (modified 30 Apr 2026) |
| Z07 | https://www.zoho.com/en-ae/payroll/academy/payroll-operations/hr-payroll-software-uae.html | Q | UAE HRMS buyer's guide, Arabic and mobile statements (modified 11 May 2026) |
| Z08 | https://www.zoho.com/en-mea/techbizz/hr-metrics-uae.html | Q | Emiratisation and Nafis FAQ (published 18 Nov 2026) |
| Z09 | https://www.zoho.com/en-ae/payroll/help/employer/reports/activity-logs.html | Q | UAE help: activity log, version compare |
| Z10 | https://www.zoho.com/en-ae/payroll/help/employer/pay-runs.html | Q | UAE help: pay run recall, disbursement account, Establishment ID |
| Z11 | https://www.zoho.com/en-ae/payroll/help/employer/settings/users-and-roles.html | Q | UAE help: roles, Super Admin |
| Z12 | https://www.zoho.com/people/pricing-comparison.html | S (full table in the result) | People plan gating, API calls per day, webhooks, sandbox, mobile apps |
| Z13 | https://www.zoho.com/peopleplus/plan-comparison.html | S (full table in the result) | People Plus: People and Payroll UAE columns, DEWS, WPS payment modes |
| Z14 | https://www.zoho.com/people/ | Q | People home: Android and iOS app, Zia, "50K+ businesses", "1M+ users" |
| Z15 | https://www.zoho.com/people/whats-new.html | S | People release notes: Zoho Payroll integration for the UAE (Oct 2023), activity log export |
| Z16 | https://www.zoho.com/ae/books/ | Q | Books UAE home headings: VAT and corporate tax, eInvoicing, audit trail, approvals, Zia, mobile app, API, Arabic |
| Z17 | https://www.zoho.com/ae/books/pricing/pricing-comparison.html | S (full table in the result) | Books gating: activity log, locking, approvals, API, webhooks, Zia list, Zoho Payroll and People integration |
| Z18 | https://www.zoho.com/ae/books/accounting-software-features/ | S | Bank feeds, reconciliation, transaction locking |
| Z19 | https://www.zoho.com/expense/whats-new.html | S | Expense: reimburse via Zoho Payroll, VAT on expenses |
| Z20 | https://www.zoho.com/en-ae/payroll/integrations/ | Q | Three integrations listed: Books, Expense, People |
| Z21 | https://www.zoho.com/mobile-apps.html | S | Workerly temp-worker app (one line) |
| Z22 | https://www.zoho.com/recruit/whats-new.html | S | Recruit to People offer sync (Dec 2024) |
| Z23 | https://www.g2.com/products/zoho-payroll/reviews | S | G2 Zoho Payroll, "Reviews (20)", mostly India and small business |
| Z24 | https://www.capterra.com/p/125768/Zoho-Recruit/reviews/ | S | Capterra: one excerpt on Zoho Recruit; Capterra pages for Payroll and People not read |
| Z25 | https://www.zoho.com/en-ae/payroll/academy/compliance/uae-employment-contracts.html | S | Excerpt only: gratuity "calculated automatically based on the contract type, separation type" |
| Z26 | https://www.zoho.com/in/books/help/banking/reconciliation.html | S | India-edition help on reconciliation; shows the feature exists in Books, not UAE evidence |

## 2. The 46 differentiator rows

Row numbers and keys follow `compare_rows.py` (LEAD 1 to 10, TABLE 11 to 46). Status D / P / ND. Notes name what Zoho does document nearby.

| # | Key | Our row | Zoho status | What Zoho's pages say | Src |
|---|---|---|---|---|---|
| 1 | why | Payslip figure explains itself | ND | Customisable payslip templates and a signature image on payslips (6 Jul 2026). No click-through to rule and inputs. | Z02, Z03 |
| 2 | audit | Hash-chained audit trail with verify | ND | Audit trail with "view different versions of an activity log report and compare the changes between them" (20 Mar 2026); export to PDF, CSV, XLS, XLSX. Tamper evidence: not on the page. | Z03, Z09 |
| 3 | ledger | Ledger inside the product | P | Payroll posts journals to Zoho Books: "Post journal entries automatically as soon as every payrun is completed". The ledger is Books, a separate product in the suite. | Z01, Z16 |
| 4 | wps | WPS route recorded per company | P | Establishment ID required; multiple Establishment IDs (10 May 2024); payment modes "WPS, non-WPS payments" (Z13, S). A required, excluded or unconfirmed route record is not documented. | Z03, Z10, Z13 |
| 5 | notcomp | Payslips mark what was not calculated | ND | Zoho documents computing pension for nationals (SPF, GRSIA, GOSI, GPSSA, SIO, PIFSS, ADPF); no "not computed" marker documented. | Z02, Z04 |
| 6 | emi | Emiratisation optimiser | P | Tracking only: "Nationality, Nafis registration and sponsoring entity can all be added as custom fields on the employee record and pulled into your reports." No target or what-if documented. | Z08 |
| 7 | hide | One switch hides pay | ND | Roles with "the modules and the level of access". Masking: not on the page. | Z11 |
| 8 | auditor | Read-only auditor seat that expires | P | Accountant connection: "My Accountant" tab through Zoho Practice (22 Jan 2026); Books plans include "1 User + 1 Accountant". Time-boxed read-only seat not documented. | Z03, Z17 |
| 9 | cfg | Per-client sector configuration | ND | Generic customisation: custom modules, Blueprint, custom functions (higher plans). No sector profiles documented. | Z02, Z12 |
| 10 | privacy | Personal-data request register | ND | GDPR, AICPA SOC, ISO 9001, 27001, 27017, 27018 listed as badges. No request register. | Z02 |
| 11 | nosigner | Nobody signs twice | P | "Set up customised or multi-tiered approval workflows" for salary revisions and payroll processing. Whether the preparer may approve is not on the page. | Z01, Z10 |
| 12 | correction | Correction needs a second person | P | "you can reject the approval and recall the pay run, provided you haven't recorded payment"; pay run reversal; resettlement payroll for exited staff (28 May 2024). Second-person rule not documented. | Z02, Z03, Z10 |
| 13 | entryfix | Proposed fix beside IBAN, name, date | P | Z06 (Q): the system "flags mismatches before they reach your bank", such as a wrong bank code or labour card number. Flags only; no proposed correction documented. | Z06 |
| 14 | netchange | Why one person's net pay moved | ND | Version compare on records (Z03); no month-to-month net-pay reason breakdown documented. | Z03 |
| 15 | vendors | Outsourced vendor hours vs agreement | ND | Nearby: Workerly, a separate temp-staffing product with timesheets and invoices (S, one line). | Z21 |
| 16 | basis | Basis recorded on each deduction | ND | Deductions can be imported and exported (May 2024, Jan 2025). Basis field not documented. | Z03 |
| 17 | bankmatch | Statement import and match | P | Books: "Automatically import transactions, categorise them, and streamline the reconciliation process". Preparer and signer must differ: not documented. Z26 is an India-edition help page. | Z18, Z26 |
| 18 | close | Period close with ledger lock | P | Books: "Lock transactions ... by specifying an end-of-period lock date". Second-person close sign-off not documented. | Z18 |
| 19 | supp | Supplier bank-change check | ND | Books has vendor bills, vendor portal, purchase approval; bank-change verification not documented. | Z17 |
| 20 | vat | VAT on claim held until decided | P | Expense: "You can now apply VAT on your expenses"; VAT reclaim through a partner integration. Pending VAT account not documented. | Z19 |
| 21 | eid | Emirates ID masked until shown | ND | Password-protected payslip view. No masking documented. | Z02 |
| 22 | seats | Duties kept apart | ND | Custom roles; Super Admin privilege (8 Sep 2026). No conflicting-pair check documented. | Z03, Z11 |
| 23 | remedy | Error remedy log, inspection pack | P | Z05 (Q): Zoho "creates an audit trail for every pay cycle. You're always MOHRE-ready." Remedy log and inspection bundle not documented. | Z05 |
| 24 | declog | Decision speed and routing report | ND | Not found. | Z02 |
| 25 | settle | Settlement signed in the app | P | "You can now generate and download a Final Settlement Agreement Form" (4 Sep 2026). Signing in the employee app not documented. | Z03 |
| 26 | routes | Settlement lines follow exit route | P | "Auto-calculate final settlements, including end of service gratuity"; excerpt: gratuity "based on the contract type, separation type". Per-route lines not read. | Z01, Z25 |
| 27 | served | Notice days from attendance | ND | Not documented. Attendance with mobile check-in exists on the top Payroll plan. | Z02 |
| 28 | warn | Warnings suggested from attendance | ND | Not documented. | Z02 |
| 29 | wfh | Work-from-home evidence with consent | ND | Nearby: attendance by web, mobile and facial recognition; geo and IP restrictions (People). No desktop agent. | Z12 |
| 30 | alumni | Alumni list with role alert | ND | Nearby: rehire of staff who left in the past financial year (22 Aug 2024). | Z03 |
| 31 | suspend | Suspension as a state | ND | Nearby: "Withhold salary: Pause and resume paying your employees' salaries". A pay hold, not a lifecycle state. | Z01 |
| 32 | lcode | Letter authenticity code | ND | Letter templates (salary certificate, bonus letter); no verification code. | Z02 |
| 33 | courier | Courier tracking | ND | Not documented. | Z02 |
| 34 | pro | PRO cases and government letters | ND | Nearby: "visas to work permits" document store and expiry reminders. | Z01, Z03 |
| 35 | asof | Company as it stood on a date | ND | Nearby: import of past salary revision history (23 Mar 2026). | Z03 |
| 36 | sandbox | Structure sandbox | P | People "Sandbox: Safely test and experiment with new features and integrations" (top plan). Team-structure drafts not documented. | Z12 |
| 37 | bus | Bus-factor and role-creep view | ND | Not documented. | Z12 |
| 38 | house | Staff accommodation | ND | Not documented. | Z02 |
| 39 | cars | Company cars, fuel cards | ND | Not documented. | Z02 |
| 40 | fines | Traffic fines: charge or absorb | ND | Not documented. | Z02 |
| 41 | safety | Safety incidents | ND | Not documented. | Z02 |
| 42 | contr | Contractor-as-employee signals | ND | Not documented. | Z12 |
| 43 | sectors | Hospitality and logistics profiles | ND | Not documented. | Z12 |
| 44 | law | Labour-law what-if and policy watch | ND | Nearby: a free online gratuity calculator and UAE law guides (S). No what-if on the company's own policy documented. | Z25 |
| 45 | regulated | Regulated-roles register | ND | Not documented. | Z02 |
| 46 | arpdf | Arabic report PDFs | P | "Payslips and salary letters can now be generated and sent in both English and Arabic"; app and portal in Arabic (3 Dec 2025). Reports and working in right-to-left PDF not documented. | Z03, Z07 |

Count: 46 rows covered. Status tally: P 15, ND 31, D 0 (no row's specific mechanism is documented in full by Zoho).

## 3. "They have, we do not" rows for Zoho

| Topic | What Zoho's pages say | Status | Src |
|---|---|---|---|
| Native mobile apps | People: "mobile app available for Android and iOS"; Payroll portal: "access their payroll information on the go with mobile app"; check in and out "using the mobile app"; Books apps on iOS and Android; Workerly temp-worker app. Mobile apps listed on every People plan. | D | Z01, Z12, Z14, Z16 |
| UAE WPS and SIF, and how | "Download SIF and bank advice files compliant with WPS". Bank-specific formats: Al-Ansari Exchange House (3 Jul 2024), CBD and ADCB (17 Dec 2024), HSBC bank advice (17 Dec 2024), Sharjah Islamic Bank (12 Jun 2025); `.sif` and `.csv` (8 May 2024); several employer bank accounts and Establishment IDs; Disbursement Account and Establishment ID mandatory (Z10). Validation: "validates every file before submission" (Z05, Z06, Q). The file is downloaded, then submitted manually or via the bank site (Z03); Z05 wording on "submit" is looser. Direct bank or MOHRE submission not documented. | D (generation), P (validation, submission) | Z01, Z03, Z05, Z06, Z10 |
| UAE gratuity | "Final settlement pay run: Auto-calculate final settlements, including end of service gratuity"; gratuity liability report by day and custom range; unpaid leave considered for expats over one year (5 Apr 2024); bulk final settlement with CSV or XLS import (12 Apr 2024); gratuity accrual posted to Books after every approved pay run (4 Feb 2026); loan eligibility from accrued gratuity (29 Dec 2025). | D | Z01, Z03 |
| UAE-national pension, DIFC DEWS | "Pension calculation (GPSSA, ADPF, GOSI, SPF, SIO, PIFSS, GRSIA)"; DIFC-DEWS summary report, DEWS report in USD (10 Oct 2025); jurisdiction mainland, offshore, free zone (Z13, S). | D | Z02, Z03, Z13 |
| Emiratisation, Nafis | Custom fields for nationality, Nafis registration, pension registration and sponsoring entity, pulled into reports. No tracking module, target or quota view documented. | P | Z08 |
| Arabic | Arabic app language for Payroll and the employee portal, chosen per employee (3 Dec 2025); bilingual payslips and salary letters; Books lists Arabic. | D | Z03, Z07, Z16 |
| Audit trail | Reports > Audit Trail (4 Feb 2025), version compare (20 Mar 2026), exports; People activity log export (Aug 2024) and payroll-setting audit logs (Jan 2026); Books activity log. Tamper evidence not documented. | D (log), ND (tamper check) | Z03, Z09, Z15, Z17 |
| Approvals | Pay run and salary revision approval on the middle and top Payroll plans; "Advanced approvals" with multi-tier workflows on the top plan only; People multi-level approvals on all paid plans; Books custom approval workflows. | D | Z02, Z12, Z17 |
| API and webhooks | Payroll: "Webhooks, incoming and outgoing" on the top plan only. People: webhooks on every plan; API with a daily call limit that rises by plan (Essential 5,000, Professional 10,000, Premium 15,000, Enterprise 25,000 calls a day) plus a paid add-on for more. Books: API requests a day by plan, incoming webhooks. A public REST API for Zoho Payroll UAE: not documented in the pages we read. | D (People, Books, webhooks), ND (Payroll API) | Z02, Z12, Z17 |
| Ledger inside the product | The ledger lives in Zoho Books, not in Payroll. Payroll to Books journals, separate mapping of employee and employer benefit contributions (21 Aug 2026), several paid-through accounts, petty cash. Books: manual and recurring journals, locking, bank feeds, reconciliation, VAT, corporate tax, UAE eInvoicing readiness (headings), budgeting, fixed assets. | D (in Books) | Z01, Z03, Z16, Z17, Z18 |
| AI assistant (Zia) | People: "ZIA - AI Bot" and "Zia brings intelligent, privacy-focused support to every part of Zoho People"; Books: writing assistant, insights, anomaly detection, forecasting, "Zia is the AI assistant in Zoho Books". On the Payroll UAE pages we read Zia is not documented (a SalesIQ chatbot for the employee portal, 28 Feb 2024, is). | D (People, Books), ND (Payroll UAE) | Z03, Z12, Z17 |
| Integrations count | Payroll UAE integrations page lists three: Books, Expense, People (Z20); release notes add Analytics, Practice, WhatsApp, SalesIQ. People: "50K+ businesses" and "1M+ users" (not an integration count). No integration count read for the Zoho marketplace. Books lists Microsoft 365, Slack, Dropbox, Stripe, PayPal and others. | P | Z03, Z14, Z17, Z20 |
| Pricing model | Payroll UAE: three named plans, charged per organisation per month with a base that includes 5 employees plus a per-extra-employee charge, lower if billed annually, excluding VAT, free trial of up to 14 days. People: per user per month, a free tier for a few users, five named plans, monthly or annual billing, paid add-ons (extra forms, storage, API calls, recruiter seats, learning), paid support tiers and a paid onboarding package. Advanced features are gated by plan (custom fields, approvals, leave and attendance, webhooks, custom functions). Two plan tables appear on the same People page. | D | Z02, Z12, Z13 |
| Other things Zoho documents | Multi-currency salary payments (early access, 20 Apr 2026); pay groups (early access, 30 Mar 2026); leave salary in advance (5 Mar 2026); WhatsApp payslip bot (13 Jan 2026); Zoho Analytics link (5 Dec 2025); recurring earnings from quarterly to biennial; air travel allowance (1 Jul 2024); Recruit to People offer sync (Dec 2024). | D | Z03, Z22 |

Review cross-check (Z23, Z24; mostly India and small business, so weak for UAE): G2 reviewers praise easy setup and self-service and name slow support and limited customisation; one says the missing feature is "running payrolls in batches". A Capterra reviewer of Zoho Recruit says "all available content is in English" for Arabic users. These match the 25 Nov complaints list; none contradicts a Zoho page.

Where Zoho is ahead (from what is documented): native mobile apps; a full accounting product behind payroll (bank feeds, reconciliation, VAT, eInvoicing readiness) with Zia AI; UAE payroll detail published in the open (bank-by-bank SIF formats, DEWS, GPSSA and other pension schemes, gratuity accrual posting, bulk and resettlement settlements); API and webhook tiers; breadth beyond payroll (recruit, learning, performance, shifts, biometric and kiosk attendance).

Where we are clearly ahead (the mechanism is not documented in the pages we read): rows 1, 2, 5, 7, 9, 10, 14, 15, 21 to 24, 27, 28, 32 to 35 and 37 to 45 of section 2. The strongest: figures that explain themselves, a hash-chained audit trail with a verify check, duties kept apart with a time-boxed auditor seat.

## 4. Zoho gaps: pending build

Standing rule: `LEDGER.md` section 24cv (30 Nov 2026). PENDING BUILD is a backlog status only: no dates, no promise to a customer; sales material says "Planned". "MubinFlow today" comes from `docs/marketing/src/features.txt` and a keyword search of `apps` and `packages` on 30 Nov; "not found" means no hit there, so confirm in code before the ledger row is final.

### 4a. Zoho also documents items already in the 24cv seed table (add Zoho to "Documented by"; no new row)

| Seed # | Seed capability | Zoho evidence | Src |
|---|---|---|---|
| 1 | Native mobile apps | People, Payroll portal, Books, Workerly apps | Z12, Z14, Z16, Z21 |
| 3 | Applicant tracking depth | Zoho Recruit, offer sync to People | Z22 |
| 4 | Learning courses | People LMS: course management, trainer portal, assessments | Z12 |
| 5 | Engagement surveys | eNPS, pulse and engagement surveys | Z12 |
| 6 | 360 feedback and nine-box | 360 feedback, multi-rater, nine-box (People Plus) | Z12, Z13 |
| 7 | Project and timesheet billing | Billing and invoicing integration on People timesheets | Z12 |
| 9 | Named integrations and count | Books, Expense, People, Analytics, WhatsApp, Practice; no count read | Z03, Z20 |
| 10 | Biometric devices and face check-in | People Kiosk, biometric integrations, facial recognition | Z12 |
| 11 | Several entities | Multi-entity management; multiple Establishment IDs (10 May 2024) | Z03, Z12 |
| 12 | Several currencies | Multi-currency salary payments, early access (20 Apr 2026) | Z03 |
| 13 | UAE-national pension (GPSSA) | Pension calculation for GPSSA, ADPF and Gulf schemes | Z02 |
| 14 | DEWS for DIFC | DIFC-DEWS summary report | Z02, Z03 |
| 18 | Free-form workflow builder | Blueprint, custom functions, custom workflows, custom schedulers | Z01, Z12 |
| 19 | AI assistants | Zia in People and Books | Z12, Z17 |
| 20 | Receipt scanning (OCR) | Books "Image to text"; Expense receipts (S) | Z17, Z19 |
| 21 | Scheduled report delivery | Custom schedulers for tasks and emails documented; scheduled report delivery itself not read | Z01 |

### 4b. New rows not in the seed table

| Capability | Zoho source and date | MubinFlow today | Status |
|---|---|---|---|
| Bank-specific SIF and bank-advice formats (Al-Ansari, CBD, ADCB, HSBC, Sharjah Islamic Bank; .sif and .csv) | Z03: 8 May 2024, 3 Jul 2024, 17 Dec 2024, 12 Jun 2025 | SIF file made and checked; per-bank layouts not found | PENDING BUILD |
| Gratuity accrual posted to the ledger after each approved pay run | Z03: 4 Feb 2026 | Payroll journal posting exists (20.06); accrual posting not found | PENDING BUILD |
| Gratuity liability report by chosen date or range | Z03: 8 Apr 2024, 17 Dec 2024 | Not found in the feature manifest | PENDING BUILD (check) |
| Bulk final settlement from an imported file, with unpaid leave for gratuity | Z03: 12 Apr 2024, 2 Mar 2026 | Not found | PENDING BUILD |
| Resettlement pay run for staff who left without full pay | Z03: 28 May 2024, 8 Oct 2025 | Not found | PENDING BUILD |
| Recurring and unit-based or formula earnings (quarterly to biennial), basic from gross, air travel allowance | Z03: 16 Apr 2024, 1 Jul 2024, 13 Oct 2025, 21 Nov 2025, 14 Jan 2026 | Not found (bonus runs and loans exist) | PENDING BUILD |
| WhatsApp payroll bot: payslip download as password-protected PDF, payroll notifications | Z03: 19 Feb 2025, 13 Jan 2026 | Decisions by phone through a messaging app (24.14); no payslip bot | PENDING BUILD |
| Employee requests a loan from the portal; loan limit from accrued gratuity | Z03: 29 Dec 2025, 20 Jan 2026 | Loans and advances (7.08); self-request and limit not confirmed | PENDING BUILD (check) |
| Pro-rated employer and employee social-security contributions by days worked | Z03: 20 Mar 2025 | Not found | PENDING BUILD (check) |
| Compensatory off; Bradford absence score | Z12, Z13 (S) | Not found | PENDING BUILD |
| Shift rotation, shift patterns, shift change requests | Z12 (S) | Rosters and shifts exist; rotation not found | PENDING BUILD |
| Benefits plan enrolment and eligibility, dependants management | Z13 (S, US-style People Plus column) | Benefits recorded beside pay | PENDING BUILD (scope to confirm) |
| Accountant collaboration workspace | Z03: 22 Jan 2026 | Auditor seat and evidence room only | PENDING BUILD |
| Mail merge and e-signature template library for HR documents | Z12 (S) | Letters from templates and on-screen signing exist (3.04, 3.08); merge and template library not found | PENDING BUILD (check) |
| Import of past salary revision history; SWIFT code on bank records | Z03: 23 Mar 2026, 20 Mar 2025 | Pay before joining (4.11); the others not found | PENDING BUILD (minor) |
| Books-level finance breadth: bank feeds, VAT and corporate-tax filing, UAE eInvoicing readiness, sales invoicing, inventory, fixed assets, budgeting | Z16, Z17, Z18 | Ledger, supplier payables, bank reconciliation exist; sales invoicing, inventory, assets not found | PENDING BUILD (scope to confirm) |
| Temp-worker staffing (schedule temps, timesheets, invoices) | Z21 (S) | Not in product | PENDING BUILD (scope to confirm, likely out of scope) |
| Compliance attestations listed (AICPA SOC, ISO 27001, 27017, 27018, 9001) | Z02 | None documented by us | Owner to rule (certification, not a feature) |
| "Giving module" on the top Payroll plan | Z02 | Meaning not explained in the pages read | Not logged until understood |

### 4c. Documented by Zoho only, or also by Bayzat or Keka

Based on a keyword search of `2026-11-30-bayzat-feature-inventory.md` and `2026-11-30-keka-feature-inventory.md` on 30 Nov.

Documented by Zoho only (no hit in either inventory): bank-specific SIF formats by named bank (the Keka file records bank-by-bank WPS integrations as "Not found"); gratuity accrual posting to the ledger; bulk final settlement from an imported file; resettlement pay run; Bradford score; SWIFT codes; mail merge; formula earnings and the interval set of scheduled earnings; the DEWS-in-USD report; the WhatsApp payslip bot (the Bayzat inventory names a WhatsApp integration in a list, so only the payslip bot is Zoho only).

Also documented by Bayzat or Keka: air ticket and travel allowance (both); compensatory off (Keka); shift rotation (Keka); leave encashment (Bayzat); dependants and insurance cards (Bayzat); multi-entity (Keka, Bayzat); biometric and kiosk (both); ISO 27001 and SOC 2 (both); cost centres or tags (both); accountant role (a Bayzat G2 remark only); pension and DEWS (Keka, Bayzat, per seed rows 13 and 14).

## 5. MubinFlow has, the Zoho pages we read do not document

All "not documented in the pages we read". Sales material may call these ours only in that wording.

- A payslip figure that opens to its rule, inputs and source status, with a PDF export.
- An append-only, hash-chained audit trail with a verify check and a tamper demonstration.
- Payslips that list what the engine did not calculate, with the reason.
- One switch that hides money on screens, PDFs, exports and document reading; Emirates ID masked until shown.
- A time-boxed, read-only auditor seat and an evidence room.
- A duties-kept-apart page that checks pairs of actions no one should hold together; a pay-run chain in which nobody signs twice, enforced on the server.
- A second person decides corrections to a paid month; an error remedy log and an inspection pack; a decision speed and routing report.
- Emiratisation hiring options tested before a decision (optimiser against the target), and a company-by-date view.
- WPS route recorded per company (required, excluded, not yet confirmed).
- Net-pay change breakdown per person; basis recorded on each deduction.
- Settlement lines that follow the exit route, with notice days counted from attendance; settlement signed in the app.
- Warnings suggested from attendance; work-from-home evidence with consent; alumni list with a role alert; suspension as a recorded state.
- Letter authenticity code with a public check page; courier tracking; PRO cases and a government-letter register.
- Structure sandbox for team merges; bus-factor and role-creep views.
- Staff accommodation, company cars and fuel cards, traffic-fine charge or absorb, safety incidents, contractor-as-employee signals, outsourced vendor hours against the agreement.
- Per-client sector configurations (bank, insurer, construction; hospitality and logistics seeds) and a regulated-roles register.
- A personal-data request register with decisions and a retention run.
- Supplier bank-change verification; period close signed by a second person; VAT on an expense claim held in a pending account until decided.
- A labour-law what-if that changes nothing, and a law watch.
