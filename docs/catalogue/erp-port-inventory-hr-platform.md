# ERP port inventory: HR, payroll and platform

Read-only study of the owner's earlier ERP (Next.js, Prisma, PostgreSQL), taken on 30 Nov 2026, for what MubinFlow can copy and adapt. Scope: HR, payroll and platform domains only. Nothing was copied; paths below are paths in the ERP checkout (`src/...`, `prisma/models/...`, `docs/...`). Internal working document: no client names, prices or real data are quoted, and the legacy-system and product names are left out on purpose.

How to read this file:
- Counts are measured (file counts, lines, `it(` / `test(` calls) and rounded; they are a guide for sizing, not an audit.
- "Maturity" is what the ERP's own docs say, not what we tested. Summary of those docs, applying to every domain below: the requirements matrix (236 rows, re-checked 19 Nov 2026) has 172 Built, 30 Built (basic), 4 Planned, 17 Needs customer input, 13 Removed; the integrations note says nothing was tried against a live outside system (the biometric push protocol is "not yet tried on the customer's device models", the WPS file has "placeholders" for employer id and routing codes, no bank connection, no e-invoicing provider connected). The open-gaps register (`docs/PARITY-GAPS-OPEN.md`) lists what is still open in these domains: HR3-1 (no GPSSA employer file), HR3-10 (Nafis CSV layout assumed), HR4-2 (phone clock-in cannot prove a live person), HR4-7, HR5-1 to HR5-3, AD-3 to AD-7 (approval limits by dimension, nested sub-chains, escalation, custom-field test page), AD-10. Arabic screen text was "written for Gulf business use, but not by a native speaker" (`docs/ARABIC-REVIEW.md`).
- The ERP is a database-centred app: most logic sits in services that read and write Prisma in one transaction, with the pure rules split out beside them. Only the split-out pure files are cheaply portable. The 248 files in `test/audit/` need a live Postgres and are not portable as tests; they are useful as scenario descriptions.

## 1. Portability classes used here

| Class | Meaning | Cost |
|---|---|---|
| **A1** | Pure TypeScript with no ERP-internal imports (only `zod` or node built-ins) and a test file that runs without a database. Copy, change the import paths, run the tests. | Hours per file |
| **A2** | Pure, tested, but imports ERP helpers: `@/server/money` (Prisma `Decimal`), `@/server/core/errors` (`AppError`), `@/lib/dates`, `@/lib/format`. MubinFlow's engine uses integer fils (`bigint`, `mulDiv`) and `EngineError`, so every A2 file needs a mechanical money and error swap, and its tests need their `D("...")` literals turned into fils. | 0.5 to 2 days per cluster |
| **B** | Schema and rules to translate: Prisma models into SQL migrations in `packages/api/migrations`, services into engine functions plus API routes, approval handlers into the contract. | Days to weeks |
| **C** | UI or framework-bound (Next.js server actions, pages, `src/app`, `src/components`; 151 HR pages and 65 admin pages, 2,245 tsx files in all). Rewrite in React/Vite; use only as a screen inventory. | Rewrite |

Whole-ERP context: `src/server/hr` is 277 source files and 64 test files (about 45k lines with tests); platform dirs together are about 500 source files. `prisma/models` has 141 files and about 970 models in all; the HR and payroll files hold roughly 190 of them and the platform files roughly 130.

Important mismatches that apply everywhere:
1. **Money.** ERP: `Prisma.Decimal` (decimal.js) with `round2` half-up. MubinFlow: `Fils` bigint, `mulDiv`, half-up once per line. Do not add decimal.js to the engine; port the arithmetic to fils (the ERP tests assert 2-decimal strings, so they translate one to one).
2. **Law hard-coded vs rule packs.** The ERP bakes UAE rules into code (overtime 1.25 and 1.5, a Sunday rest day, Ramadan dates in a table, the 20% loan limit). MubinFlow keeps the law in versioned rule packs (`packages/engine/src/rules/*-pack.ts`) and client policy in a versioned setting (`dayrules`). Port the arithmetic, not the constants.
3. **Errors and wording.** ERP `AppError` messages are plain-language and often name a statute article. MubinFlow has a glossary and a wording audit (`packages/glossary`); every ported message must pass it. Never carry over a "complies with" style claim.
4. **Device vendor naming.** MubinFlow's own rule (`packages/time-client/tests/devices.test.ts`) is that no real device vendor is named and no compatibility is claimed. The ERP push-protocol parser is written against one vendor's published protocol. Owner decision needed before porting it (see 5.3).

## 2. HR domains

### 2.1 People and records
- **Contains.** Employee master (`hr.prisma`: Employee, Department, TrackedDocument, EmployeeBankChange), profile extras and dependants (`ess-extras.prisma`), document types with exemptions and expiry tracking, requisition to vacancy to candidate to interview to offer, probation terms and evaluations, rehire, transfer, passport custody, residence-paper case file (PRO), labour accommodation (camps, rooms, beds), air-ticket entitlement, bookings and business trips, skills, training records, appraisal cycles and goals, critical roles and succession. 30 models in `hr-people.prisma` alone.
- **Size.** `hr/people` 26 files, 5.6k lines, about 23 tests; plus top-level `hr/employees.ts`, `documents.ts`, `document-*-calc.ts` and `hr/compliance`. About 25 DB-bound audit tests.
- **Maturity.** Built (REQ 5.8 rows are Built or Built (basic)).
- **Portability.**
  - A1: `src/server/hr/document-types-calc.ts` (98 lines, 4 tests), `document-exemptions-calc.ts` (38, 3 tests).
  - A2: `src/server/hr/people/calc.ts` (211 lines, 21 tests; month arithmetic, probation and notice dates, salary breakdown, interview scoring; only `@/lib/dates`).
  - B: the document-type and exemption model, probation terms, requisition and offer states, ticket entitlement.
  - C: all pages.
- **Not to copy.** Camps, rooms and beds and the residence-paper (PRO) case file are tied to the source client's labour-accommodation business; MubinFlow already has its own PRO and housing rows (UAE-006, EXP-009).
- **ERP ahead / MubinFlow ahead.** Level. MubinFlow has 28 PEO rows with the encrypted employee record, company-by-date, suspension and regulated-roles register, which the ERP lacks. ERP's extra: configurable document types with exemptions and an approval for an exemption.

### 2.2 Organisation
- **Contains.** Jobs, grades with steps, positions with FTE seats and budget, headcount-change requests, org chart from positions, vacancy arithmetic, checklist templates (conditional steps, per-step assignee, reminders), disciplinary records with hearings and appeals, safety incidents and actions, workforce analytics (12-month trend).
- **Size.** `hr/org` 16 files, 2.1k lines, 33 tests (all pure files tested), `hr-org.prisma` 11 models plus extras 4.
- **Maturity.** Built; gaps H5 to H8 marked Closed 16 Nov 2026.
- **Portability.** A1: `hr/org/vacancy-calc.ts` (68 lines, 12 tests; seats in FTE), `position-chart-calc.ts` (68, 2), `analytics-calc.ts` (70, 6), `safety-calc.ts` (62, 5). B: positions with FTE and budget, headcount change, hearing and appeal states. C: pages.
- **Compare.** MubinFlow has org chart, positions, career lattice, workforce planning, bus-factor (ORG-001 to 010, all BUILT-DEMO). The ERP's FTE-seat arithmetic and its tests are a real, small, cheap upgrade of the demo positions. MubinFlow is ahead on lattice and bus-factor.

### 2.3 Leave and time off
- **Contains.** Leave policies (calendar, fiscal or joining-anniversary year), entitlement by grade, service and nationality, first-year accrual rule, carry-forward with cap and expiry, pay tiers (sick leave 15 days full, 30 half, 45 unpaid as data), medical-certificate threshold, leave salary in advance, encashment, donation, accrual ceiling, provision runs, policy variants per group, charge-days for weekends and holidays, return from leave, public holidays.
- **Size.** `hr/leave` 27 files, 3.4k lines, 52 tests; `hr-leave-policy.prisma` 7 models, `hr-policy-variants` 1, `hr-org-extras` (encashment, donation).
- **Maturity.** Built; H1 to H4 and H9 Closed.
- **Portability.**
  - A1: `hr/leave/tiers.ts` (40 lines, 9 tests), `hr/leave/rules.ts` (44, 3).
  - A2: `hr/leave/entitlement.ts` (198, 17 tests), `year.ts` (40, 5), `charge-days.ts` (36), `policy-text.ts` (102, 6), `provision-calc.ts` (55, 7; imports finance posting types, needs a swap).
  - B: policy, tier, entitlement-rule and variant tables; encashment as a one-off pay element.
- **Compare.** MubinFlow has `engine/src/leave/balance.ts`, `leave-accrual.ts`, `time/leave-count.ts`, `partleave/` and 21 LEA rows. Mostly level. ERP ahead on: per-day pay tiers, leave-year variants, ceiling and donation, grade and nationality entitlement rules. MubinFlow ahead on: hourly and half-day leave design, calendar sync, meeting links, staffing flags.

### 2.4 Attendance, shifts and devices
- **Contains.** Shift patterns across midnight, roster patterns and day assignments, Ramadan reduced hours, weekly-hours check (48), punches against shift (late, early, overtime), phone clock-in with location fence and speed check, punch grouping from a raw device log (16-hour shift window, double-tap filter, in/out direction), device registry with commands and request log, device push protocol (parse attendance, user and operation logs, answer the device, time-zone handling), unmatched punches, attendance adjustments and time-correction requests, labour attendance feed with signed requests and idempotency keys.
- **Size.** `hr/shifts` 14 files, 1.5k lines, 25 tests; `devices` 8 files, 2.0k lines, 60 tests; `hr/attendance*.ts`; models `hr-shifts` 6, `devices` 5, `hr-round3` (phone device), `hr-parity-closing` (phone punch).
- **Maturity.** REQ 9-01 Built, 9-02 Built (basic). Integrations note: "Device push protocol implemented; file import as fallback. Not yet tried on the customer's device models." HR4-2 open (phone punch cannot prove a live person).
- **Portability.**
  - A1: `devices/protocol.ts` (391 lines, 29 tests), `devices/grouping.ts` (178, 19), `hr/shifts/phone-clock-calc.ts` (77, 4), `hr/shifts/phone-device-calc.ts` (37, 3).
  - A2: `hr/shifts/calc.ts` (160, 18 tests; only `@/lib/dates`), `hr/shifts/midday.ts` (74).
  - B: device registry and punch-log tables, roster pattern tables, request log. The HTTP handlers `devices/iclock.ts`, `http.ts`, `processing.ts` are DB-bound, rewrite as API routes.
- **Compare.** ERP ahead: MubinFlow has only fictional reader adapters and a CSV/paste import (`packages/time-client/src/devices`, 412 lines; ATT-015 settings only, ATT-021 COMMITTED). The ERP has a working server-side push parser with 60 tests. MubinFlow ahead: day-sheet engine with trace (`engine/src/time/day-sheet*.ts`), roster checks, desktop agent, timesheets, consent bar, geofence and phone clock in the web app, Bradford and warnings rules (as demo).
- **Not to copy.** `hr/xco/` (cross-company staff roles), the labour-feed adapters and crew pre-approval of overtime (`labour/*`, built for a crew-based site workforce), the Sunday-only rest day in `hr/attendance-rules.ts`, the hard-coded Ramadan table.

### 2.5 Overtime
- **Contains.** UAE overtime arithmetic (quarter hours, night and rest-day premiums, Ramadan day), retro re-pricing when basic changes, overtime sheets with entries and approval, overtime rate cards per trade, pre-approvals with caps, policy as dated versions, review flags for suspicious patterns (slow output, repeat late overtime).
- **Size.** `hr/pay/overtime*.ts` 5 files, tests 9 + 6 + 3; `labour/` 18 files, 2.0k lines, 42 tests; `labour-ot.prisma` 10 models.
- **Maturity.** Built (OWN-W26/W27 rows, all Built or Built (basic)).
- **Portability.** A2: `hr/pay/overtime-calc.ts` (109 lines, 9 tests), `overtime-retro-calc.ts` (48, 6), `labour/flags.ts` (207, 7 tests, pure). B: sheet, entry, pre-approval tables. Port only the arithmetic; the constants belong in the rule pack.
- **Compare.** MubinFlow is ahead here: `engine/src/dayrules/` keeps windows, holiday and night premium, tolerance, grace and breaks as a versioned client policy (LEA-019), and overtime lines are BUILT-WIRED (PAY-012). Take only `flags.ts` and the retro idea.
- **Not to copy.** Trades, crews, foremen and rate cards per trade (client-specific business model).

### 2.6 Employee self-service and request catalogue
- **Contains.** A catalogue of request types (letters, pay and jobs, travel, work) each described as a field list that draws the form and validates it on the server, routes per type, SLA targets in working days, profile-change requests, document-update requests, time entries by week, expense claims.
- **Size.** `hr/requests` 28 files, 2.9k lines, 20 tests; `hr/self` 11 files, 1.6k lines, 17 tests; `hr/ess-catalog.ts` (63 lines, 8 tests); `ess-extras.prisma` 7 models, `hr-requests` 1.
- **Maturity.** REQ 7.1 five rows, all Built (basic).
- **Portability.**
  - A1: `hr/requests/fields.ts` (66).
  - A2: `hr/requests/form-schema.ts` (172 lines, 9 tests; one field list drives form and server validation), `types.ts`, `sla.ts` (36, 4), `levels.ts` (38, 5), `hr/self/rules.ts` (100, 11), and the four `catalogue-*.ts` files (about 830 lines of request-type data).
  - B: route table, request instance tables.
- **Compare.** MubinFlow has COM-004 "Request something", COM-010 My requests, PEO-006 profile-change requests, PEO-015 self-service, all as demos. The ERP's field-list-driven catalogue with server validation and SLA states is a ready structure for the demo's static forms.

### 2.7 Joining, leaving, probation, discipline
- Covered inside 2.1 and 2.2 (probation, rehire, disciplinary, checklists). The settlement side is in 3.5. MubinFlow rows JOI-001 to 022 are mostly BUILT-DEMO with BUILT-WIRED termination routes and notice-served-from-attendance; MubinFlow is ahead on exit interviews, alumni, regulated-role exit rules and resettlement. The ERP adds nothing new here beyond hearing and appeal states.

### 2.8 Compliance (Emiratisation, Nafis, pension, insurance)
- **Contains.** Emiratisation targets and tracking, Nafis registration import, GPSSA rates, runs and lines, GPSSA end-of-service estimate, insurance policy, categories and members with dependant share recovered through payroll.
- **Size.** `hr/compliance` 19 files, 2.3k lines, 38 tests; `hr-compliance.prisma` 9 models.
- **Maturity.** Built with open gaps HR3-1 (no GPSSA employer file; layout not public) and HR3-10 (Nafis CSV layout assumed).
- **Portability.** A1: `nafis-calc.ts` (123 lines, 3 tests), `emiratisation-calc.ts` (58). A2: `gpssa-calc.ts` (184), `gpssa-eos-calc.ts` (56, 6), `insurance-calc.ts` (31), `insurance-element-calc.ts` (34, 8).
- **Compare.** MubinFlow is ahead: `engine/src/emiratisation`, `labour-rules/emiratisation.ts`, `payroll/gpssa.ts`, `gcc-pension.ts`, `difc-dews.ts`, Emiratisation optimiser (UAE-002 to 004 BUILT-WIRED), sourced rule packs. Skip the ERP versions except the Nafis export reader as a test fixture.

## 3. Payroll domains

### 3.1 Pay elements and formulas
- **Contains.** Pay elements (earning, deduction, recurring, per unit, formula), assignments per employee, one-off entries, eligibility by grade, pay group and nationality, a safe formula language (numbers, variables, `+ - * /`, `MIN MAX ROUND IF GT GE LT LE EQ`, hand-written parser, no `eval`, 300-character cap), proration for joiners, leavers, unpaid leave and mid-month change, effective-dated standard history, retro pay (re-price every paid month and pay the difference as labelled lines), payslip element lines and employer cost.
- **Size.** `hr/pay/elements` 29 files (about 2.4k lines pure, rest DB), tests in `calc.test.ts` 7, `formula.test.ts` 5, `retro.test.ts` 5, `deduction-split.test.ts` 6, `eligibility.test.ts`; `pay-elements.prisma` 10 models.
- **Maturity.** Built; P1 to P4 Closed; HR4-7 open (retro look-back capped at 120 months and needs finalised runs).
- **Portability.** A2 cluster (one move, shared types): `formula.ts` (185), `calc.ts` (106), `amounts.ts` (128), `quantity.ts` (97), `proration.ts` (127), `retro.ts` (78), `facts.ts`, `standard-history.ts`, `assemble.ts` (160, imports loan and fine modules), `types.ts`. B: element, assignment, entry, history and payslip-element tables.
- **Compare.** Close. MubinFlow `engine/src/payroll/elements.ts` has recurring, unit, basic-from-gross and air ticket (PAY-045 BUILT-DEMO), but no formula language, no retro and no eligibility. The formula parser (zero-dependency apart from Decimal) is the single most reusable idea. ERP ahead on formulas, retro pay (PAY-031 mid-month change is only COMMITTED), eligibility, proration groups.

### 3.2 Pay periods, payslip, revision
- **Contains.** Monthly, twice-monthly and weekly periods that never cross a month end, hand-set calendars, payslip arithmetic shared by the run, screens and the WPS file, bulk salary revisions with arrears, salary history, off-cycle, reversals.
- **Size.** `hr/pay` 78 files, 11.6k lines, 113 tests in the folder plus `hr/payroll.test.ts`; `hr-pay.prisma` 10 models, `pay-reversals` 1.
- **Portability.** A2: `pay/periods.ts` (161 lines, 8 tests), `payslip-math.ts` (179), `revision-calc.ts` (64, 8), `salary-history.ts` (64), `final-dues-rules.ts` (22, 2). B: run, payslip, component, revision tables.
- **Compare.** MubinFlow has `engine/src/payroll/payslip.ts`, `mid-month.ts`, `split-payment.ts`, `deduction-basis.ts`, `not-computed.ts`, `review-flags.ts` and BUILT-WIRED traces ("why this number", PAY-027). MubinFlow is ahead on traceability and on not-computed marks. ERP ahead on weekly and semi-monthly periods and bulk revision arrears.

### 3.3 Loans, advances and deductions
- **Contains.** Loan and salary-advance schedule (fixed instalment, last instalment takes the remainder, early repayment shortens the schedule, 20% of wage limit), loan accounts stamped per loan, deduction split by kind posted to its own account, legal deduction caps (half the wage in total), traffic-fine recovery oldest first within three limits, an employee deductions ledger, advance reclassification and refunds.
- **Size.** `hr/pay/loan*.ts`, `fine-*.ts`, `elements/deduction-split.ts`; `advances-dni.prisma` 9 models (includes finance items); about 20 tests.
- **Portability.** A2: `pay/loan-schedule.ts` (72 lines, test `loan-schedule.test.ts`), `fine-deductions.ts` (84, 9 tests), `elements/deduction-split.ts` (123, 6 tests; `deductionCapProblems` and `legalCapProblems` are the useful part; the journal-lines part needs the posting types swapped). B: loan, repayment, fine tables.
- **Compare.** MubinFlow has loans as a demo (PAY-009) and a loan request from the portal with a limit from accrued gratuity (PAY-047), deductions (PAY-010), traffic fines to decide (PAY-011, listed as a feature no competitor documents). The ERP's schedule arithmetic and cap checks are what the demos lack. Ahead: ERP on schedule, caps and per-kind posting; MubinFlow on fines workflow and gratuity-limited loans.

### 3.4 Gratuity, leave provision and settlement
- **Contains.** End-of-service gratuity (21 and 30 days, pro-rata, unpaid days excluded, 24-month cap), provision runs per month with journal, final settlement with leave encashment and notice, settlement journal, final-dues rules.
- **Size.** `hr/pay/gratuity.ts` 296 lines, 19 tests (pure, Decimal); `settlement*.ts`, `provision*.ts` DB-bound; `ServiceSettlement`, `GratuityProvisionRun/Line` models.
- **Portability.** A2: `gratuity.ts`, `settlement-journal.ts` (91), `audit-pack/eos-math.ts` (76, 6).
- **Compare.** MubinFlow is ahead: `engine/src/gratuity*.ts`, `settlement.ts`, `termination.ts`, `ledger/gratuity-accrual.ts`, gratuity packs, bulk final settlement, resettlement run (PAY-013/014 BUILT-WIRED, JOI-021/022). Use the ERP gratuity tests only as a cross-check set of cases; do not port the file.

### 3.5 WPS salary file
- **Contains.** SIF writer (EDR and EVP records with fixed field rules), identifier validation (14-digit labour card, 9-digit routing code, IBAN mod-97, routing matches IBAN), per-establishment files, one file per period, unique file names, file issue log, month and period file split.
- **Size.** `hr/wps` 11 files, 1.6k lines, 22 tests plus `hr/wps.test.ts`; `WpsEstablishment`, `WpsFileName`, `WpsFileIssue`, `EmployeeWpsProfile`.
- **Maturity.** Built; integrations note says employer id and routing codes are placeholders; nothing certified against a bank template (BK-1 open).
- **Portability.** A2/A1: `wps/format.ts` (160), `validate.ts` (117, A1, covered by `wps.test.ts`), `issues-calc.ts`, `month-calc.ts` (91, 8).
- **Compare.** MubinFlow is clearly ahead: `packages/wps` (1.5k lines, 11 test files including round trip, strict layout and purity), `engine/src/payroll` SIF routes, route settings, reconciliation. Do not port. At most diff `wps/validate.ts` messages against `packages/wps/src/validate*.ts`.

### 3.6 Payroll posting and costing
- Journal posting, employee cost allocation across entities, payroll company charge, cost centres. All DB- and ledger-bound (`hr/pay/elements/posting.ts`, `costing.ts`, `finance/posting`). Class B only. MubinFlow already has `api/src/ledger`, payroll journal posting (PAY-034, FIN-002, FIN-013). Skip.

## 4. Platform domains

### 4.1 Approvals engine and routing
- **Contains.** Rules by document type with levels; conditions on amount, discount, rate deviation, department, branch, cost centre, item group, party, project, requester position and grade, document date, budget status, any header or line field and custom fields, combined in AND/OR groups up to three deep (`expression.ts`); routing to the requester's line manager, a manager chain, a manager with a limit, parallel branches by role and sub-chains (`routing.ts`, `sub-chains.ts`); limits by role, position or grade with per-person overrides and validity dates; delegation for leave cover; fallback approvers and escalation; bulk approval; reset and reopen rules by document type; approval by link token; "one person, two consecutive levels" and segregation checks; approvals report and summary.
- **Size.** `approvals` 53 files, 7.2k lines, 98 tests; `approvals-report` 19 files, 2.4k, 46 tests; models `approval-extras` 6, `approval-routing` 1, `approvals-close-parity` 4, `governance-depth` (limits) and `Identity` (ApprovalRule, ApprovalRequest).
- **Maturity.** Built; REQ 5.11-03 moved to Built 16 Nov; AC-3, AC-4, AC-6, A4, A10, C1, E2 Closed; AD-3 to AD-7 open.
- **Portability.**
  - A1: `field-conditions.ts` (172 lines; covered by `round2.test.ts`), `delegation-rules.ts` (57; `delegation-and-split.test.ts` 10), `fallback-chain.ts` (58, 6), `approvals-report/reset-rules.ts` (50).
  - A2: `chain.ts` (173, 18 tests; Decimal), `expression.ts` (308, 9 tests plus `round2`; imports `conditions.ts` which imports Decimal), `routing.ts` (178, `routing-rules.test.ts` 18), `sub-chains.ts` (161, `limits-and-subchains.test.ts` 8), `bulk-rules.ts` (122, 8), `eligibility.ts` (75), `splitting.ts` (53), `approvals-report/reopen-rules.ts` (166, 35; imports a purchase helper).
  - B: rule, level, step, decision, delegation, limit and link-token tables; handler registry pattern (`handlers.ts`, `registry.ts`) onto MubinFlow `SubjectType`s.
- **Compare.** ERP clearly ahead. MubinFlow has amount-tier chains, grant and line-manager steps and separation-of-duties checks in 824 lines (`packages/api/src/approvals`, pure `resolve.ts`), with no conditions, no parallel branches, no delegation and no bulk. COM-006 "sign-off chains" is a demo. MubinFlow ahead on decisions by message and from the notification (PLT-004), step-up approval (SEC-012), decision log (REP-015).

### 4.2 Access control, roles, data restrictions
- **Contains.** Permission catalogue (`<module>.<right>`, role = list, `*` wildcard), memberships limited by branch, department or own records (`core/restrictions.ts` spread into every list query), field control per role (hidden or read-only fields, enforced on the server), segregation-of-duties matrix (pairs warn or block, administrator accepts with reason), access reviews by quarter with sign-off never by self, temporary access grants, emergency (firefighter) access with view log, mitigating controls, UBO register rules, per-company security policy (password rules, session limits, MFA), password history, SSO group to role mapping.
- **Size.** `auth` 62 files, 6.8k lines, 226 tests; `admin` 48 files, 6.9k, 55 tests; `core/restrictions.ts` 77; `access-control`, `governance-depth`, `governance-round2`, `security-policy` models (about 25).
- **Portability.**
  - A1: `admin/sod/matrix.ts` (74 lines; tests in `sod.test.ts` 10), `admin/access-review/review-rules.ts` (96), `customization/field-modes.ts` (22, 5 tests), `auth/password-quality.ts` (65, 6; needs the common-passwords list).
  - A2: `core/restrictions.ts` (77; returns Prisma fragments, so port the idea as SQL `WHERE` helpers over RLS).
  - B: permission catalogue to MubinFlow roles and grants; SoD, review, emergency-access and security-policy tables.
- **Not to copy.** `admin/sod/standard-rules.ts` (96 lines) is written for the source group's scaffolding rights; use the structure, write new rules. The permission list itself.
- **Compare.** MubinFlow has users, roles, seats, step-up, ghost-employee checks, two-person controls, auditor access, role-based screens, RLS and per-company encryption keys (SEC-002/003/007/012/013/015/016). ERP ahead on SoD matrix with override, access-review campaigns, temporary and emergency access, field control, record-level restrictions by department and branch (MubinFlow has employee-scope and hide-amounts only). MubinFlow ahead on RLS tenant isolation, hide amounts, seats.

### 4.3 Single sign-on and identity
- **Contains.** OpenID Connect (Entra and generic), SAML 2.0, SCIM 2.0 users and groups, group-to-role mapping, logout (back-channel token, SAML logout), IdP metadata import and certificate checks, credential expiry warnings, one-time assertion use, linking to existing users only on safe claims, client-secret and certificate (private_key_jwt) credentials.
- **Size.** `auth/sso` 35 files, 4.4k lines, 138 tests; models `sso-signing` 8, `sso-round2` 5. Doc `docs/SSO-SETUP.md` (189 lines).
- **Maturity.** Built; set-up guide for Entra and AD FS; not tested against a live tenant in this repo (no claim in docs of a live run).
- **Portability.** A1: `group-rules.ts`, `group-claims.ts`. A2: `claims.ts` (184, 33 tests; the best-tested file in the area), `provider-rules.ts` (200), `scim-format.ts` (145) and `scim-groups-format.ts` (144) (zero imports, covered by `scim.test.ts` 9 + `scim-groups.test.ts` 6), `credentials.ts`, `errors.ts`. Third-party SDK dependent: `saml.ts` (249, 10 tests, `@node-saml/node-saml`), `idp-metadata.ts` (165, `xml-crypto`, `@xmldom/xmldom`), `logout-token.ts` (100, `jose`), `oidc.ts` (228, 7 tests). B: provider, identity, auth-request and assertion-use tables.
- **Compare.** ERP ahead: MubinFlow `api/src/sso` (886 lines) has OIDC with domain and state handling only; no SAML, no SCIM, no group mapping, no logout, no certificate credential. SEC-004 is BUILT-DEMO.
- **Not to copy.** The environment-variable naming scheme in the set-up guide includes a client key; rename.

### 4.4 Custom fields and custom masters
- **Contains.** Custom fields per record type (text, number, date, yes/no, choice) with validation, custom master lists, field control, saved views, menu requests.
- **Size.** `customization` 6 files, 1.1k lines, 13 tests; `customization.prisma` 11 models (also SavedReport, LetterTemplate, IssuedLetter). `entities.ts` (219 lines) is a registry of which records can be extended.
- **Portability.** A1/A2: `customization/values.ts` (80, 8 tests; imports `./entities`), `field-modes.ts`. B: the field and value tables (value as text, as validated).
- **Compare.** MubinFlow PEO-010 custom fields are BUILT-DEMO (`apps/web/src/setup/migration/Fields.tsx`), and `packages/contract/src/crm.ts` has custom-field shapes. ERP ahead on server-side validation and role-level field control.

### 4.5 Data import and migration
- **Contains.** Import runs with column mapping, dry run, row-level problems, rollback, cut-over checklist, opening balances, reference-resolution plan; reading CSV with comma, semicolon and tab, quoted fields, encodings; reading xlsx, xls and ods; checks (IBAN mod-97, 15-digit tax number); an intake pack with manifest, control totals and declaration; leave and YTD payroll opening.
- **Size.** `imports` 40 files, 7.7k lines, 65 tests; `files` 3 files, 433 lines, 16 tests; `migration-intake` 12 files, 1.7k, 26 tests; models `imports` 3, `migration-intake` 3. Doc `docs/DATA-PORTABILITY.md` (export format).
- **Maturity.** REQ 10-01 and 10-04 Built; history beyond opening balances "Needs customer input".
- **Portability.** A1: `imports/csv.ts` (228 lines, 24 tests), `imports/fields.ts` (363, 24; header matching and value checks), `imports/checks.ts` (85, 10), `imports/references-plan.ts` (58, 3), `lib/csv.ts` (27, 4; formula-injection guard on export), `lib/spreadsheet-accept.ts`. A2: `files/spreadsheet.ts` (207), `ods-read.ts` (139), both with their own tests, depend on zip and xml libraries. B: run, record and mapping tables; per-type importer registry.
- **Compare.** ERP ahead. MubinFlow has an import file check (PEO-019), a data-import demo that only checks a sample (PEO-024 COMMITTED, `apps/web/src/dataimport`) and cut-over/parallel-run views (PAY-035), but no real parser. This is a high-value, low-risk port. MubinFlow ahead on parallel run against the old payroll, history import of salary.
- **Not to copy.** The file named after the legacy system's export (`migration-intake/epro*-export.ts`), `migration-intake/aliases.ts`, `catalogue.ts` and `naming.ts` (legacy-specific names), the intake manifest layout (client contract annex). The generic parts (control totals, dry run, exception register) are worth re-deriving, not copying.

### 4.6 Report builder and analysis
- **Contains.** A dynamic report engine: a definition is validated against a dataset catalogue, then filtered, grouped, totalled, sorted and capped in memory; saved reports with pins; ready-made management reports; chart helper; combined multi-company reports.
- **Size.** `analysis` 12 files, 2.7k lines, 28 tests; `reports` 12 files, 1.0k, 23 tests; `SavedReport`, `SavedReportPin`.
- **Portability.** A2: `analysis/engine.ts` (453 lines, 21 tests; needs `AppError` and `lib/csv`), `analysis/types.ts` (126), `chart.ts` (91, tests), `standard-reports.ts` (224, 5), `reports/combine.ts` (120, 8; Decimal). B: dataset catalogues, which are the real work: each dataset binds to a table. C: builder UI.
- **Compare.** ERP ahead. MubinFlow REP-006 "analysis builder" is a demo over fixed data; REP-018 "report builder" with scheduling and sharing is COMMITTED. The ERP engine is the missing core. MubinFlow ahead: 21 reports rows, anomaly checks, error remedy, hide amounts.

### 4.7 Dashboards and KPIs
- **Contains.** A "figure" (number, comparison, trend, drill to documents), reporting periods kept in the URL with comparison periods, role dashboards (sales, HR, purchase, production, accounts, IT, executive), close checklist, exceptions; a performance module with KPI measures per department and commission statements.
- **Size.** `dashboard` 27 files, 5.0k lines, 36 tests; `performance` 43 files, 4.8k, 60 tests; models `performance` 7.
- **Portability.** A1: `dashboard/figure.ts` (95, 9 tests). A2: `dashboard/period.ts` (183, 10), `drill.ts` (64), `performance/measures/hr-calc.ts` (85), `people-calc.ts` (120), `calc/commission.ts` (56). B: the data loaders (all Prisma). Many measures are finance, sales and production specific and have no MubinFlow counterpart.
- **Compare.** MubinFlow REP-005 has HR and executive dashboards, board report, owner brief (BUILT-DEMO), PAY-008 commission statements AT HANDOVER. Level; the period-comparison and figure types are a cheap upgrade.

### 4.8 Staff chat, notice board, tasks, assistant
- **Chat.** `chat` 18 files, 2.3k lines, 24 tests; 5 models (conversation, member, message, message revision, setting). A1: `chat/rules.ts` (161 lines, 20 tests; who may message whom, unread arithmetic, mentions, retention). B: tables, delivery. MubinFlow COM-001 Messages is BUILT-DEMO; take the rules file as the server-side rule set.
- **Notice board.** Thin: `noticeboard/service.ts` 272 lines, no tests, 2 models (Notice, NoticeRead). Nothing to port beyond the read-receipt idea. MubinFlow has announcements (COM-002).
- **Tasks.** Thin: `tasks` 2 files 268 lines, 4 tests (`sort.ts`), 1 model (PersonalTask). MubinFlow is ahead (`api/src/tasks`, comments and checklists, COM-007).
- **Assistant.** `assistant` 47 files, 5.7k lines, 96 tests; 2 models. Tool registry per module with department restrictions, redaction layer before anything leaves the server, daily and monthly cost limits, model routing rule, a conversation loop bounded in calls, writing and document-reading evals. Depends on the Anthropic SDK (`model-client.ts`). A1: `redact.ts` (71, 5 tests), `limits.ts` (57, 9), `writing/shield.ts` (19). A2: `routing.ts` (93, 8), `conversation.ts` (217, 12; SDK types). MubinFlow has `packages/ai` and `packages/mcp` (PLT-011 COMMITTED, guardrails already built: redaction, seat and hide-amounts masking). Level; compare redaction and limit rules rather than port.

### 4.9 E-signature, documents out, letters, PDF, notifications
- **E-signature.** `signing` 18 files, 2.1k lines, 38 tests; `docs/E-SIGNATURE.md` (150 lines, states the legal level plainly: a simple electronic signature sealed by the system, never presented as reliable or qualified). Canonical content hash, Ed25519 seal over each signature record, public verification, remote signing links (256-bit token, SHA-256 stored, reminder rules), approval signatures with re-authentication. Models `ESignature`, `ESignatureTicket`, `ESignaturePolicy`, `ESignRequest`, `ESignRequestSigner`. A1: `canonical.ts` (82), `seal.ts` (92; node:crypto; covered by `signing.test.ts` 11, which uses a database fake), `remote/link-rules.ts` (133, 19 tests; one import of a share-token helper). MubinFlow DOC-008 "on-screen signing" is a typed-name demo; ERP ahead on tamper-evidence and verification page. Review the wording against MubinFlow's no-legal-claims rule before copying any text.
- **Letters and bilingual output.** `letters` 29 files, 4.2k lines, 53 tests; template merge with checked fields (`render.ts` 186 lines, 20 tests; `fields.ts` 285 A1), English, Arabic or both side by side (`bilingual.ts` 69, 9), Arabic date, service and nationality wording (`arabic-values.ts`, 8), verification code and QR (`verify-code.ts` 43, 5), docx output (`docx.ts` 172). Standard templates in `letters/standard/*` are the source client's wording; keep only the structure. MubinFlow has DOC-004 to 007 (letters, check code, editor, courier) as demos plus `api/src/letters`; mostly level. ERP ahead on Arabic value wording and docx.
- **PDF.** `pdf` 11 files, 1.6k lines, 5 test files; A1: `pdf/metadata.ts` (129), `targets.ts` (128), both tested. MubinFlow has `api/src/pdf`.
- **Notifications.** `notifications` 19 files, 2.7k lines, 79 tests; reminders folded into one digest per kind per person (`digest.ts` 214, 7 tests; needs `lib/format`), a hand-written SMTP client over `node:net` and `node:tls` (`smtp/client.ts` 436, `config.ts`, `message.ts`, `address.ts`; tested through `email-smtp.test.ts`), email policy, push subscriptions and preferences (models 3), retry of failed mail. MubinFlow PLT-007 email notifications is COMMITTED and PLT-017 push is COMING LATER; ERP ahead on SMTP and digest. Check dependency policy before taking an in-house SMTP client over a library.
- **Documents out as a domain.** Thin on its own: `documents/last-price.ts` (93 lines, a sales helper, not relevant), two models (`OutboundEmailAttachment`, `PdfBatch`). The real content is in the letters, pdf and mail dirs above.

### 4.10 Audit pack, controls, archive, company features, records, privacy
- **Audit pack.** `audit-pack` 48 files, 7.4k lines, 25 tests; ISA 240 journal-entry tests (`jet-rules.ts` 126 lines, 15 tests: weekend, round amounts, unusual users, late postings; imports `lib/dates` only), end-of-service lines for the auditor (`eos-math.ts` 76, 6), corporate tax candidate flags (`ct-rules.ts` 55, 4), UAE holiday list (`uae-holidays.ts` 68, hard-coded dates), balance confirmations, related parties. Mostly ledger-bound. MubinFlow has auditor access (SEC-007), ledger integrity check (FIN-008 COMMITTED), audit trail report (REP-013). ERP ahead on journal-entry testing: nothing equivalent in MubinFlow (no match for "jet"). Take `jet-rules.ts`.
- **Controls.** `controls` 14 files, 2.0k lines, 16 tests; 4 models. Duplicate checks with normalisers (`normalize.ts` 53, 5 tests, A1), integrity snapshots, control-change log, duplicate override. MubinFlow has ghost-employee and payroll-fraud checks (SEC-013) and ledger integrity; level.
- **Archive.** Thin: `archive/queries.ts` 116 lines, 2 models (read-only archived documents and lines kept from the old system). Client-specific; skip.
- **Company features.** Thin: `features/projects.ts` 83 lines, 2 tests; 1 model `CompanyFeatures` (per-company switches such as "projects" that hide modules). MubinFlow has sector configurations (WRK-011) and tenant packs. Skip.
- **Records retention.** `records/retention-defaults.ts` (165 lines, 6 tests, A1): the retention period per record kind, "a company may keep longer, never shorter, a legal hold keeps all", nothing hard-deleted. Cites a knowledge base and an accountant's ruling; MubinFlow has `api/src/documents/retention.ts` and a privacy-removal service. Compare periods, port only if MubinFlow's table is thinner.
- **Privacy.** `privacy` 14 files, 2.2k lines, 12 tests; data-subject requests, incidents, processors, sensitive-read log. MubinFlow DOC-012 privacy register is a feature no competitor documents, and `api/src/privacy-removal`; MubinFlow ahead or level.

### 4.11 System: jobs, API keys, webhooks, export, health, backup, i18n helpers
- **Jobs.** `system/jobs/lease.ts` (132 lines, 11 tests; fake-timer lease with heartbeat and time budget, A1) and `schedule.ts` (86, 13 tests; due-time rules, daily times in a fixed offset). MubinFlow has `api/src/jobs/scheduler.ts`; compare tests.
- **API keys and webhooks.** `system/api-keys/keys.ts` (136, 11 tests: format, SHA-256 only stored, scopes, IP allow-list), `webhooks/ssrf.ts` (126, covered by `webhooks.test.ts` 8: https only, no credentials, DNS answers checked against private ranges), `webhooks/signing.ts` (40: HMAC-SHA256 over `t.body`, replay window). Header name carries the product name; rename. MubinFlow has equivalents (`api/src/apikeys`, `webhooks/url-guard.ts`, `sign.ts`); MubinFlow's `url-guard` is syntactic only (no DNS check), so `ssrf.ts` is a small real upgrade.
- **Export.** `system/export/plan.ts` (212, 7 tests; derives tables from the data model so a new table is exported automatically; imports the personal-data registry), `zip.ts` (120, 5, node:zlib). `docs/DATA-PORTABILITY.md` is a good customer-facing spec. MubinFlow `api/src/export` is only ICS; a data-export feature is absent from MASTER-FEATURES. ERP ahead.
- **Health and backup.** `health/status.ts` (187, 12), `environment.ts`; `backup/provider.ts`; `RestoreDrill` model. MubinFlow has health and readiness routes, a deploy kit and a restore test (PLT-013, PLT-015). Level.
- **i18n and Arabic helpers (`src/lib`).** `arabic-numbers.ts` (178 lines, 7 tests): amounts in Arabic words with the counted noun changing by number (dirhams and fils), A1. `arabic-terms.ts` (61, 4): bilingual document titles. `i18n/` (messages with English as the key, Arabic catalogue of 27 files, 3.4k lines, runtime patterns for sentences with numbers). `lib/dates.ts` (37, UAE midnight convention), `lib/csv.ts`, `lib/gtin.ts` (inventory, skip), `lib/safe-next.ts` (44, open-redirect guard, A1), `lib/request-id.ts` (35), `lib/colour.ts`. MubinFlow has 23 Arabic catalogue files and an Arabic PDF output but no Arabic amount-in-words function was found (searched `packages` and `apps` for the number words; the hits were labels only). ERP ahead on `arabic-numbers.ts`, which cheques, letters and settlement documents need.
- **Numbering and paging.** `core/numbering-style.ts` (54, A1), `core/paging.ts` (115, 6, A1), `core/search.ts` (99, A1). The "company-year-serial" style is a client convention; do not copy that style. Paging and search are generic and cheap.

### 4.12 Mail (linked mailboxes)
- `mail` 35 files, 5.4k lines, 9 test files; Microsoft 365 and file providers, threading, linking messages to records. Outside the scope list but sits next to notifications; MubinFlow has "email in" (PLT-003) and decisions by message. Skip unless the owner wants mailbox linking.

## 5. Where the ERP is ahead, where MubinFlow is ahead

**ERP ahead (MubinFlow lacks it or has it only as a demo or a promise):**
1. Condition-driven approvals: expressions, parallel branches, sub-chains, delegation, bulk approve, fallback and escalation (MubinFlow: amount tiers only).
2. SAML and SCIM sign-in and group-to-role mapping (MubinFlow: OIDC only).
3. Biometric device push-protocol parser and punch grouping with tests (MubinFlow: fictional adapters, ATT-021 COMMITTED).
4. Real data-import engine: tolerant CSV, header matching, value checks, runs with rollback (MubinFlow: sample check only, PEO-024 COMMITTED).
5. Dynamic report engine (MubinFlow REP-018 COMMITTED).
6. Pay-element formula language, retro pay and element eligibility.
7. Segregation-of-duties matrix, access-review campaigns, temporary and emergency access, field control, record-level restrictions.
8. Tamper-evident signature seal and public verification (MubinFlow: typed-name demo).
9. Journal-entry testing rules; Arabic amount in words; data export package; SMTP client and digest.
10. Loan schedule and legal deduction caps as tested arithmetic.

**MubinFlow ahead:**
1. Gratuity, final settlement, termination routes and bulk settlement (BUILT-WIRED engine with rule packs and traces).
2. WPS: a standalone package with parser, validators, routing codes, strict layout and round-trip tests.
3. Policy-as-data: rule packs with sources, versioned client policies (day rules, overtime windows), not-computed marks, "why this number" traces.
4. Emiratisation, GPSSA, GCC and DIFC pension rules, Emiratisation optimiser.
5. Tenant isolation by row-level security, per-company key rotation, hide amounts, seats, ghost-employee checks.
6. Wide HR surface: exits, alumni, 360, nine-box, succession, career lattice, bus-factor, privacy register, regulated roles, suspension, desktop agent, calendar sync.
7. Accounting beyond payroll (books, VAT 201, corporate tax, e-invoicing, bank feed) in the engine.
8. Webhook and API key surface, health routes, monitor package, glossary and copy audit.

## 6. Ready-to-port ranking

### 6.1 By value (highest first)
1. Approvals conditions, routing, sub-chains, delegation, bulk (4.1).
2. Data import engine (4.5): csv, fields, checks.
3. Device push-protocol parser and punch grouping (2.4).
4. Report engine (4.6).
5. SAML, SCIM and group mapping (4.3).
6. Pay-element formula and retro (3.1).
7. SoD matrix, access review, field control, restrictions (4.2).
8. Arabic amount in words, bilingual letter values (4.11, 4.9).
9. Signature seal and canonical hash (4.9).
10. Loan schedule, deduction caps, fine plan (3.3).
Then: journal-entry testing, SSRF DNS guard, leave tiers, FTE seats, chat rules, jobs lease, data export plan, digest.

### 6.2 By porting effort (cheapest first)
1. A1 drop-ins, hours each: `imports/csv.ts`, `imports/fields.ts`, `imports/checks.ts`, `devices/protocol.ts`, `devices/grouping.ts`, `shifts/phone-clock-calc.ts`, `lib/arabic-numbers.ts`, `chat/rules.ts`, `system/jobs/lease.ts`, `system/jobs/schedule.ts`, `leave/tiers.ts`, `admin/sod/matrix.ts`, `approvals/field-conditions.ts`, `approvals/delegation-rules.ts`, `org/vacancy-calc.ts`, `signing/canonical.ts` and `seal.ts`, `webhooks/ssrf.ts`, `api-keys/keys.ts`, `controls/normalize.ts`.
2. A2 clusters, 1 to 2 days each: approvals (`chain`, `routing`, `sub-chains`, `expression`, `bulk-rules`), pay-element formula (`formula`, `calc`, `amounts`, `retro`, `proration`), loans and caps, analysis engine, SSO claims, leave entitlement.
3. Vendor-library dependent: `saml.ts`, `idp-metadata.ts`, `logout-token.ts`, `oidc.ts`, assistant `model-client.ts`, spreadsheet and ods readers. Need a dependency decision first.
4. B work (weeks): approval tables and handlers, report datasets, import registry per record type, SoD and review tables, device registry tables.
5. C: all UI.

## 7. Client-specific parts not to copy

- Anything built around crews, foremen, trades, labour accommodation (camps, rooms, beds), scaffolding site and yard work: `labour/*` crews and rate cards, `hr/xco/*` cross-company roles for a multi-company group, `ess-extras` site requests, camp tables in `hr-people.prisma`.
- Legacy-system migration: `migration-intake/*` names and manifests, importer types shaped for the old system, the archive module (`archive/*`).
- The group's own wording and rules: `letters/standard/*` templates, `admin/sod/standard-rules.ts`, the permission catalogue `auth/permissions.ts`, the "company-year-serial" voucher numbering style, retention periods keyed to the client's counsel and accountant rulings, `audit-pack/uae-holidays.ts` (fixed dates).
- Hard-coded constants: Sunday rest day (`hr/attendance-rules.ts`), Ramadan date table (`hr/pay/overtime-calc.ts`), overtime 1.25 and 1.5, the 20% loan limit, working-hours window 07:30 to 18:00 (`lib/working-hours.ts`, a database busy-hours rule), fine cap of 5% pending counsel's reading. Put these in rule packs or client policy.
- Help text (`server/help/content/*`, 6.9k lines), demo scripts, proposal and cost documents, seed data and the year-seed script.
- Webhook header and environment-variable names that carry the product name or a client key.
- All `test/audit/*` files (database scenarios) except as written scenarios.

## 8. Risks and decisions for the owner

1. Money type: confirm "port to fils, no decimal.js" before any A2 move.
2. Device vendor naming (1, point 4): decide whether to name the push protocol in code and docs.
3. SAML adds three libraries; confirm acceptable.
4. ERP maturity statements are the ERP's own: no outside system, bank or device was ever connected; the Arabic text is not native-reviewed. MubinFlow's sales wording rules (no compliance or certification claims) apply to anything ported, including error text that cites statute articles.
5. Test counts: roughly 5,200 test cases in 947 test files across the ERP; about 1,900 sit in the domain folders above (counted by `it(` and `test(`). Most are pure; the ones marked as using a database fake need adapting.
