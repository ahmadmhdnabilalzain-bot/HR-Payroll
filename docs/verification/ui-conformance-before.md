# UI conformance

Screens audited: 342; conforming: 0; non-conforming: 342.

| Area | Screens | Conforming | Non-conforming |
|---|---:|---:|---:|
| Home | 1 | 0 | 1 |
| Time and attendance | 28 | 0 | 28 |
| Security | 16 | 0 | 16 |
| Operations | 37 | 0 | 37 |
| Documents and PRO | 21 | 0 | 21 |
| Assets and IT | 9 | 0 | 9 |
| Hiring | 10 | 0 | 10 |
| Reports | 70 | 0 | 70 |
| Finance | 14 | 0 | 14 |
| Me | 11 | 0 | 11 |
| Performance | 10 | 0 | 10 |
| Pay | 36 | 0 | 36 |
| People | 54 | 0 | 54 |
| Setup | 25 | 0 | 25 |

| Check | Failing screens |
|---|---:|
| Page header (title in the shared head) | 18 |
| Breadcrumb, each segment a link | 22 |
| One state word in the head | 327 |
| At most one primary action in the head | 22 |
| Title at the 28 token | 18 |
| Rows use Row/RowLink (no bespoke clickable blocks) | 1 |
| Hairline rules: no shadow cards or gradients | 37 |
| Designed Empty and Filtered-empty states | 84 |
| D button family (verb and object, no raw buttons) | 26 |
| Numerals: every amount through Money | 23 |
| No side-tab accent borders | 5 |

## Non-conforming screens

### Home (1)

- `#/` (hr): rows, flat, empty

### Time and attendance (28)

- `#/absence` (hr): state, empty
- `#/absence/balances` (hr): state, empty
- `#/leaveadv` (hr): head, crumbs, state, primary, title, empty
- `#/me/shifts` (hr): state, flat, empty
- `#/reports/comp-plan` (hr): state, primary, numerals
- `#/reports/cost-budget` (hr): state, numerals
- `#/reports/forecast` (hr): state, numerals
- `#/reports/workforce-plan` (hr): state, numerals
- `#/time-off` (hr): state, flat, empty, buttons
- `#/time-off/against` (hr): state
- `#/time-off/attendance` (hr): state
- `#/time-off/balances` (hr): state
- `#/time-off/clock-log` (hr): state, empty
- `#/time-off/more/comp-off` (hr): state, empty
- `#/time-off/more/grants` (hr): state
- `#/time-off/overtime` (hr): state
- `#/time-off/overtime/crew` (hr): state
- `#/time-off/plan` (hr): state
- `#/time-off/punches` (hr): state
- `#/time-off/register` (hr): state
- `#/time-off/roster` (hr): state, flat
- `#/time-off/shifts` (hr): state, flat, buttons
- `#/time-off/shifts/pay` (hr): state, flat, buttons
- `#/time-off/shifts/reports` (hr): state, flat
- `#/absence/person/:id` (finance_officer): head, crumbs, state, primary, title
- `#/me/attendance` (finance_officer): state, buttons
- `#/me/clock` (finance_officer): state, empty
- `#/me/report-incident` (finance_officer): state

### Security (16)

- `#/desk/access` (hr): state
- `#/setup/access/review` (hr): state
- `#/setup/access/roles` (hr): state
- `#/setup/access/rules` (hr): state, empty, numerals
- `#/setup/access/separation` (hr): state, empty
- `#/setup/access/sign-in` (hr): state, empty
- `#/setup/access/users` (hr): state
- `#/setup/access/who` (hr): state
- `#/setup/connections/hooks` (hr): state
- `#/setup/connections/keys` (hr): state
- `#/setup/data/import` (hr): state, flat, empty
- `#/setup/data/location` (hr): state
- `#/setup/privacy/register` (hr): state
- `#/setup/privacy/requests` (hr): state
- `#/setup/privacy/run` (hr): state, empty
- `#/setup/privacy/settings` (hr): state, empty

### Operations (37)

- `#/desk/agency` (hr): state
- `#/desk/asof` (hr): state
- `#/desk/bonus` (hr): state, empty
- `#/desk/concierge` (hr): state
- `#/desk/courier` (hr): state
- `#/desk/cover` (hr): state
- `#/desk/dates` (hr): state
- `#/desk/equity` (hr): state
- `#/desk/fuel` (hr): state, empty
- `#/desk/landing` (hr): state
- `#/desk/paste` (hr): state
- `#/desk/safety` (hr): state
- `#/desk/table` (hr): state
- `#/desk/trees` (hr): state
- `#/desk/vendors` (hr): state
- `#/desk/week` (hr): state
- `#/home/notices` (hr): state
- `#/me/ask` (hr): state
- `#/me/help` (hr): state
- `#/me/schedule` (hr): state, flat, buttons
- `#/me/tasks` (hr): state
- `#/messages` (hr): head, crumbs, state, primary, title, flat
- `#/people/requests/access` (hr): state
- `#/people/requests/changes` (hr): state
- `#/people/requests/helpdesk` (hr): state
- `#/people/requests/splits` (hr): state
- `#/people/requests/travel` (hr): state
- `#/setup/request-templates` (hr): state
- `#/setup/who-signs` (hr): state
- `#/time-off/schedules` (hr): flat
- `#/time-off/tasks` (hr): state
- `#/time-off/team-today` (hr): state, flat
- `#/time-off/today` (hr): state, flat, empty
- `#/me/access-request` (finance_officer): state
- `#/me/calendar` (finance_officer): state, buttons
- `#/me/change-details` (finance_officer): state
- `#/me/hr-requests` (finance_officer): state

### Documents and PRO (21)

- `#/doc` (hr): state
- `#/docread` (hr): head, crumbs, state, primary, title, empty
- `#/exitdoc` (hr): state, empty
- `#/ledger/export` (hr): state, empty
- `#/people/esign/link` (hr): state
- `#/people/esign/links` (hr): state
- `#/people/esign/profiles` (hr): state
- `#/people/exit` (hr): state
- `#/people/files/documents` (hr): state
- `#/people/files/signatures` (hr): state
- `#/people/papers/pro` (hr): state
- `#/setup/pro` (hr): state, buttons
- `#/time-off/more/corrections` (hr): state
- `#/time-off/more/cover` (hr): state, buttons
- `#/time-off/more/encash` (hr): state
- `#/time-off/more/kiosk` (hr): state
- `#/time-off/more/leave-for` (hr): state
- `#/time-off/more/liability` (hr): state, numerals
- `#/time-off/more/phone` (hr): state
- `#/time-off/more/wfh` (hr): state
- `#/me/sign` (finance_officer): state, flat

### Assets and IT (9)

- `#/fleet/fines` (hr): state, empty
- `#/fleet/reminders` (hr): state
- `#/fleet/report` (hr): state
- `#/fleet/vehicles` (hr): state
- `#/it/assets` (hr): state
- `#/it/report` (hr): state
- `#/it/requests` (hr): state
- `#/it/stock` (hr): state
- `#/fleet/mine` (finance_officer): state, empty

### Hiring (10)

- `#/hirepol` (hr): state
- `#/hirepol/check` (hr): state, empty
- `#/people/hiring/budget` (hr): state
- `#/people/hiring/requests` (hr): state
- `#/people/recruiting` (hr): state
- `#/people/recruiting/board` (hr): state
- `#/people/recruiting/interviews` (hr): state
- `#/people/recruiting/offers` (hr): state
- `#/people/recruiting/referrals` (hr): state
- `#/people/recruiting/reports` (hr): state

### Reports (70)

- `#/intel-pay/dependants` (hr): head, crumbs, state, primary, title
- `#/intel-pay/holdback` (hr): state
- `#/intel-pay/lattice` (hr): state
- `#/intel-pay/liability` (hr): state, empty
- `#/intel-pay/recurring` (hr): state
- `#/intel-pay/settings` (hr): state, empty, buttons
- `#/intel-pay/slider` (hr): state
- `#/intel-pay/travel` (hr): state, empty
- `#/intel-pay/wps` (hr): state
- `#/intel/alumni` (hr): state
- `#/intel/binder` (hr): state
- `#/intel/bus-factor` (hr): state, buttons
- `#/intel/clash` (hr): state
- `#/intel/concerns` (hr): state
- `#/intel/contractors` (hr): state, empty
- `#/intel/culture-settings` (hr): state, empty
- `#/intel/decisions` (hr): state
- `#/intel/emiratisation` (hr): state
- `#/intel/equity` (hr): state, empty
- `#/intel/esg` (hr): state
- `#/intel/exit` (hr): state
- `#/intel/fraud` (hr): state, empty
- `#/intel/governance-settings` (hr): state, empty
- `#/intel/housing` (hr): state
- `#/intel/knowledge` (hr): state
- `#/intel/latency` (hr): state
- `#/intel/law` (hr): state, empty
- `#/intel/merge` (hr): state, empty
- `#/intel/one-on-one` (hr): state, empty
- `#/intel/ops-settings` (hr): state
- `#/intel/ppe` (hr): state
- `#/intel/pulse` (hr): state
- `#/intel/ramp` (hr): state
- `#/intel/report` (hr): head, crumbs, state, primary, title, buttons
- `#/intel/retention` (hr): state, empty
- `#/intel/role-creep` (hr): state
- `#/intel/roll-call` (hr): state, empty
- `#/intel/room` (hr): state, empty
- `#/intel/routing` (hr): state, empty
- `#/intel/settings` (hr): state
- `#/intel/skills` (hr): state, empty
- `#/intel/step-up` (hr): state, empty
- `#/intel/survey` (hr): state
- `#/intel/whatif` (hr): state
- `#/reports` (hr): state, buttons
- `#/reports/anomalies` (hr): state
- `#/reports/ask` (hr): state, buttons
- `#/reports/audit` (hr): state, primary, empty
- `#/reports/dashboard-hr` (hr): state
- `#/reports/departments` (hr): state
- `#/reports/documents` (hr): state
- `#/reports/error-remedies` (hr): state, empty
- `#/reports/files` (hr): state, flat
- `#/reports/headcount` (hr): state
- `#/reports/inspection` (hr): state, flat, numerals
- `#/reports/inspection/room` (hr): state, empty
- `#/reports/it-dashboard` (hr): state, primary
- `#/reports/leave` (hr): state
- `#/reports/loans` (hr): state, numerals
- `#/reports/nationality` (hr): state
- `#/reports/overtime` (hr): state
- `#/reports/owner-brief` (hr): state, empty, numerals
- `#/reports/summary` (hr): state
- `#/reports/templates` (hr): state, empty
- `#/reports/trend` (hr): state, numerals
- `#/reports/variance` (hr): state
- `#/setup/auditor` (hr): flat, empty
- `#/intel/merge-shared` (gm): state, empty
- `#/reports/board-pack` (gm): state, numerals
- `#/reports/dashboard-exec` (gm): state

### Finance (14)

- `#/ledger/accounts` (hr): state
- `#/ledger/expense-map` (hr): state, empty
- `#/ledger/journals` (hr): state, primary, empty
- `#/ledger/matrix` (hr): state
- `#/ledger/periods` (hr): state, empty
- `#/ledger/trial` (hr): state, empty
- `#/pay-run/recon` (hr): state
- `#/payables/bills` (hr): head, crumbs, state, primary, title, empty, buttons
- `#/payables/payments` (hr): head, crumbs, state, primary, title
- `#/payables/statement` (hr): head, crumbs, state, primary, title, empty
- `#/payables/suppliers` (hr): head, crumbs, state, primary, title
- `#/reports/employer-cost` (hr): state, numerals
- `#/reports/gratuity-liability` (hr): state, numerals
- `#/reports/gratuity-provision` (hr): state

### Me (11)

- `#/me/policies` (hr): state
- `#/me/timecard` (hr): state, empty
- `#/me/documents` (finance_officer): state
- `#/me/expenses` (finance_officer): state
- `#/me/kpis` (finance_officer): state
- `#/me/leave` (finance_officer): state, empty
- `#/me/payslips` (finance_officer): state
- `#/me/profile` (finance_officer): state
- `#/me/requests` (finance_officer): state, flat
- `#/me/cover` (branch_manager): state, empty
- `#/me/team-reviews` (branch_manager): state, empty

### Performance (10)

- `#/okr/checkins` (hr): state
- `#/okr/company` (hr): state
- `#/okr/dashboard` (hr): state
- `#/okr/departments` (hr): state
- `#/okr/me` (hr): state
- `#/okr/report` (hr): state, numerals
- `#/okr/review/:id` (hr): state
- `#/okr/tree` (hr): state
- `#/people/growth/appraisals/:id/calibration` (hr): buttons
- `#/me/appraisal` (finance_officer): sidetab

### Pay (36)

- `#/otherpay` (hr): head, crumbs, state, primary, title, empty
- `#/pay-run/approve` (hr): flat
- `#/pay-run/bonus` (hr): state, empty
- `#/pay-run/check` (hr): head, crumbs, state, primary, title, flat
- `#/pay-run/commission` (hr): state
- `#/pay-run/corrections` (hr): state, sidetab
- `#/pay-run/deductions` (hr): state
- `#/pay-run/elements` (hr): state, empty
- `#/pay-run/expenses` (hr): state
- `#/pay-run/fines` (hr): state
- `#/pay-run/fix` (hr): flat
- `#/pay-run/gate` (hr): state, empty
- `#/pay-run/gate/advice` (hr): state, numerals
- `#/pay-run/gate/holds` (hr): state, empty
- `#/pay-run/gate/what-if` (hr): state, numerals, sidetab
- `#/pay-run/groups` (hr): state, empty
- `#/pay-run/loans` (hr): state
- `#/pay-run/more/exit` (hr): state
- `#/pay-run/more/prior` (hr): state
- `#/pay-run/more/sandbox` (hr): state, empty
- `#/pay-run/off-cycle` (hr): state
- `#/pay-run/pay` (hr): flat
- `#/pay-run/review` (hr): flat, empty
- `#/pay-run/revisions` (hr): state
- `#/pay-run/runs` (hr): state
- `#/pay-run/settlements` (hr): state
- `#/pay-run/settlements/:id` (hr): state, empty
- `#/paypolicy` (hr): state, empty, sidetab
- `#/people/moves/referrals` (hr): head, crumbs, state, primary, title
- `#/reports/analysis` (hr): state, flat, numerals
- `#/reports/elements` (hr): state, numerals
- `#/reports/journal` (hr): state, numerals
- `#/reports/sign-offs` (hr): state, numerals
- `#/resign` (hr): state, buttons
- `#/setup/migration/fields` (hr): state, empty
- `#/setup/migration/parallel` (hr): state, flat, numerals

### People (54)

- `#/people` (hr): head, state, title, flat, buttons
- `#/people/:id` (hr): flat, buttons
- `#/people/:id/payslip` (hr): state, flat
- `#/people/appraisal/apr-cyc-2026-q4-emp-007` (hr): sidetab
- `#/people/growth/appraisals` (hr): flat, empty
- `#/people/growth/appraisals/:id/outcomes` (hr): crumbs
- `#/people/growth/appraisals/:id/overview` (hr): crumbs, flat, empty
- `#/people/growth/appraisals/:id/reports` (hr): crumbs
- `#/people/growth/goals` (hr): state
- `#/people/growth/performance` (hr): state
- `#/people/growth/probation` (hr): state, empty
- `#/people/more/cover` (hr): state, empty
- `#/people/more/new` (hr): state
- `#/people/moves/board` (hr): state, buttons
- `#/people/moves/end` (hr): state
- `#/people/moves/joiners` (hr): state
- `#/people/moves/leavers` (hr): state
- `#/people/moves/offers` (hr): state
- `#/people/moves/requisitions` (hr): state, buttons
- `#/people/moves/transfers` (hr): state, buttons
- `#/people/moves/vacancies` (hr): state
- `#/people/papers/calendar` (hr): state, buttons
- `#/people/papers/compliance` (hr): state
- `#/people/papers/emiratisation` (hr): state
- `#/people/papers/expiring` (hr): state
- `#/people/papers/gov-letters` (hr): state
- `#/people/papers/letters` (hr): state
- `#/people/papers/pension` (hr): state
- `#/people/papers/requests` (hr): state
- `#/people/papers/visas` (hr): state
- `#/people/papers/waiting` (hr): state
- `#/people/papers/warnings` (hr): state
- `#/people/safety/iloe` (hr): state
- `#/people/safety/incidents` (hr): state
- `#/people/safety/insurance` (hr): state
- `#/people/safety/policies` (hr): state
- `#/people/talent/skills` (hr): state, flat
- `#/people/talent/surveys` (hr): state
- `#/people/talent/training` (hr): state
- `#/people/team/cost-centres` (hr): state
- `#/people/team/grades` (hr): state, flat, buttons
- `#/people/team/org` (hr): state, flat
- `#/people/team/overview` (hr): state
- `#/people/team/positions` (hr): state
- `#/people/team/sites` (hr): state
- `#/people/verify/check` (hr): state, buttons
- `#/people/verify/expiry` (hr): state
- `#/people/verify/intake` (hr): state
- `#/people/verify/letters` (hr): state, primary
- `#/reports/safety-incidents` (hr): state, flat
- `#/setup/structure/grades` (hr): state, flat, buttons
- `#/warnings` (hr): state, empty
- `#/people/team/org/:id` (finance_officer): crumbs, state, flat
- `#/warnings/person/:id` (finance_officer): crumbs, state

### Setup (25)

- `#/setup/erp/erp` (hr): head, crumbs, state, primary, title
- `#/setup/erp/gl` (hr): state, flat, empty, numerals
- `#/setup/erp/teams` (hr): state, empty, numerals
- `#/setup/more/calendar` (hr): head, crumbs, state, primary, title
- `#/setup/more/email-in` (hr): state, empty
- `#/setup/more/whatsapp` (hr): state, empty
- `#/setup/rule-change` (hr): head, crumbs, state, primary, title
- `#/setup/rules/calendar` (hr): head, crumbs, state, primary, title
- `#/setup/rules/company` (hr): state, empty
- `#/setup/rules/deductions` (hr): state
- `#/setup/rules/end-of-service` (hr): state
- `#/setup/rules/holidays` (hr): state
- `#/setup/rules/hours` (hr): state
- `#/setup/rules/leave` (hr): state
- `#/setup/rules/packs` (hr): state, empty
- `#/setup/rules/wps` (hr): state, empty
- `#/setup/structure/checklists` (hr): state
- `#/setup/structure/devices` (hr): state
- `#/setup/structure/documents` (hr): state, empty
- `#/setup/structure/exemptions` (hr): state, empty
- `#/setup/structure/holidays` (hr): state, buttons
- `#/setup/structure/jobs` (hr): state
- `#/setup/structure/kpis` (hr): state
- `#/setup/structure/letters` (hr): state
- `#/setup/structure/sign-off` (hr): state, empty


## Loading states without the Skeleton (24)

A Suspense fallback of null or bare text, read from the source.

- `home/HomeHr.tsx:77`
- `home/Kpis.tsx:45`
- `home/PayRunHero.tsx:112`
- `home/PeopleStrip.tsx:44`
- `home/seat/SeatBoards.tsx:88`
- `intel/pay/IntelPayView.tsx:47`
- `item/ItemPage.tsx:114`
- `leaveadv/LeaveAdvView.tsx:16`
- `ledger/PaidCard.tsx:106`
- `me/MyPayslips.tsx:55`
- `payrun/RunBar.tsx:53`
- `people/moves/Settlement.tsx:31`
- `people/referrals/index.tsx:12`
- `reports/Reports.tsx:66`
- `reports/Reports.tsx:75`
- `reports/analysis/index.tsx:13`
- `setup/erp/index.tsx:8`
- `setup/migration/Fields.tsx:27`
- `setup/migration/SetupMigration.tsx:32`
- `setup/more/index.tsx:9`
- `setup/rule-change/index.tsx:13`
- `setup/rules/SetupRules.tsx:13`
- `time/extra/MyTimeCard.tsx:26`
- `warnings/module.ui.tsx:24`
