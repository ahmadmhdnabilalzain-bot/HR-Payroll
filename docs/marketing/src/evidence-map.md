# Evidence map for MubinFlow-vs-Bayzat-Keka.pdf (rebuilt 30 Nov 2026)

Rebuild: `bash docs/marketing/src/make-compare.sh`. Rows, vendor cells, source numbers and code paths are in `compare_rows.py`;
`build_compare.py` stops if a named path is missing and writes this file.

Rule applied: only differences. A row stays if the specific thing named is not documented by the vendor (the cell says what the vendor does document nearby), or only a genuine subset is (Partial, named). Rows where both vendors document the same thing as we do are dropped (list below).
Status words: Not documented = nothing found in the public pages read for that specific thing; Partial = the vendor documents a subset of it, named in the cell. Neither means the vendor lacks the feature.

Vendor evidence: `docs/research/2026-11-30-bayzat-feature-inventory.md` (bz = row number; about 230 distinct features) and `docs/research/2026-11-30-keka-feature-inventory.md` (kk = row, S-id or 23.x for the help-centre, API and review findings added 30 Nov; about 200 distinct features), with `2026-11-30-keka-api-and-reviews.md` and the help-centre raw file. Those feature counts are deliberately not on the sheet.
Our evidence: code paths below (code is the truth); `gap` = row id in `docs/verification/2026-11-29-feature-gap-table.md`.
Both inventories are partial reads (tool extraction of public pages; help-centre article bodies and the logged-in products not read).
No competitor price appears on the sheet (public figures conflict).

Counts: 30 rows where MubinFlow differs in our favour = 26 shown in the product demonstration + 4 available at handover; 23 rows where they are ahead. Their rows are whole modules or single features; ours are single mechanisms, so the counts are not a score.

| # | Row | Our status | Bayzat | Keka | Inventory refs | Gap row | Screen paths | Server or engine paths | Tests found |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Click any figure on a payslip and see the rule, the inputs and whether the sourc | Shown in demonstration | ND Has itemised payslips with attendance. | ND Has payslips and a pay register. | bz 5.1, 3.14; kk S11, 23.5 | PR-03 | apps/web/src/components/explain | packages/engine/src/explain | packages/engine/tests/explain.test.ts |
| 2 | Every payslip prints a list of what the engine did not calculate. | Shown in demonstration | ND Has itemised payslips. | ND Has payslips and payroll history. | bz 5.1, 16.11-16.13; kk S11, S12 | PR-03 | apps/web/src/pay | packages/engine/src/payroll/not-computed.ts | packages/engine/tests/payroll-payslip.test.ts |
| 3 | Each company records its WPS route (required, excluded or not yet confirmed); th | Shown in demonstration | ND Has SIF generation, validated before submission. | ND Has SIF generation and WPS salary checks. | bz 5.2; kk 1.1, 1.2 | WP-06 | apps/web/src/intel/pay/wps | packages/api/src/tenant/wps-route.ts, packages/engine/src/deadlines/dates.ts | packages/api/tests/wps-route.test.ts, packages/engine/tests/deadlines.test.ts |
| 4 | A built-in general ledger: a signed-off pay run posts its journal once, with tri | Shown in demonstration | ND Exports journals to QuickBooks, Xero, Tally. | ND Syncs payroll with ERPs and accounting. | bz 5.10, 19.4; kk 6a | IA-04 | apps/web/src/ledger/TrialPage.tsx | packages/api/src/ledger/payroll-events.ts, packages/api/src/ledger/period-close.ts | packages/api/tests/pay-journal.test.ts, packages/api/tests/ledger-control.test.ts |
| 5 | Emiratisation: an optimiser that tests hiring options against the dated target,  | Shown in demonstration | ND Has ratio monitoring (its blog). | ND Has live ratios to MOHRE. | bz 5.17; kk 1.6 | UC-01 | apps/web/src/emirati/NafisPage.tsx, apps/web/src/intel/workforce/Emiratisation.tsx | packages/engine/src/emiratisation, packages/api/src/emiratisation | packages/api/tests/emiratisation-api.test.ts, packages/engine/tests/emiratisation.test.ts |
| 6 | Sector configurations (bank, insurer, contractor) switch modules, wording and ru | Shown in demonstration | ND Has custom roles and approval flows. | ND Has plain-language policy set-up. | bz Section 9; kk Section 18 | AD-05 | apps/web/src/tenant, apps/web/src/setup/rule-change, apps/web/src/setup/rules | packages/tenant/src/tenants.ts, packages/api/src/tenant/pack-apply.ts | packages/api/tests/tenant-config-routes.test.ts, packages/tenant/tests/tenant.test.ts |
| 7 | Register of personal data held, requests from individuals with decisions, and a  | Shown in demonstration | ND Has encryption and role-based access. | ND Has a GDPR badge. | bz Section 13; kk Section 17 | DL-09 | apps/web/src/setup/privacy | none | none |
| 8 | Expense claims carry VAT and the supplier's tax registration number; the server  | Shown in demonstration | ND Has expense claims with receipt OCR. | ND Has expense policies and category locks. | bz 7.1, 7.2; kk Section 7 (VAT not found) | EX-01 | apps/web/src/pay/Expenses.tsx | packages/api/src/expenses/check.ts | packages/api/tests/expense-check.test.ts |
| 9 | Error remedy log and an inspection pack: how a mistake was fixed, and a bundle a | Shown in demonstration | ND Has audit trails. | ND Has audit-ready records. | bz 13.7; kk S12 | AN-09 | apps/web/src/reports/inspection | none | none |
| 10 | Each letter carries a code; anyone can enter it on a check page to confirm the l | Shown in demonstration | ND Has letters with digital signing. | ND Has offer and relieving letters. | bz 1.16, 1.17; kk Section 2 | DL-07 | apps/web/src/people/verify/Check.tsx, apps/web/src/people/verify/Codes.tsx | packages/api/src/letters | none |
| 11 | Traffic fines wait in a list to be charged to the employee or absorbed by the co | Shown in demonstration | ND Has vehicles as company assets. | ND Has mileage claims. | bz 5.6; kk S11 | AS-03 | apps/web/src/pay/Fines.tsx, apps/web/src/fleet/FineActions.tsx | none | none |
| 12 | Supplier bills with bank-change verification and a statement check. | Shown in demonstration | ND Has supplier invoices with approval flows. | ND No accounts payable documented. | bz 7.6, 7.7; kk Section 7 | EX-08 | apps/web/src/payables/BankCheck.tsx | packages/api/src/payables | packages/api/tests/payables-routes.test.ts |
| 13 | Month-end close checklist with a period-close sign-off, and a ledger rule that l | Shown in demonstration | ND Closes payroll only. | ND No close documented. | bz 16.13; kk Section 6 | IA-04 | apps/web/src/ledger | packages/api/src/ledger/period-close.ts, packages/api/src/ledger/close-gate.ts | packages/api/tests/month-end-routes.test.ts, packages/api/tests/ledger-control.test.ts |
| 14 | Import that loads data, with rollback and opening balances from a previous payro | Available at handover (build list: PLANNED_NEXT in docs/marketing/src/build.py; gap table CH-04) | ND Has bulk employee upload. | ND Has past leave-balance import. | bz 16.10; kk 23.9 | CH-04 | none (no screen) | none | none |
| 15 | Recording the basis for each deduction when it is applied (build list). | Available at handover (build list: PLANNED_NEXT in docs/marketing/src/build.py; gap table PR-26) | ND Has payroll deductions. | ND Has deductions in pay structures. | bz 5.1; kk 6a | PR-26 | none (no screen) | none | none |
| 16 | A settlement document is issued from the computed settlement; the leaver reads i | Shown in demonstration | ND Has a final-settlement report. | ND Has full and final settlement with gratuity. | bz 2.11; kk 1.3, 1.4 | GS-03 | apps/web/src/exitdocs/SignBox.tsx, apps/web/src/exitdocs/MyDoc.tsx | packages/api/src/exits/settlement.ts | none |
| 17 | Decision log showing how each decision was made, how quickly, and the routing us | Shown in demonstration | ND Has workflow event logs. | ND Has approval levels and a unified approvals inbox. | bz 9.2; kk Section 12 | AN-09 | apps/web/src/intel/governance/LatencyPage.tsx, apps/web/src/intel/governance/RoutingPage.tsx | none | none |
| 18 | Rules suggest a written caution or warning from late arrival, unjustified absenc | Shown in demonstration | ND Names a Violation Management app (no detail) and has attendance penalties. | ND Has penalisation policies that deduct pay. | bz 4.7, 4.13, 11.7; kk Section 5, 23.3 | TA-17 | apps/web/src/warnings | none | none |
| 19 | Suspension as a lifecycle state (build list). | Available at handover (build list: PLANNED_NEXT in docs/marketing/src/build.py; gap table CH-08) | ND  | ND  | bz Section 2; kk Section 3 | CH-08 | none (no screen) | none | none |
| 20 | Paper letters sent by courier are tracked. | Shown in demonstration | ND Has letter requests with digital signing. | ND Has document generation. | bz 1.16; kk Section 12 | none | apps/web/src/desk/courier | none | none |
| 21 | PRO cases, quotes and sharing with the PRO, and a register of government letters | Shown in demonstration | ND Offers PRO as a service and names a Visa Application Tracker app (no detail). | ND Tracks visa and Emirates ID expiry. | bz 16.8; kk 1.7 | UC-07 | apps/web/src/pro | none | none |
| 22 | Company by date: the organisation as it stood on a date you choose. | Shown in demonstration | ND Has an org chart. | ND Has an org chart and an employee timeline. | bz 1.11; kk Section 2 | CH-13 | apps/web/src/desk/asof | none | none |
| 23 | Bus-factor view flags work where only one person holds the knowledge, and role-r | Shown in demonstration | ND Has AI reporting. | ND Has HR analytics. | bz Section 10; kk Section 14 | CH-17 | apps/web/src/intel/ops/BusFactorPage.tsx, apps/web/src/intel/ops/CreepPage.tsx | none | none |
| 24 | Staff accommodation: housing and beds, kept with the people records. | Shown in demonstration | ND Tracks company assets. | ND  | bz 1.10; kk Section 2 | BN-06 | apps/web/src/intel/ops/HousingPage.tsx | none | none |
| 25 | Company cars with their charges and reminders, and fuel-card fills. | Shown in demonstration | ND Has vehicles as company assets. | ND Has mileage claims. | bz 1.10; kk Section 7 | AS-03 | apps/web/src/fleet, apps/web/src/desk/fuel | none | none |
| 26 | Safety incidents are recorded with reports, next to the people records. | Shown in demonstration | ND  | ND  | bz 1.2; kk Section 2 | UC-11 | apps/web/src/desk/safety, apps/web/src/intel/ops/PpePage.tsx | none | none |
| 27 | Contractor signals flag signs that a contractor may be working like an employee. | Shown in demonstration | ND  | ND  | bz Section 1; kk Section 2 | PR-31 | apps/web/src/intel/ops/ContractorsPage.tsx | none | none |
| 28 | Hospitality and logistics seed profiles (LEDGER 24w: deferred, not built). | Available at handover (LEDGER 24w) | ND Has custom roles and approval flows. | ND Has plain-language policy set-up. | bz Section 9; kk Section 18 | AD-05 | none (no screen) | none | none |
| 29 | Labour-law what-if on a copy, and a law watch that tracks changes against the co | Shown in demonstration | ND States alignment with UAE and KSA labour law. | ND States statutory rules updated automatically. | bz 3.4, 19.9; kk 6a | UC-08 | apps/web/src/intel/governance/LawPage.tsx, apps/web/src/intel/workforce/WhatIf.tsx | none | none |
| 30 | Reports and the explanation of each figure can be drawn as right-to-left Arabic  | Shown in demonstration | P Documents Arabic payslips and an Arabic leave-salary PDF. | ND Arabic output is not documented on its UAE or mobile pages. G2 lists Arabic as supported; the Android app lists none. | bz 5.11, 11.3, 14.2; kk 23.6 | AR-02 | apps/web/src/pdf/make.ts, apps/web/src/pdf/engine/mode.ts | none | none |

## Gap-table conflicts (vendor listed there while our cell says Not documented) and why each cell stands

- wps / WP-06 / Bayzat: WP-06 lists Bayzat from the owner-supplied secondary catalogue only; the Bayzat inventory (5.2) shows SIF generation and validation, no recorded route.
- emi / UC-01 / Keka: UC-01 is ratio reports, which Keka documents and the cell names; the row is the hiring-option optimiser and the Nafis list.
- vat / EX-01 / Bayzat: EX-01 is expense claims in general; the row is VAT and tax-number checks, which Bayzat does not document (inventory 7.1, 7.2).
- vat / EX-01 / Keka: EX-01 is expense claims in general; the row is VAT and tax-number checks (Keka inventory section 7: VAT not found).
- supp / EX-08 / Bayzat: EX-08 is accounts payable and supplier payments, which Bayzat documents and the cell names; the row is the bank-change verification and statement check ('ours is ahead on controls').
- pro / UC-07 / Bayzat: UC-07 is Bayzat's PRO services offering, which the cell names; the row is case tracking and a letter register inside the product.
- law / UC-08 / Bayzat: UC-08 is notice-period enforcement and labour-law updates, which Bayzat states and the cell names; the row is the what-if on a copy and the policy-text watch.

## Rows considered and dropped (the drop test: both vendors document something nearby that matches ours in kind, or the evidence is thin)

- Step-up check before a full bank account number shows: Bayzat documents MFA and re-authentication; Keka documents two-factor sign-in (help article 39946899604497).
- Sign-off chain where nobody signs twice; correction after sign-off: Both document approval flows (Bayzat payroll approval flow, Keka maker-checker); corrections exist in both.
- Audit trail with a tamper check: Both state audit trails; dropped under the depth rule (tamper check is not a separate documented thing in either).
- One switch that hides pay; time-boxed auditor seat; Emirates ID masking: Both document role-based access and custom roles; dropped under the depth rule.
- Arabic interface; Arabic payslips: Bayzat documents an Arabic interface and Arabic payslips; our Arabic wording awaits native review. Only Arabic reports and figure explanations remain, low in the table.
- Compensation planning; career lattice; pay-parity report: Keka documents compensation planning, career paths and pay-gap checks.
- Cut-off day; non-payroll payouts; supplier invoices (as a whole): Bayzat custom payroll cycles, Keka payroll groups and Bayzat accounts payable are nearby in kind; evidence for a clean difference is thin.
- Settlement by exit route; days of notice served; gratuity liability: Keka documents gratuity, 365-day and 5/6-day-week gratuity and tracked liability; Bayzat documents notice-period enforcement and gratuity edge cases.
- Leaver knowledge capture; concerns line: Bayzat documents exit surveys; both document ticketing and helpdesk.
- Sign-off levels; decisions by phone; overtime approval chain; expense approval chains: Both document approval workflows; Bayzat a WhatsApp connector; Keka an overtime approval chain and category approval chains.
- No-show flag; short-day flag; red flag for no payment account: Keka documents early-leaving penalisation, regularisation and WPS salary checks; Bayzat documents attendance rules and pre-submission file validation.
- Journal export with the client's own account codes: Both export journals; folded into the ledger lead.
- Bank statement matching: Keka documents reconciliation reports and the gap table lists Keka (BP-05).
- Structure sandbox: Gap table CH-15 lists Keka for an org restructure sandbox.
- Licence register for regulated roles: Gap table LD-02 lists Keka for compliance training with certificate expiry.
- Owner brief and board report; requisition templates; live liability figures: Both document AI reporting, requisitions with approvals, and (Keka) gratuity liability.
- Work-from-home evidence by a desktop agent: Keka documents remote clock-in with selfie and location and geo-location alerts; Bayzat states remote, field and hybrid support (inventory 4.11) and GPS check-in; evidence of remote work matches in kind.

## Where they are ahead (pages 3 and 4)

Drawn from the two inventories and our status in `docs/verification/2026-11-29-feature-gap-table.md`. UAE-national pension is shown as Not computed on the screen and in the payslip's not-computed list; no GPSSA figure is claimed.

- Native mobile apps: Bayzat on iOS and Android. Keka on Android; its app lists no Arabic. Ours: Phone layouts in the browser; no native app in the product today.
- Paying the bank directly: Bayzat: exchange-house and bank routes (its blog names Lulu). Keka: SIF file only. Ours: Files are made and checked; a person records the bank's reply; demo channel only.
- Applicant tracking depth: Both: AI CV ranking, video interviews, job boards, career pages. Ours: Requisitions, pipeline, scorecards, offers; no board posting or CV parsing.
- Learning courses: Bayzat LMS app. Keka Learn (add-on). Ours: Completion records and short safety trainings; no course library.
- Engagement surveys and recognition: Bayzat survey builder. Keka pulse surveys and rewards (add-on). Ours: Weekly pulse and closed results; no builder, no recognition wall.
- 360 feedback and nine-box: Both document 360 reviews and calibration. Keka adds a nine-box grid. Ours: Appraisal cycles, calibration, goals and OKRs; no 360 or nine-box.
- Project billing: Bayzat timesheet billing app. Keka project operations, Pro tier. Ours: Not in the product today.
- Insurance, cards and global accounts: Bayzat: health and motor insurance, Mastercard cards, JP Morgan accounts. Ours: Insurance cover and cards are recorded; nothing is brokered or issued.
- Integrations count and API: Bayzat 80+ named. Keka 100+, plus an API add-on (98 requests, no webhooks found). Ours: Open API with keys and webhooks; no named connectors.
- Biometric devices and face check-in: Bayzat: devices and face recognition with liveness. Keka: 120+ devices, offline kiosks. Ours: Settings for the company's own devices; check-in on web, phone or kiosk; no device code.
- Payroll for several entities: Keka: a payroll per trade licence. Bayzat: multiple entities on its payroll page. Ours: One legal entity per account.
- Payroll in several currencies: Bayzat: 130+ currencies. Ours: One currency per account.
- UAE-national pension: Keka: GPSSA employee and employer contributions. Ours: Shown as Not computed, on the screen and in the payslip's not-computed list.
- DEWS for DIFC: Keka: help article on DEWS contributions. Bayzat: its blog. Ours: Not in the product today.
- Annual-leave advance: Keka: GCC help article. Bayzat: leave-salary policy and report. Ours: Not in the product today.
- Duty resumption after long leave: Keka: GCC help article. Ours: Not in the product today.
- Air tickets: Bayzat: requests and policies. Keka: entitlements, multi-year claims, bookings. Ours: The entitlement is flagged at exit; no claim flow in the product today.
- Pay penalty for early leaving: Keka: early-leaving penalisation and penalisation policies. Bayzat: attendance penalties. Ours: A short day is flagged to HR with no pay effect.
- Pay benchmarks: Keka: pay bands, benchmarks and pay-gap checks; the client imports its own survey data. Ours: A slider for a pay change; drafts for share plans and bonus pools; no market data.
- Workflow builder: Bayzat Studio workflows. Ours: Configurable sign-off levels; no free-form builder.
- AI assistants: Bayzat assistants. Keka Copilot and an MCP server. Ours: Rule-based finders; no AI model.
- Receipt scanning: Both scan receipts. Ours: Reads text already in a PDF; no image scanning.
- Scheduled reports: Bayzat delivers scheduled reports. Keka says reports land in the inbox. Ours: Analysis builder and saved views; no scheduling.
