# Inventory A: capabilities from LEDGER.md lines 1 to 2800

Source: `LEDGER.md` read in full, lines 1 to 2800 (branch `claude/affectionate-carson-0qoxdu`). Research only; no code edited.

**Status key.**
- BUILT: ledger says built, and a screen directory under `apps/web/src` or a package under `packages/` exists (checked by listing the directories).
- AT HANDOVER: on the deployed live build (wave 1d, section 23) or merged into the session branch at handover (section 24), at demo-scene level.
- PLANNED: owner or Claude ruled it in and queued it; not built.
- DEFERRED: the ledger says later, Monday, backlog, phase 2, behind a connector, or parked.

**Honesty note from the ledger itself (24c, line 1165):** the features built in the 29 Nov session are "demo scene" (in-memory demo state), not "backed" (API, migration, RLS, audit, tests) and not "verified" in a browser. Package-backed items are called out. Marketing must not claim more than "demo scene" for web screens, and must never claim legal compliance (24s, 24t, line 1619 to 1656).

Ledger refs use section id plus line number, for example `S24d L1170`.

## A. Payroll and statutory engine

| Feature | Module | Status | Customer outcome | Ledger ref |
|---|---|---|---|---|
| Gratuity and final settlement with a full trace | packages/engine (gratuity, settlement) | BUILT | Every end-of-service figure shows how it was worked out. | S4 L155, S6 L187 to 206 |
| Rule-change preview | packages/engine (preview.ts) | BUILT | See what a law change does to pay before it applies. | S4 L155 |
| English and Arabic explanation of every figure ("Why this number") | packages/engine (explain), apps/web/src/pdf/explain.ts | BUILT | Any employee or auditor sees the reasoning behind a number. | S4 L155, S19 L726 to 733 |
| Case library and demo command | packages/engine (cases, cli) | BUILT | Worked examples that check the engine. | S4 L155 |
| WPS salary file (SIF) generator and validator, with routing codes and report | packages/wps | BUILT | Salary file made and checked before it goes to the bank. | S4 L158 to 162, S9 L234 to 336 |
| Honest WPS wording: layout matches two bank guides, unconfirmed by MOHRE | packages/wps | BUILT | No false "WPS compliant" claim. | S3 L72 |
| Monthly payroll engine: proration, sick and maternity pay, overtime, rest-day and holiday work, night shift, deduction cap order, GPSSA, leaver month | packages/engine (payroll, rules) | BUILT | Payslip computed from UAE rules with every step explained. | S10 L338 to 459 |
| Payslip refuses unsourced statutory values (no default for unsourced) | packages/engine, rule packs | BUILT | Wrong pay cannot come from a guessed number. | S3 L65, S10 L368 |
| GPSSA pension for UAE nationals | packages/engine | AT HANDOVER | Shown as "Not computed" by decision until the fund rate is confirmed. | S10 L368, S18 L666, S21 L818 |
| Pension (WP20) page for nationals | apps/web/src/emirati (PensionPage.tsx) | AT HANDOVER | Pension status page; figure stays "not computed". | S21 L818, S24 L1070 |
| Entered pay components and settlement shown but not paid through WPS | packages/api (payroll) | BUILT | Settlement visible next to the run, paid outside the file. | S3 L77 |
| Pay run: draft, review, fix problems, sign off, approve, hash re-check, void | packages/api (payroll), apps/web/src/payrun | BUILT | Pay run with every problem caught plainly before approval. | S11 L479 to 489, S16 L602 |
| Pay-run approval with two people (separation of duties), MFA | packages/api, packages/contract | BUILT | Nobody approves their own pay. | S3 L77 |
| Salary and bank-detail writes need MFA and are bound to their version | packages/api | BUILT | Pay data cannot be changed silently. | S12 L493 to 516 |
| Bad bank account check on approval; correction record with two-person sign-off; file re-issue chain | packages/api (payroll, sif) | BUILT (API, tested) | A wrong IBAN is caught before money moves and fixed with an audit trail. | S24ab L1785, S24ac L1831 to 1898 |
| IBAN auto-fix chips on validation errors | apps/web/src/autofix | BUILT | One tap fixes IBAN, date or name format errors. | S24n L1509, S24ac L1831 |
| Payroll IBAN, ghost-employee and fraud checks | apps/web/src/intel/governance (FraudPage) | AT HANDOVER | Duplicate account, phone or ID flagged for review. | S24j L1338 to 1342 |
| Step-up approval for IBAN changes and urgent bonuses | apps/web/src/intel/governance (StepUpPage) | AT HANDOVER | Out-of-band confirmation on the approver's own device (flow only in demo). | S24j L1343 to 1347 |
| Recent-MFA step-up before money actions (15-minute window) | packages/api (auth) | BUILT (API) | Money actions need a fresh second factor. | S24ai L2672 to 2684 |
| Bonus and commission (pay, statement, clawbacks, report) | apps/web/src/commissions, apps/web/src/desk/bonus | BUILT | Variable pay calculated, signed and reported. | S23 L901 to 905, S24i L1304 |
| Commission hold-back until client pays; commission clawback | apps/web/src/commissions (Clawbacks.tsx) | AT HANDOVER | Commission held and released by visible rule with sign-off. | S24i L1304, S24l L1424 |
| Bonus (WP21) and commission (WP30) | commissions, desk/bonus | AT HANDOVER | Listed as not built at coverage 3, then shipped in wave 1 (3B). | S21 L818, S23 L901 |
| Other pay (extra pay types) | apps/web/src/otherpay | BUILT | Allowances and one-off pay handled in the run. | S24 (dir) L1070 |
| Pay effects, next-run view and next journal | apps/web/src/payfx | BUILT | See what a change does to the next pay run and its journal. | S24n L1498 |
| "See what changed" on net pay with plain breakdown | apps/web/src/netchange | BUILT | Employee sees why net pay moved. | S24n L1500 |
| Past runs, revisions, corrections, loans, fines, settlements, expenses lists | apps/web/src/pay | BUILT | Pay history and adjustments in one place. | S19 L760 |
| Settlement (end of service) with leave pay and gratuity | packages/engine, apps/web/src/pay/Settlements.tsx | BUILT | Final pay computed and shown, 14-day due date. | S3 L87, S6 L192 |
| Reimbursements paid with payroll but outside the SIF | packages/api (expenses) | BUILT | Expense repayments ride on the pay run. | S3 L117 |
| Hide amounts masking everywhere including PDFs | apps/web/src/ui (maskText) | BUILT | Show the screen without showing pay figures. | S22 L887, S24ab L1819 |
| Payslips, past payslips, "Paid to / Paid on" | apps/web/src/people (Payslip, PastPayslip), me/MyPayslips | BUILT | Employee reads and downloads own payslips. | S21 L813, S23c L1037 |
| Salary-file download masked while amounts hidden | apps/web/src/ui | BUILT | Pay file never leaves on a shared screen. | S24ab L1828 |
| Pay masking: totals null without view-pay-cost permission | packages/api (month-end routes) | BUILT (API) | Finance readers without pay rights see no salary totals. | S24ad L1962 |
| Employee-expense claim rules (mileage, per diem, limits, duplicates) | packages/api (expenses), packages/engine (tax/employee-expense) | BUILT (API) | Claims checked against policy limits and duplicates. | S3 L117 to 145 |
| Salary advance request through the signed chain | apps/web/src/leaveadv | AT HANDOVER | Advance requested, capped by deduction rules; not a loan product. | S24g L1258 |
| Compensation slider (swap cash for benefits, cost unchanged) | apps/web/src/intel/pay/slider | AT HANDOVER | Proposal showing effect on basic, gratuity and contract. | S24j L1346 to 1349 |
| Career lattice with gratuity projection (engine only) | apps/web/src/intel/pay/lattice | AT HANDOVER | Staff see grade path and gratuity estimate. | S24k L1387, S24l L1447 |
| Dependants, visa and school/air-ticket allowances | apps/web/src/intel/pay/dependants | AT HANDOVER | Dates and balances tracked; PRO share 60 days early. | S24h L1272 |
| Business-travel and per-diem settler | apps/web/src/intel/pay/travel | AT HANDOVER | Approved trips turn into per-diem and receipts. | S24h L1277 |
| Recurring pay items | apps/web/src/intel/pay/recurring | AT HANDOVER | Standing pay items scheduled with visible rule and undo. | S24b L1132 |
| Live gratuity liability ticker | apps/web/src/intel/pay/liability | AT HANDOVER | Always-current end-of-service liability. | S24g L1234, S24g L1245 |
| Multi-currency remittance split on payday | not built | DEFERRED | Needs licensed partner and MOHRE/WPS position first. | S24h L1292 to 1294 |
| Payroll cash-flow forecast | not built | DEFERRED | Needs bank and receivables connectors; forecasts only, no financing. | S24i L1325 |
| Earned wage access, KPI-linked pay | not built | DEFERRED | Not built on purpose; "withdraw earned wage" rejected. | S24 L1071, S24n L1529, S24o L1548 |
| Direct bank-specific WPS rules | not built | DEFERRED | Needs each bank's spec. | S24 L1070, S24g L1233, S24g L1246 |
| Salary cards / extras for El Nilein | not built | DEFERRED | Not assumed; owner decides after test pass. | S24u L1727, S24as L2799 |
| Pay inputs shown before WPS 85% test, ILOE | packages/engine | DEFERRED | Listed as not computed on every payslip. | S10 L395 |
| Employee-agreed bank formats | packages/wps | PLANNED | First bank test upload to confirm SCR count padding. | S9 L324 to 328 |

## B. People, HR core and documents

| Feature | Module | Status | Customer outcome | Ledger ref |
|---|---|---|---|---|
| People directory and records, history | apps/web/src/people, packages/api (people) | BUILT | One record per person with history. | S3 L111, S19 L760 |
| Org chart, reports-to, responsibilities per position | apps/web/src/people (org), bb3 | AT HANDOVER | See who reports to whom and who owns what. | S22 L854, S23 L923 |
| Org chart PNG/PDF export | apps/web | PLANNED | Share the chart as a file. | S23 L931 |
| Grades (5C), KPIs, company guidelines beside names; starting level by position | bb3, apps/web/src/people | AT HANDOVER | Grade and level visible on every name. | S22 L856, S23 L923 |
| Profile hub (onion profile, five daily facts first) | apps/web/src/people, me | AT HANDOVER | Open a person and see the facts that matter. | S23 L923, S24n L1514 |
| Org merge sandbox (drag departments, severance from engine) | apps/web/src/desk | AT HANDOVER | Try a restructuring and see its cost before acting. | S24h L1270 |
| Bus-factor tester | apps/web/src/intel/ops (BusFactorPage) | AT HANDOVER | Spot single points of failure and propose cross-training. | S24h L1271 |
| Role-creep indicator | apps/web/src/intel/ops (CreepPage) | AT HANDOVER | Prompt HR when work drifts from the role profile. | S24i L1311 |
| Skills (opt-in from certificates, training, goals) | apps/web/src/intel/ops (SkillsPage) | AT HANDOVER | Skills register built from records. | S24g L1248 |
| Onboarding track | packages/api (onboarding), apps/web (welcome/people) | BUILT | Plain progress track for new joiners. | S3 L105, S24n L1515 |
| Relocation soft-landing timeline for new hires | not built | PLANNED | One checklist of tasks, dates and PRO steps. | S24k L1385 |
| Exit and resignation flow with clearance | apps/web/src/resign, packages/api (exits) | BUILT | Resignation, notice, last day and settlement in one flow. | S3 L87 to 94, S24g L1235 |
| Exit documents (clearance, signing, route) | apps/web/src/exitdocs | BUILT | Exit paperwork signed in a defined chain. | S24 L1070 |
| Regulated roles: non-objection, 5-day resignation notice, mandatory exit interview | apps/web/src/regulated-roles | AT HANDOVER | Bank and insurer exit rules built into the flow. | S24o L1551 to 1555 |
| Role and licence register in the expiry feed | apps/web/src/regulated-roles | AT HANDOVER | Licences of regulated staff tracked. | S24l L1427 |
| Exit interview and knowledge capture (consented, searchable wiki) | apps/web/src/intel/people (Exit, Knowledge) | AT HANDOVER | Know-how kept when someone leaves. | S24k L1397 to 1400, S24g L1256 |
| Alumni and boomerang rehire list | apps/web/src/intel/people (Alumni) | AT HANDOVER | Rehire list with consent at exit. | S24j L1358 |
| Retention-risk indicators from HR-owned data | apps/web/src/intel/people (Retention) | AT HANDOVER | HR sees leave, sickness, pay position, with basis. | S24g L1254 |
| IP-leak protection checklist at offboarding | not built | DEFERRED | Access review of company systems only. | S24h L1296 to 1298 |
| Equipment return at exit (internal steps) | apps/web/src/it | AT HANDOVER | Equipment clearance on exit. | S24g L1235, S24g L1246 |
| Employee documents, expiry feed (visa, labour card, passport, insurance) | apps/web/src/docs, home/Expiries.tsx, bb6 | BUILT | One expiry feed with 30, 60, 90-day counts. | S22 L858, S24 L1058 |
| Document upload and sharing between staff | apps/web/src/docs, packages/api (files) | BUILT | Staff attach and share documents. | S1 L32, S3 L147 |
| Document vault with retention settings | packages/api (documents, library) | BUILT (API) | Statutory documents by type with expiry alerts. | S3 L147 |
| Policy library with acknowledgement receipts | packages/api (library) | BUILT (API) | Read receipts on company policies, not signatures. | S3 L147 |
| EXIF/metadata stripping on uploads | packages/api (files/strip-metadata) | BUILT | Photos stored without location data. | S24ae L2174 to 2185 |
| Letters and templates: signing chain, drop-down purposes, embassy, bank | bb1, packages/api (letters), apps/web | AT HANDOVER | Employee asks for a letter; the right chain signs it. | S22 L857 to 862, S23 L919 |
| HR can create and edit letter templates | bb1 | AT HANDOVER | Template editor, no typing for employees. | S22 L862 |
| Salary certificate with verification code | packages/api (letters) | BUILT | Verifiable digital salary certificate. | S24h L1290 |
| Verification page with scannable QR | apps/web | PLANNED | Anyone can check a letter by scanning. | S24n L1495 |
| Live paper preview of letter before sending | apps/web | PLANNED | See the letter as it will print. | S24n L1510 |
| Official PDFs with letterhead and logo for every report, payslip, letter | apps/web/src/pdf (own writer) | AT HANDOVER | Print gives a letterhead PDF with verification code. | S22 L865, S23b L991 to 997, S24a L1076 |
| Anomaly and remedy PDFs, report templates | apps/web/src/pdf | DEFERRED | Stash lost; redo later. | S23b L994 to 997 |
| CSV and Excel beside every downloadable document (own .xlsx writer) | apps/web/src/reports, pdf | AT HANDOVER | Every download also as CSV and Excel. | S24a L1078 |
| Electronic signature on documents ("Sign document electronically") | apps/web (e-sign), packages/api | AT HANDOVER | Documents signed in app; no legal validity claimed. | S20 L786 |
| E-signature registered at employee onboarding | apps/web | AT HANDOVER | Signature identity set up when someone joins. | S20 L786 |
| Request catalogue (asks): letters, access, equipment, travel | apps/web/src/asks, me/ask | AT HANDOVER | One place to ask for anything, routed to the owner. | S22 L863, S24 L1054 |
| Access or role change request through signing chain | auth1, apps/web/src/me/MyAccess.tsx | AT HANDOVER | Employee asks for access; chain approves. | S22 L850, S24 L1054 |
| Warnings and disciplinary cases with letters | apps/web/src/warnings | BUILT | Warning case with letter and history. | S24 (dir) L1070 |
| Labour-dispute evidence binder | apps/web/src/intel/governance (BinderPage) | AT HANDOVER | Dossier of warnings, attendance, acknowledgements; no admissibility claim. | S24i L1316 |
| Emiratisation headcount by nationality, NAFIS page, profile block | apps/web/src/emirati, packages/engine/src/emiratisation | BUILT | Headcount by nationality; targets not asserted for banks. | S16 L614, S24o L1556 |
| Emiratisation targets 45% banks, 30% insurers on requisition; optimiser warns on cuts | apps/web/src/emirati | PLANNED | Targets with a warning against headcount cuts. | S24o L1556 to 1560 |
| Recruitment-agency tracker with guarantee period | apps/web/src/desk/agency | AT HANDOVER | Agency payables held if hire resigns in guarantee. | S24k L1375 |
| Referral bounty | apps/web/src/recruiting | PLANNED | Payout proposal after probation, signed off. | S24i L1312 |
| Dependants and visa tracking, PRO share 60 days early | apps/web/src/intel/pay/dependants | AT HANDOVER | Early warning on dependant visas. | S24h L1272 |
| Contractor misclassification shield | apps/web/src/intel/ops (ContractorsPage) | AT HANDOVER | Flags for HR on contractor signals; no legal conclusion. | S24h L1284 |
| Housing and bed-space optimiser | apps/web/src/intel/ops (HousingPage) | AT HANDOVER | Accommodation, lease and utility dates in expiry feed. | S24j L1355 |
| PPE and uniform lifecycle | apps/web/src/intel/ops (PpePage) | AT HANDOVER | PPE with expiry and reorder tasks. | S24i L1312 |
| Equity, phantom-share, profit-share visualiser | apps/web/src/desk/equity | AT HANDOVER | Visualise entered figures; no valuation invented. | S24j L1352 |
| Hospitality and logistics seed profiles, Dana pack | packages/tenant | DEFERRED | Later next week. | S24w L1900 |
| Document intelligence (read a document, prefill entry) | apps/web/src/docread | AT HANDOVER | Drop a document; extracted fields prefill with confidence marks; honest limit stated. | S24a L1102 to 1116 |
| Document dropzone for bundles of scans | apps/web/src/docread (DropDocument) | AT HANDOVER | Drop many scans at once. | S24n L1513 |
| Real OCR / document-AI service | not built | DEFERRED | Needs an account and data-protection check. | S24a L1112, S24c L1155 |

## C. Time, leave, scheduling and operations

| Feature | Module | Status | Customer outcome | Ledger ref |
|---|---|---|---|---|
| Leave: every type incl. maternity, requests, balances, calendar-day, approvals | packages/api (leave), apps/web/src/timeoff, me/MyLeave | AT HANDOVER | Every leave type can be requested and decided. | S22 L859, S23 L903 |
| Leave rules merged (pa) | packages/engine/src/leave | BUILT | Leave accrual and law rules in the engine. | S24 L1049 |
| Leave date picker with team-coverage overlay | apps/web/src/timeoff | PLANNED | Pick dates while seeing who else is away. | S24n L1504 |
| Absence handling: unexplained absence, calls, justification, pay impact | apps/web/src/absence | BUILT | Absence chased and costed by the app. | S24 (dir) L1070 |
| Attendance: clock in and out, timesheets, corrections, overtime, rosters | packages/api (attendance, time), apps/web/src/clock, time | BUILT | Hours recorded and frozen for pay. | S3 L81, S11 L479 |
| Work-from-home tracking: active time, app categories, hourly location, consent, pause, retention, no screenshots or keystrokes | packages/api (wfh) | BUILT (API) | Remote work evidence with employee control. | S1 L36, S3 L81, S3 L71 |
| Clock-in selfie and single location fix (tenant setting, retention) | apps/web/src/clock | AT HANDOVER | Photo and one location at clock-in, visible to employee and HR. | S24r L1605 to 1617 |
| Schedules: six weeks, My schedule, planned weeks | bb4, apps/web/src/ops, shifts | AT HANDOVER | Staff schedules exist and are findable. | S22 L850, S23 L923 |
| Operations area: Today, Team today, Tasks, Schedules, Attendance today | apps/web/src/ops | AT HANDOVER | GM sees what everyone is doing today. | S22 L851 to 853, S23b L978 |
| Shared task list, My tasks, deadlines | apps/web/src/tasks, ops | AT HANDOVER | Tasks and deadlines per person. | S22 L851, S23b L978 |
| Shift patterns, rotations, coverage, open shifts, swaps, availability, branch pay | apps/web/src/shifts | AT HANDOVER | Rosters with coverage rules and branch pay calendars. | S24e L1199 to 1205, S24g L1233 |
| Open-shift board bidding | apps/web/src/shifts (OpenShifts) | PLANNED | Open shifts claimed with rules. | S23b L982, S24e L1200 |
| Auto-scheduling leave-aware, per-branch SIF, cross-branch transfers with cost split | apps/web/src/shifts | PLANNED | Branch-level payroll and staff loans. | S24e L1201 to 1204 |
| Holiday, Ramadan and Friday-prayer clash checker | apps/web/src/intel/ops (ClashPage) | AT HANDOVER | Invites and rosters checked against UAE calendar. | S24h L1278 |
| Emergency roll-call | apps/web/src/intel/ops (RollCallPage) | AT HANDOVER | People report their own status; no location tracking. | S24i L1315 |
| 1-on-1 copilot from app records | apps/web/src/intel/ops (OneOnOnePage) | AT HANDOVER | Prepared talking points from goals, tasks, leave. | S24h L1275 |
| Heat-index midday-break evidence | not built | DEFERRED | After MOHRE text read; no compliance claim. | S24i L1322 to 1325 |
| Geofenced field attendance (at clock-in only) | not built | DEFERRED | After research; no continuous GPS. | S24i L1328 to 1330 |
| Temp-worker dispatch | not built | DEFERRED | Licensed agencies only, after MOHRE check. | S24k L1401 |
| Labour crews, trades, papers (construction) | apps/web/src/labour | AT HANDOVER | Crew and trade documents tracked. | S24j L1338 |
| Client-site credential passport | apps/web/src/intel/governance (PassportPage) | AT HANDOVER | Worker cleared for a site only while documents are in date. | S24j L1338 |
| Fleet: cars, plates, insurance and registration expiry, fines, Salik, handover checklist, driver recovery proposal | apps/web/src/fleet | AT HANDOVER | Cars and fines tracked; recovery from pay is a proposal needing sign-off. | S24a L1086 to 1094 |
| Fuel and maintenance anomaly detector | apps/web/src/desk/fuel | AT HANDOVER | Flags fuel lines against leave and travel. | S24k L1381 |
| Vendor SLA verifier (QR check-in) | apps/web/src/desk/vendors | AT HANDOVER | Missed vendor hours shown against the invoice. | S24k L1378 |
| IT requests: equipment and access, IT queue, stock, assets on the employee | apps/web/src/it | AT HANDOVER | Staff ask IT in app; assets follow the person. | S24a L1081 to 1083 |
| Courier and print queue for wet-ink letters | apps/web/src/desk/courier | AT HANDOVER | Posted letters tracked. | S24n L1516 |
| Wearables and health trends used by employer | not built | DEFERRED | Rejected; aggregate opt-in only. | S24k L1406 |

## D. Hiring, recruiting, goals and performance

| Feature | Module | Status | Customer outcome | Ledger ref |
|---|---|---|---|---|
| Hiring plan, requisitions, candidates, interviews, scorecards, offers, hire idempotency | packages/api (hiring), apps/web/src/recruiting | BUILT | Hire from requisition to employee record. | S3 L99 to 104 |
| Hiring budget per position and "Request a hire" | apps/web (hirepol), wave 1 | AT HANDOVER | Budget checked at the hiring request. | S22 L863, S23 L903 |
| Hiring policy settings, terms, templates | apps/web/src/hirepol | BUILT | Offer terms and templates per company. | S24 (dir) L1070 |
| Talent pool, pipeline board, source and time-to-hire analytics | apps/web/src/recruiting (Pool, Board, Reports) | BUILT | Pipeline and hiring analytics. | S24e L1206 to 1211 |
| Candidate scoring shows basis; no automated rejection | apps/web/src/recruiting | BUILT | A person decides; ranking explained. | S24e L1210 |
| Interview scheduling against calendars (CalendarPort) | packages/api (calendar) | BUILT (port, default not connected) | Interviews stored locally; calendar later. | S3 L99 |
| AI resume screening | not built | DEFERRED | Not built on purpose. | S3 L114, S24 L1071 |
| Hiring ROI and revenue-per-head | apps/web/src/desk | AT HANDOVER | Department cost from payroll; revenue via connector. | S24h L1285 |
| Goals, KPIs, appraisals (self-assessment, reviews) | packages/api (goals), apps/web/src/okr | BUILT | Simple goals and reviews; no pay link. | S3 L107, S23a L955 |
| OKRs: objectives, key results, weights, check-ins, alignment tree, quarterly review | apps/web/src/okr | AT HANDOVER | Company to personal objectives with live progress. | S24e L1212 to 1215 |
| Decision post-mortem log | apps/web/src/intel/people (Decisions) | AT HANDOVER | Expected outcome logged and checked later. | S24k L1382 |
| Anonymous aggregate pulse with small-group suppression | apps/web/src/intel/people (Pulse) | AT HANDOVER | Staff mood without exposing individuals. | S24n L1520 |
| Whistleblower channel (anonymous service) | apps/web/src/intel/people (Concerns) | AT HANDOVER | Reporter holds a case key; demo shows flow only. | S24k L1393 to 1397 |
| ESG workforce report (gender pay parity, Emiratisation, diversity) | apps/web/src/intel/people (Esg) | AT HANDOVER | Workforce ESG numbers from HR data. | S24k L1391 |
| Multilingual safety micro-training with tap confirmation | apps/web/src/desk/safety | AT HANDOVER | Training confirmed before clock-in; translations need review. | S24i L1317 |
| Training and acknowledgement register | apps/web | PLANNED | Register for both clients. | S24l L1427 |
| Policy decision trees from the handbook | apps/web/src/desk/trees | AT HANDOVER | Staff answer questions from policy. | S24n L1505 |
| Self-updating handbook as law-change watch | not built | PLANNED | Draft redlines for legal sign-off, never auto-publish. | S24i L1319 |
| Investor and board data room | apps/web/src/intel/governance | AT HANDOVER | Permissioned live index with access log. | S24k L1389 |

## E. Finance, expenses, VAT and accounting

| Feature | Module | Status | Customer outcome | Ledger ref |
|---|---|---|---|---|
| Expense claims with receipts, limits, approvals; claims follow the signing table | packages/api (expenses, receipts), exp1, apps/web/src/pay/Expenses.tsx | AT HANDOVER | Claims checked, approved, paid with payroll. | S3 L117 to 145, S23 L921 |
| Receipt OCR seam (suggestion only) | packages/api (receipts) | BUILT (interface) | Fields suggested, never auto-applied. | S3 L135 |
| Approval spine: chains, amount tiers, maker-checker, escalation, inbox | packages/api (approvals), packages/contract | BUILT | Who signs what, with fallback. | S3 L126 |
| Delegation, SLA rerouting, risk signals | packages/api (approvals) | DEFERRED | Deferred in Plan 6. | S3 L126 |
| VAT capture on claims (VAT, TRN, supplier) | packages/engine/src/vat, packages/api | BUILT | VAT recorded; recoverability "not assessed". | S3 L120 |
| VAT reports ready for FTA upload, 5% formats, e-invoicing integration | packages/engine/src/tax, vat | PLANNED | Owner asked; FTA texts to be read; no compliance claim. | S1 L32, L33, S24d L1174 |
| Corporate tax templates and disallowed-expense flags | packages/engine/src/tax/corporate-tax.ts | PLANNED | Flags only, never advice. | S1 L32, S24j L1350 |
| Own double-entry sub-ledger: journals, chart of accounts, trial balance, period lock, hash chain | packages/engine/src/ledger, apps/web/src/ledger | BUILT | Immutable period-locked ledger from payroll, expenses, PRO. | S24d L1178 to 1187 |
| Ledger can run as SME books per company | packages/engine/src/ledger | PLANNED | SMEs without accounting use it as books. | S24d L1185 |
| Month-end: accruals, leave provision, gratuity provision, tie-out, roll-forward | packages/api (month-end routes), packages/engine/src/ledger | BUILT (API) | Month-end bookings from payroll and leave. | S24ad L1950 to 1995 |
| Assets and depreciation, air-ticket accrual | packages/engine | PLANNED | Open for month-end. | S24ad L1989 |
| Accounts payable: suppliers, bills, sign-off, posting, payment proposals | packages/api (payables), apps/web/src/payables | BUILT (API); web at handover | Supplier bills approved and booked with controls. | S24aa L1759 to 1783 |
| Inbound e-invoice XML reader (strict) | packages/engine/src/ledger (einvoice-in, xml-strict) | BUILT (unvalidated) | Read incoming invoices; field list not found. | S24aa L1776 to 1780 |
| E-invoicing ports, dictionary, refusing mapper | packages/engine/src/ledger (einvoice-ports) | BUILT (ports only) | Provider seam ready. | S24ad L1996 to 2001 |
| Bill from document reading (draft only) | packages/contract (billReadingFrom) | BUILT | Reader result creates a draft bill. | S24ad L2002 to 2010 |
| Accounting export (GL batch) and ERP note | apps/web/src/gexport | AT HANDOVER | Post to the bank's GL by export. | S24d L1181 |
| Bank reconciliation: statement matching, exceptions, sign-off, PDF/CSV/Excel | apps/web/src/recon | AT HANDOVER | Fictional-statement matching with exceptions. | S24a L1080 |
| Live bank feed or statement import | not built | DEFERRED | Needs owner's account. | S24c L1156 |
| PRO share: case package link, PRO portal (documents, comments, quotation, invoice) | apps/web/src/pro | AT HANDOVER | Share a case with the PRO by link. | S24a L1079 |
| PRO server version (hashed token, expiry, revocation, rate limit) | packages/api | PLANNED | Ship conditions listed. | S24ae L2156 to 2162 |
| Finance competitor study and finance module spec | docs/research | PLANNED | Better than Bayzat, Keka, Yomly, ZenHR, Odoo, Zoho. | S24d L1188 to 1191 |
| Shadow-subscription finder | not built | PLANNED | Needs the finance ledger. | S24i L1307 |
| Card auto-freeze (policy now, freeze by issuer API) | not built | DEFERRED | After research or connector. | S24i L1326 |
| Intercompany recharge splitter | apps/web/src/desk | PLANNED | Needs ledger and VAT engine. | S24h L1280 |
| Month-end accounting from the owner's priority list: spend, corporate cards, project billing | not built | DEFERRED | Need licensed partners; come last. | S3 L75 |

## F. Platform, security, tenancy, channels, UX

| Feature | Module | Status | Customer outcome | Ledger ref |
|---|---|---|---|---|
| Multi-tenant API: row-level security per company, hash-chained audit, MFA, sessions | packages/api, packages/contract | BUILT | One company can never read another's data. | S3 L77, S11 L466 to 489 |
| Per-company encryption keys, master-key rotation job | packages/api (crypto) | BUILT | Sealed data with rotatable keys. | S3 L79, S24ai L2685 |
| Audit trail with old-to-new diff view | apps/web/src/auditdiff, packages/api (audit) | BUILT | See what changed, by whom, approved by whom. | S24n L1501 |
| Approval-latency heatmap from audit trail | apps/web/src/intel/governance (LatencyPage) | AT HANDOVER | Process data, not a ranking of people. | S24i L1308 |
| SSO sign-in (OIDC), API keys, webhooks | packages/api (sso, apikeys, webhooks) | BUILT (API) | Staff sign in with company identity. | S3 L62 |
| Channels: email, WhatsApp, in-app notices, quiet hours, preferences | packages/api (channels, whatsapp, inbound) | BUILT (API) | Notices and approvals by channel. | S3 L62, L63 |
| Calendar feeds for staff | packages/api (calendar) | BUILT (API) | Leave and deadlines in own calendar. | S3 L62 |
| Sign-up gated by switch | packages/api | BUILT | Signup off unless enabled. | S24ab L1790 |
| Security headers, shared throttle store, env refusal, pinned CI actions | packages/api, deploy, render.yaml | BUILT | Rate limits survive restarts. | S24ae L2038 to 2186 |
| Live error monitoring (Sentry-compatible, no personal data) | packages/monitor | BUILT | Errors reported without pay data. | S24al L2306 to 2328 |
| Health and readiness routes | packages/api | BUILT | `/healthz` and `/readyz`. | S24al L2318 |
| Sign-out reminder: idle dialog, long-session notice | apps/web/src/session | BUILT | Still-there prompt; amounts hidden meanwhile. | S24aj L2352 to 2381 |
| Named sign-in; "Demo: switch person"; chairman read-only view | auth1, apps/web | AT HANDOVER | Real person on every action; owner monitors read-only. | S22 L832, L876 |
| Home priority board (KPIs, expiries, schedules, requests), GM board, company status | bb2, apps/web/src/home | AT HANDOVER | Most urgent first; every tile opens. | S22 L835, S23 L922 |
| Item pages: what, why, since when, how to fix, owner, history | apps/web/src/item | AT HANDOVER | Every notice opens its root with history and next steps. | S22 L870 to 878, S23 L914 |
| Routing by owner; "HR is handling: N"; Nudge HR | apps/web/src/item (owners.ts) | AT HANDOVER | Items go to who owns them. | S22 L873, S23b L972 |
| In-app messages and announcements | bb5, apps/web/src/messages | AT HANDOVER | Chat and announcements instead of email. | S22 L848, S23 L925 |
| Dead-click guard test | apps/web/e2e/no-dead-clicks.spec.ts | BUILT | Nothing on screen does nothing. | S25 L1660 |
| Reports hub, fully clickable, filters | apps/web/src/reports | AT HANDOVER | Every report clickable and exportable. | S22 L864, S23 L903 |
| Setup home, rules, signing profiles, privacy, auditor access | apps/web/src/setup | AT HANDOVER | One place for company settings. | S23 L903 |
| Command palette that runs actions (Cmd+K) | apps/web/src/shell | BUILT | Type "run October pay" and go. | S19 L722, S24n L1488 |
| Dark and light mode, motion, cinematic opening | apps/web/src/theme, welcome | AT HANDOVER | Premium look; opening on laptop. | S20 L776 to 786 |
| Cinematic opening (3D ribbon wordmark) | apps/web/src/welcome | DEFERRED | Branch `cine` not merged at the time. | S21 L819 |
| Fail-open: content visible if animation missing | apps/web | BUILT | Never a hidden or unclickable screen. | S22 L884, S23 L908 |
| Tenant config: sector profiles (bank, insurer, SME), module flags, per-tenant words | packages/tenant, apps/web/src/tenant | BUILT | One codebase configured per client. | S24m L1456 to 1475, S24ag L2457 |
| Tenant pack tooling (list, validate, lint, diff, scaffold) | packages/tenant | BUILT | New client starts as a sandbox pack. | S24ag L2482 |
| Tenant pack apply, review, rollback, export, sandbox seeding | packages/tenant, packages/api | DEFERRED | Apply code exists, nothing routes to it. | S24ag L2468, S24ai L2663 |
| El Nilein letterhead pack (indigo, demo mark, wordmark) | packages/tenant (packs) | BUILT | Their paper on PDFs only. | S24y L1918 to 1934 |
| Arabic: build and unhide, advisor-method checked, never "reviewed" | apps/web/src/i18n/ar | PLANNED | Arabic UI and letters, labelled not native reviewed. | S24u L1710 to 1723, S24x L1906 |
| Arabic PDFs | apps/web/src/pdf | DEFERRED | Stay English until shaping proven. | S24u L1719, S24x L1914 |
| Density toggle, inline spreadsheet mode, as-of scrubber, split-screen verify, focus-tunnel, natural-language undo, drag-to-delegate, prompt-to-view | apps/web/src/grid, desk/asof, desk/table | PLANNED | Power-user UI ideas on the 24n list. | S24n L1497 to 1516 |
| Event modes (payday, audit, Ramadan), sunlit and OLED themes, empathetic mode | apps/web | PLANNED | Layout changes by event. | S24n L1508, L1517 to 1519 |
| WhatsApp, Teams, Slack action cards; mobile (Expo) camera dock; voice; wallet passes; kiosks; extension; co-editing | not built | DEFERRED | Phase 2 after real backend. | S24n L1521 to 1526 |
| Backup, recovery, nightly audit, migration rehearsal (Manar One port) | not built | DEFERRED | Later; only demo-visible items now. | S24as L2797 |
| Real hosting (Neon, Render) for demo only; per-client region | render.yaml | AT HANDOVER | Static demo site on Render. | S24an L2269 to 2281 |
| Data never deleted: archive instead; no "delete my data" for staff | packages/api, apps/web/src/setup/privacy | BUILT | Sessions archived; records kept. | S24ak L2233, S24as L2790 |
| Auto-fix agent for monitored errors, uptime routes | packages/monitor, runbook | PLANNED | Fix session reproduces, fixes, never deploys alone. | S24am L2252, S24al L2290 |
| Reload-keeps-story demo persistence | apps/web/src/demo | DEFERRED | Optional. | S24as L2788 |
| Demo density: no blank pages | packages/demo-data | PLANNED | Every page populated. | S24v L1734 to 1757 |

## G. Counts

Rows by status (status column starts with): BUILT 76 (includes "BUILT (API)" variants), AT HANDOVER 83, PLANNED 25, DEFERRED 25. Total 209.

## H. Owner wishes not yet scoped

Raised by the owner but with no spec, plan or build in this slice of the ledger:
- "A founder or chairman can sign in and monitor the whole status" beyond the read-only board (S22 L877); only the board exists.
- Accounting books for SME clients "switched on per company" (S24d L1185): rule stated, no spec.
- A tenant-configuration spec with a client configuration pack that can be exported and re-applied (S24m L1469 to 1475): rule stated, spec "written before more modules land".
- Backlog table of all ideas with verdict, segment, legal gate (S24l L1453): "to be written".
- Daily-work map for the 90 percent reliance target (S24f L1223 to 1226): agent running, no result in this slice.
- Native mobile app in React Native (Expo) sharing engine and contract packages (S24n L1488).
- 4-to-5-minute product-launch promo video of the finished app (S20 L802 to 806).
- Extras for the bank demo "anything quick from their site" (S24u L1727): list to be proposed.
- Meetings inside the app with video, audio, summary and task list per staff (S1 L35); no later ledger entry in this slice.
- Social-media insights for Instagram, TikTok, Snapchat, X, and website data insights (S1 L30, L31, L34); feasibility only, nothing built here.
- Email integration, tasks list, scheduling, progress, budgeting, business trips and flight tickets (S1 L27): only parts appear (tasks, hiring budget, travel).
- Intranet and chat as a general module (S1 L24): in-app messages and announcements exist; intranet not specified.
- Keka-beating feature set to "dominate the market" (S1 L21): framing, no list in this slice.
- Competitor-beating comparison to Bayzat, Keka, Yomly, ZenHR, Odoo, Zoho for bookkeeping (S24d L1188).

## I. Status unclear

- Wave-1 versus Monday items: S23 lists items as "done, tested" on branches; S24 says they were merged on the session branch; whether each is on the deployed live build is not stated per item. Marked AT HANDOVER.
- Social media insights, meetings, VAT and e-invoicing (S1): scope added, later status not in lines 1 to 2800 beyond the e-invoice ports (S24ad), so PLANNED or BUILT (ports) depending on row.
- Arabic: S12 (hidden) is superseded by S24u (build and unhide); how much shipped is not stated in this slice.
- Pension: S21 says WP20 not built; S24 L1070 says it is not built on purpose; apps/web/src/emirati/PensionPage.tsx exists. Treated as a status page, figure "not computed".
