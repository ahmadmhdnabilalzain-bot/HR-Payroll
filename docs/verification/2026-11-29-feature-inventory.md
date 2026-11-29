# MubinFlow feature inventory, from the code

Date: 2026-11-29. Branch: `claude/affectionate-carson-0qoxdu` (HEAD 73eed004). Method: read the code, not marketing or ledger prose. Docs are cited only where a feature is named as planned and no code exists.

## Read this first

1. **The web demo never calls the server.** `apps/web` runs on `@payroll/demo-data` in the browser. The API client in `apps/web/src/api/` (mock and http modes) is not used by any screen (`useApi` has no caller outside `api/`; `main.tsx` and `App.tsx` never create it). So **'built, both' means a demo screen and a separate server route both exist and are tested separately. They are not wired together.**
2. **Demo numbers come from the engine, but only when the data package loads.** `packages/demo-data` imports `@payroll/engine` and `@payroll/wps` to build its sample pay, SIF and dates. The screens read that data.
3. **API roles differ from demo seats.** The API knows four roles (`owner`, `hr`, `manager`, `employee`). The demo knows five base roles (`hr`, `gm`, `it`, `manager`, `employee`) plus 12 grants (seats). IT and GM are demo-only; the GM maps loosely to `owner`.
4. **'Who' column.** For features with screens it is the set of base roles that can reach the area in the default tenant (computed by running `areasFor(role)` over the real registry), plus the grants that list the area. Areas hidden by a module flag in the default tenant say so. For API-only rows it is the union of route roles.
5. **API evidence.** All 345 routes in `packages/contract` (`ROUTES`) were dumped at run time. Each route id appears as a literal in `packages/api/src`, and its id or path appears in `packages/api/tests`. That is a naming check, not proof each handler is exercised end to end; 227 API test files exist.

### State legend

| State | Meaning |
|---|---|
| built, in the demo | a web screen reachable in the demo, working on demo data (most have actions with undo; read-only views are noted) |
| built, API | a real server route with tests, no demo screen |
| built, both | both exist (not wired together; see point 1) |
| partly | something exists but a named part is missing; the row says what |
| not built | named in a menu (registry status `planned`, an inert label) or in a doc as planned, with no code. Rows that were searched but found nowhere are listed in section 'Searched, nothing found' and are not counted. |

Engine-only capabilities (VAT 201, corporate tax, e-invoicing, the trace, notice and probation rules) are mapped to **partly** with the note 'engine and tests, no route or screen' unless a route or screen exists.

## Counts

Taxonomy features (excluding extras and the uncounted searched-nothing lines): **271**.

| State | Count |
|---|---|
| built, in the demo | 133 |
| built, API | 11 |
| built, both | 83 |
| partly | 20 |
| not built | 24 |
| **Total** | **271** |

Extras beyond the taxonomy: **17** (built, in the demo 7, built, both 5, built, API 5).

| Heading | Features | in demo | API | both | partly | not built |
|---|---|---|---|---|---|---|
| Core HR and employee records | 21 | 11 | 2 | 7 | 1 | 0 |
| Org chart and positions | 8 | 8 | 0 | 0 | 0 | 0 |
| Documents, e-signature and letters | 14 | 6 | 0 | 6 | 2 | 0 |
| Onboarding and offboarding | 13 | 7 | 0 | 6 | 0 | 0 |
| Time off and leave | 12 | 5 | 0 | 7 | 0 | 0 |
| Attendance, shifts and timesheets | 18 | 4 | 2 | 11 | 1 | 0 |
| Payroll | 25 | 12 | 0 | 10 | 1 | 2 |
| UAE payments and WPS | 13 | 2 | 0 | 6 | 3 | 2 |
| Expenses and travel | 7 | 2 | 3 | 2 | 0 | 0 |
| Benefits, insurance and allowances | 8 | 4 | 0 | 2 | 1 | 1 |
| Recruitment and hiring | 9 | 2 | 0 | 4 | 1 | 2 |
| Performance, goals and reviews | 10 | 8 | 0 | 1 | 0 | 1 |
| Learning and development | 3 | 2 | 0 | 0 | 1 | 0 |
| Engagement, surveys and recognition | 7 | 4 | 0 | 0 | 1 | 2 |
| Communication | 10 | 2 | 1 | 1 | 1 | 5 |
| Helpdesk, requests and workflows | 9 | 5 | 0 | 3 | 0 | 1 |
| Assets and IT | 8 | 8 | 0 | 0 | 0 | 0 |
| Reports, analytics and dashboards | 20 | 14 | 0 | 3 | 0 | 3 |
| Compliance and government | 17 | 10 | 0 | 4 | 3 | 0 |
| Accounting and ERP integrations | 10 | 1 | 2 | 3 | 2 | 2 |
| Security and admin | 15 | 7 | 1 | 6 | 1 | 0 |
| AI features | 7 | 4 | 0 | 0 | 1 | 2 |
| Other | 7 | 5 | 0 | 1 | 0 | 1 |

### Facts behind the counts

- Navigation registry: **360 areas** (359 live, 1 planned) in 7 sections: people 103, time 50, pay 42, reports 53, setup 60, me 45, requests 7. Home has no areas (it is the home screen).
- Modules: 95 module files under `apps/web/src` register areas, state slices, audit entries, notes and tiles through the kernel (`kernel/registry.ts`). The one `planned` area is `ops.messages`.
- 13 areas are not reachable by any seat in the default tenant because their module flag is off: commissions (4), labour crews (4), regulated roles (3), site passport, `ops.messages` (planned). Tenant packs turn them on: Najma Demo Insurance (commissions, regulated roles), Mirsal Demo Contracting (labour).
- Contract: **345 routes** (325 tenant, 12 public, 8 user). 45 need MFA.
- Bar words by base role: hr and gm see Home, People, Time, Pay, Reports, Setup; it sees Home, People, Time, Reports, Setup; manager and employee see Home, Pay, Time, Requests, Me.
- Engine (`packages/engine`): payslip, GPSSA, gratuity, settlement, leave accrual and balance, time (day sheet, rosters), Emiratisation, deadlines and WPS route, VAT, corporate tax, e-invoice in, ledger posting and reports, trace and explain, rule packs. `packages/wps`: SIF generate, parse, validate (banks routing table only). `packages/tenant`: layered config, packs, merge, lint, dry-run, diff, serve. `packages/time-client`: work-from-home desktop agent.
- The engine lists what it does NOT compute on every payslip (`engine/src/payroll/not-computed.ts`): personal income tax, ILOE, bonuses and commissions (no input), GPSSA unpaid-leave reduction and late additions, 144-hour rule, Ramadan hours, alimony ranking, sanction-deduction limit, WPS 85% test, a mid-month salary change.

## 1. Core HR and employee records (21)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 1.01 | Employee directory and search | areas: people.everyone, desk.table; people/People.tsx, nav/areas/core.ts; API: GET /v1/employees | HR, GM, IT | built, both | Staff table (desk.table) is a second, sortable view. |
| 1.02 | Employee profile (own and others) | areas: me.profile, me.org; people/Profile.tsx; API: GET /v1/employees/{id}, GET /v1/me | Mgr, Emp | built, both |  |
| 1.03 | Add a new employee | areas: people.new-employee; people/more/, nav/areas/core.ts; API: POST /v1/employees, POST /v1/offers/{id}/hire | HR, GM | built, both | Demo form logs a hire request; API creates the record. |
| 1.04 | Edit employee details (PATCH) and terms of employment | contract routes-people, routes-onboarding; API: PATCH /v1/employees/{id}, GET/PUT /v1/employees/{id}/terms | API roles: owner, hr, manager, employee | built, API | No separate demo edit screen beyond profile-change requests. |
| 1.05 | Salary and bank record, bank details reveal | areas: people.everyone; people/Profile.tsx, home/IbanForm.tsx; API: PUT /v1/employees/{id}/salary, PUT/GET /v1/employees/{id}/bank | HR, GM, IT | built, both | Employee changes own IBAN on Home (home/CardIban.tsx); bank reveal is an MFA route. |
| 1.06 | Employee pay terms and payroll policy | packages/api/src/payroll/policy.ts; API: GET/PUT /v1/employees/{id}/pay-terms, GET/PUT /v1/payroll-policy | API roles: owner, hr, manager, employee | built, API |  |
| 1.07 | Staff profile-change requests with approval | areas: people.profile-changes, me.change-details; people/requests/ | HR, GM, Mgr, Emp | built, in the demo |  |
| 1.08 | Probation tracking and decisions | areas: people.probation; people/growth/, engine/src/employment/probation.ts | HR, GM | built, in the demo | Engine holds the probation rule; no API route for it. |
| 1.09 | Emirates ID hide/show on records | people/EmiratesId.tsx (eid slice) | n/a | built, in the demo |  |
| 1.10 | Dependants and family records | areas: ip.dependants, ip.me-family; intel/pay/ | HR, GM, Emp | built, in the demo |  |
| 1.11 | Custom fields on records | areas: setup.custom-fields; setup/ (setup.custom-fields) | HR, GM, IT | built, in the demo | Settings page; records of the demo do not yet read the fields everywhere (not verified). |
| 1.12 | Company profile and details | areas: setup.company; setup/rules/, nav/areas/setup-rules.ts; API: GET/PATCH /v1/company | HR, GM, IT | built, both |  |
| 1.13 | Departments and cost centres | areas: people.centres, people.overview; people/team/; API: GET/POST/PATCH /v1/departments | HR, GM + grants: finance_officer | built, both | Overview and Cost centres are read-only in the demo (no dispatch in people/team). |
| 1.14 | Company grades, jobs and levels | areas: people.grades, me.grades, setup.grades, setup.jobs; people/team/, setup/structure/ | HR, GM, IT, Mgr, Emp | built, in the demo |  |
| 1.15 | Pension record view (GPSSA, nationals) | areas: people.pension; people/papers/ | HR, GM | built, in the demo | Engine has the GPSSA contribution rule (engine/src/payroll/gpssa.ts). |
| 1.16 | Employee self-service home, My profile, My documents, My calendar | areas: me.documents, me.calendar, me.documents-all, me.help, setup.help; home/EmployeeHome.tsx, me/; API: GET /v1/me, GET /v1/employees/{id}/documents | HR, GM, IT, Mgr, Emp | built, both |  |
| 1.17 | Staff reporting line (My reporting line) | areas: me.org; people/Reporting.tsx | Mgr, Emp | built, in the demo |  |
| 1.18 | Data import (migration file check) | areas: setup.import, setup.parallel; setup/access/Data.tsx | HR, GM, IT | partly | Import checks a sample file row by row; nothing is committed or rolled back (plan 17 I1, I2 plan commit and rollback). Compare-old-payroll (setup.parallel) is a report. |
| 1.19 | Company by date (as-of view of the company) | areas: desk.asof; desk/asof/ | HR, GM | built, in the demo |  |
| 1.20 | Find a screen (concierge) and Paste a request (rule-based, no model) | areas: desk.concierge, desk.paste, desk.trees; desk/concierge/, desk/paste/ | HR, GM, IT, Mgr, Emp | built, in the demo | Rule-based matching; see AI heading. |
| 1.21 | Regulated-roles register (licences of regulated jobs) | areas: regroles.register, regroles.list, regroles.report; regulated-roles/ | no seat in the default tenant (module flag off) | built, in the demo | Module flag; off in the default tenant, on for the insurer pack (najma). The seat file calls it a stub. |

## 2. Org chart and positions (8)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 2.01 | Org chart | areas: people.org; people/team/ (people.org) | HR, GM, IT, Mgr, Emp | built, in the demo |  |
| 2.02 | Positions (open and filled) | areas: people.positions; people/team/ | HR, GM | built, in the demo | Read-only view. |
| 2.03 | Sites and locations | areas: people.sites; people/team/ | HR, GM | built, in the demo |  |
| 2.04 | Structure sandbox (try an org merge or reshape) | areas: intel.org-merge, intel.org-merge-shared; intel/workforce/ | HR, GM + grants: chairman_readonly | built, in the demo | Extra: drafts shared with the GM. |
| 2.05 | Career lattice | areas: ip.lattice, ip.me-lattice; intel/pay/ | HR, GM, Mgr, Emp | built, in the demo |  |
| 2.06 | Workforce planning | areas: people.workforce-plan; reports/planning/ | HR, GM | built, in the demo |  |
| 2.07 | Bus-factor (single points of knowledge) | areas: intel.bus-factor; intel/ops/ | HR, GM, Mgr + grants: chairman_readonly | built, in the demo |  |
| 2.08 | Role review prompts (role creep) | areas: intel.role-creep; intel/ops/ | HR, GM, Mgr | built, in the demo |  |

## 3. Documents, e-signature and letters (14)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 3.01 | Document library (company docs, versions, audience, read receipts) | areas: people.documents, people.documents-all, me.documents-all; docs/, people/files/; API: GET/POST /v1/library, versions, audience, acknowledge, receipts, download | HR, GM, IT, Mgr, Emp + grants: office_admin, pro_coordinator | built, both |  |
| 3.02 | Employee document register with verification and versions | areas: people.doc-intake, people.documents; people/expiry/, people/verify/; API: GET/POST /v1/employees/{id}/documents, /v1/employee-documents/{id}/verify, versions | HR, GM, IT + grants: office_admin, pro_coordinator | built, both |  |
| 3.03 | Document expiry list and alerts | areas: people.expiring, people.doc-expiry, me.papers-expiring, reports.documents; people/expiry/; API: GET /v1/document-alerts, GET/PUT /v1/document-settings, GET /v1/document-retention | HR, GM, IT, Mgr, Emp + grants: compliance_officer, office_admin, pro_coordinator | built, both |  |
| 3.04 | Letters from templates (issue, preview, download, acknowledge) | areas: people.letters, setup.letters, setup.documents; people/papers/, packages/api/src/letters/; API: GET/POST /v1/letters, /v1/letters/preview, /v1/letter-templates (+versions, publish, native-review) | HR, GM, IT | built, both | Arabic starters exist; native review is a recorded step. |
| 3.05 | Verifiable letters with a code, and Check a letter | areas: people.letter-codes, people.letter-check; people/verify/ | HR, GM, IT, Mgr, Emp + grants: office_admin, pro_coordinator | built, in the demo |  |
| 3.06 | Letter templates editor | areas: setup.letters; setup/structure/Letters.tsx; API: POST /v1/letter-templates | HR, GM, IT | built, both | Preview only in the demo: nothing is issued or sent. |
| 3.07 | Paper letters sent by courier | areas: desk.courier; desk/courier/ | HR, GM | built, in the demo |  |
| 3.08 | E-signature profiles and signing links (sign on a phone) | areas: people.signing-profiles, people.signing-links, people.signing-link, me.sign, people.signatures; people/esign/ | HR, GM, IT, Mgr, Emp | built, in the demo | No server route or signature standard in the API. Internal link signing only; not a qualified e-signature (not verified against UAE rules). |
| 3.09 | Signing desk: who signs what, request templates | areas: setup.who-signs, setup.request-templates; asks/ | HR, GM | built, in the demo |  |
| 3.10 | Document reading (read a PDF's text, check money fields, mask for IT/hidden amounts) | areas: people.docread; docread/; API: POST /v1/payables/bills/from-reading | HR, GM, IT, Mgr, Emp | partly | Reader is the text-layer reader only; the code calls any service reader a SKETCH, not wired (docread/reader.ts). API accepts a reading for supplier bills. |
| 3.11 | Government letters and PRO papers register | areas: people.gov-letters, people.waiting-hr; people/expiry/, pro/ | HR, GM + grants: office_admin, pro_coordinator | built, in the demo |  |
| 3.12 | Policies (acknowledge) and policy answers | areas: people.policies, me.policies, me.guidelines; people/safety/Policies.tsx, me/policies/; API: POST /v1/library/{id}/acknowledge | HR, GM, IT, Mgr, Emp + grants: compliance_officer | built, both | Answers are rule-based text lookup. |
| 3.13 | Privacy: personal-data register, requests, retention run | areas: setup.privacy, setup.privacy-register, setup.privacy-requests, setup.privacy-run; setup/privacy/; API: GET /v1/document-retention | HR, GM, IT | partly | Demo screens with decisions and sign-off; API has only the document retention view. |
| 3.14 | Documents-to-read stack (my documents to sign and read) | areas: me.sign; me/ | Mgr, Emp | built, in the demo |  |

## 4. Onboarding and offboarding (13)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 4.01 | Joiners list and onboarding steps | areas: people.joiners; people/moves/; API: GET/PUT /v1/checklist-templates/{kind}, POST /v1/offers/{id}/hire | HR, GM | built, both |  |
| 4.02 | Checklist templates (onboarding, exit) | areas: setup.checklists; setup/structure/; API: GET/PUT /v1/checklist-templates/{kind} | HR, GM, IT | built, both |  |
| 4.03 | First weeks plan for a new hire | areas: desk.landing, desk.my-landing, intel.ramp; desk/landing/ | HR, GM, Mgr, Emp | built, in the demo |  |
| 4.04 | Short trainings on arrival (safety) | areas: desk.safety, desk.my-safety; desk/safety/ | HR, GM, IT, Mgr, Emp | built, in the demo |  |
| 4.05 | Leavers list and exit workflow | areas: people.leavers, people.end, people.exit, me.resign; people/moves/, people/exit/; API: POST /v1/exits, /decision, /settlement, /withdraw, /documents, /revoke-access, /close | HR, GM, IT, Mgr, Emp | built, both | API: notice, hooks, access revoke, leaver logins. |
| 4.06 | Resignation submission (employee) | areas: me.resign; resign/; API: POST /v1/exits | HR, GM, IT, Mgr, Emp | built, both |  |
| 4.07 | Exit interviews | areas: people.exit; people/exit/, nav/areas/exit-files.ts | HR, GM | built, in the demo |  |
| 4.08 | Exit access review and revoke access | areas: setup.review; setup/access/, packages/api/src/exits/revoke.ts; API: POST /v1/exits/{id}/revoke-access | HR, GM, IT | built, both |  |
| 4.09 | Leaver knowledge capture and exit follow-up survey, alumni | areas: intel.knowledge, me.knowledge, intel.survey, intel.alumni, intel.exit; intel/people/ | HR, GM, Mgr, Emp + grants: compliance_officer, recruiter | built, in the demo | Regulated exits (intel.exit) is behind module exit.regulated. |
| 4.10 | Staff moves (transfers) | areas: people.transfers; people/moves/ | HR, GM | built, in the demo |  |
| 4.11 | Pay before joining (prior pay) | areas: pay.prior; pay/ | HR, GM | built, in the demo |  |
| 4.12 | Retention prompts and team conversations | areas: intel.retention, me.retention; intel/people/ | HR, Mgr | built, in the demo |  |
| 4.13 | Hiring request (manager asks for a hire) | areas: requests.hire, people.hiring-requests, people.hiring-budget; people/hiring/; API: POST /v1/requisitions | HR, GM, Mgr | built, both |  |

## 5. Time off and leave (12)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 5.01 | Leave requests and approvals (employee and manager) | areas: time.requests, me.leave, requests.mine, requests.waiting; time/, absence/, timeoff/; API: GET/POST /v1/leave-requests, approve, reject, cancel | HR, GM, IT, Mgr, Emp | built, both |  |
| 5.02 | Leave types and policies (accrual, carry-over, blackout dates) | areas: setup.leave, time.leave-balances; setup/rules/, packages/api/src/leave/; API: GET/POST/PATCH /v1/leave-types, GET/PUT /v1/leave-types/{id}/policy, /v1/leave-blackouts, POST /v1/leave-carry-over | HR, GM, IT, Mgr | built, both |  |
| 5.03 | Leave balances and entitlements | areas: time.balances, time.leave-balances; time/, engine/src/leave/balance.ts; API: GET /v1/employees/{id}/leave-balances, POST /v1/leave-adjustments, POST /v1/leave-requests/preview | HR, GM, Mgr | built, both |  |
| 5.04 | Record leave for someone (HR) | areas: time.leave-for; time/more/; API: POST /v1/leave-requests | HR | built, both |  |
| 5.05 | Leave encashment | areas: time.encash; time/more/ | HR, GM, Emp | built, in the demo | Engine validates encashLeaveDays inside the final settlement; no route or request flow for in-service encashment. |
| 5.06 | Leave liability (accrued leave owed) | areas: time.liability; time/more/ | HR, GM | built, in the demo |  |
| 5.07 | Comp-off days and leave grants | areas: time.comp-off, time.grants; time/finish/ | HR, GM | built, in the demo |  |
| 5.08 | Absences (sick, unpaid, proof of illness) record | areas: time.absences, me.absence; absence/ | HR, GM, Mgr, Emp | built, in the demo |  |
| 5.09 | Public holidays and Ramadan hours calendar | areas: setup.holidays, setup.public-holidays; setup/structure/, setup/rules/; API: GET/POST/PATCH /v1/time/holidays, /v1/time/special-periods | HR, GM, IT | built, both |  |
| 5.10 | Team calendar and availability / minimum cover | areas: time.cover, desk.cover, desk.dates, people.calendar; time/more/, desk/cover/; API: GET /v1/time/calendar, GET /v1/time/availability, PUT /v1/departments/{id}/staffing, GET /v1/time/flags | HR, GM, IT, Mgr, Emp + grants: compliance_officer, office_admin, pro_coordinator | built, both |  |
| 5.11 | Calendar feeds (ICS) of own leave and dates | areas: setup.calendar-feeds, me.calendar; setup/more/, packages/api/src/export/ics.ts; API: GET/POST /v1/me/calendar-feeds, GET /v1/calendar/{token} | HR, GM, IT, Mgr, Emp | built, both |  |
| 5.12 | Cover while away (decision cover) | areas: setup.cover, requests.cover; desk/cover/, people/more/ | HR, GM, Mgr | built, in the demo |  |

## 6. Attendance, shifts and timesheets (18)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 6.01 | Clock in and clock out (web, phone, kiosk) | areas: me.clock, time.phone, time.kiosk, time.today, ops.attendance, ops.team-today; clock/, time/more/; API: POST /v1/attendance/clock-in, /clock-out, GET /v1/attendance | HR, GM, IT, Mgr, Emp | built, both | Kiosk and phone screens are demo; no hardware device integration. |
| 6.02 | Attendance register, clock-in log and punches to match | areas: time.register, time.clock-log, time.punches, me.attendance, time.my-card; time/, clock/; API: GET /v1/attendance, PUT /v1/attendance/{id} | HR, GM, IT, Mgr, Emp | built, both |  |
| 6.03 | Attendance corrections (request and approve) | areas: time.corrections; time/more/, packages/api/src/time/corrections.ts; API: GET/POST /v1/attendance/correction-requests, approve, reject, cancel | HR, GM + grants: branch_manager | built, both |  |
| 6.04 | Geofence and work sites | areas: setup.devices; setup/structure/, packages/api/src/time/geofence.ts; API: GET/POST/PATCH /v1/time/work-sites | HR, GM, IT | built, both | Server checks the clock-in position against a work site. |
| 6.05 | Rosters (build, rotation, publish) | areas: time.roster, time.plan, ops.schedules, ops.my-schedule; time/Roster.tsx, shifts/; API: GET/PUT /v1/time/roster, POST /v1/time/roster/rotation, /publish | HR, GM, IT, Mgr, Emp | built, both |  |
| 6.06 | Shift definitions, branches and branch pay | areas: ops.shifts, ops.my-shifts, pay.branches, reports.branches; shifts/; API: GET/POST/PATCH /v1/time/shifts | HR, GM, Mgr, Emp | built, both | Branch pay and reports are demo only. |
| 6.07 | Shift swaps | areas: time.roster; packages/api/src/time/swaps.ts, tasks/; API: GET/POST /v1/time/swaps (+ approve/reject) | HR, GM, Mgr | built, both |  |
| 6.08 | Attendance against shifts | areas: time.against; time/ | HR, GM, Mgr | built, in the demo |  |
| 6.09 | Timesheets (prepare, submit, approve) | packages/api/src/time/timesheets.ts; API: GET/POST /v1/time/timesheets, GET /v1/time/timesheets/{id}, submit, overtime, approve, reject, reopen | API roles: owner, hr, manager, employee | built, API | No demo timesheet screen; the demo shows time as register and time card. |
| 6.10 | Time to pay inputs (hours to pay lines) | packages/api/src/time/pay-inputs.ts; API: GET /v1/time/pay-inputs | API roles: owner, hr | built, API |  |
| 6.11 | Overtime requests, approval and cost | areas: time.overtime, time.crew, reports.overtime; time/, engine/src/payroll/variable.ts; API: POST /v1/time/timesheets/{id}/overtime, GET /v1/time/pay-inputs | HR, GM, Mgr | built, both | Engine pays overtime uplift, night uplift and rest-day work. |
| 6.12 | Work-from-home consent, notices and activity summary | areas: time.wfh; packages/api/src/wfh/, packages/time-client/, time/more/; API: /v1/wfh/* (settings, notices, consent, pause, activity, location, summary, export) | HR, GM, IT | built, both | Desktop agent, hourly sampler, indicator and consent in packages/time-client; time.wfh is the HR summary. |
| 6.13 | Time clock consent and indicator bar | areas: me.clock; clock/Bars.tsx, packages/time-client | Mgr, Emp | built, in the demo |  |
| 6.14 | Roll-call (muster in an emergency) | areas: intel.roll-call, intel.my-roll-call; intel/ops/ | HR, GM, IT, Mgr, Emp | partly | Push, WhatsApp and SMS are connector seams, not connected (intel/ops/rollcall.ts); the prompt shows in the app only. |
| 6.15 | Calendar check (clashes) | areas: intel.clash; intel/ops/ | HR, GM, Mgr | built, in the demo |  |
| 6.16 | Fleet cars, fines, reminders | areas: fleet.vehicles, fleet.fines, fleet.reminders, fleet.report, fleet.mine; fleet/ | HR, GM, Mgr, Emp | built, in the demo | Listed here and under Assets; fines feed pay deductions in the demo. |
| 6.17 | Attendance devices (settings) | areas: setup.devices, setup.hours; setup/structure/; API: GET/PUT /v1/time/settings | HR, GM, IT | built, both |  |
| 6.18 | My week and My tasks | areas: desk.my-week, ops.my-tasks, ops.tasks; desk/week/, ops/; API: GET/POST/PATCH /v1/tasks (+comments, checklist) | HR, GM, IT, Mgr, Emp | built, both |  |

## 7. Payroll (25)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 7.01 | Monthly pay run: calculation, review, sign-off | areas: pay.run, pay.approve, pay.gate, pay.check; payrun/, packages/api/src/payroll/compute.ts, packages/engine/src/payroll/; API: POST /v1/pay-runs, GET /v1/pay-runs/{id}, /approve, /void, GET/PUT /v1/pay-run-chain, POST /v1/pay-runs/{id}/sign-off | HR, GM + grants: finance_officer | built, both | Demo numbers are built from the engine when the data package loads; the browser does not call the API. |
| 7.02 | Payslips (employee and HR view, PDF) | areas: me.payslips, pay.myslip, reports.summary; people/Payslip.tsx, packages/api/src/payroll/payslips.ts; API: GET /v1/me/payslips, GET /v1/payslips/{id}, GET /v1/pay-runs/{id}/payslips | HR, GM, Mgr, Emp | built, both |  |
| 7.03 | Past runs history | areas: pay.runs; pay/; API: GET /v1/pay-runs | HR, GM | built, both |  |
| 7.04 | Pay corrections after approval (account corrections) | areas: pay.corrections; pay/, packages/api/src/payroll/account-corrections.ts; API: POST/GET /v1/pay-runs/{id}/account-corrections, sign-off, decline | HR, GM | built, both |  |
| 7.05 | Salary revisions (raise, arrears) | areas: pay.revisions; pay/ | HR, GM | built, in the demo | Engine has a retro-pay case only via corrections; no revision route. |
| 7.06 | Bonus runs | areas: pay.bonus, desk.bonus; pay/variable/ | HR, GM | built, in the demo | Engine lists 'bonuses, commissions and benefits in kind: no input' as not computed (engine/src/payroll/not-computed.ts). |
| 7.07 | Sales commission and agent commission statements, clawbacks | areas: pay.commission, commissions.statements, commissions.clawbacks, commissions.report, commissions.settings, ip.holdback +1 more; commissions/, pay/commission/ | HR, GM, Emp (some areas flag-off in default tenant) | built, in the demo | commissions module is off in the default tenant; on in the insurer pack. Same engine note as bonuses. |
| 7.08 | Loans and advances (instalments from pay) | areas: pay.loans, reports.loans; pay/; API: POST /v1/pay-deductions (kind loan), cancel; run-load reads loan balances | HR, GM + grants: accountant, finance_officer | built, both |  |
| 7.09 | Deductions (fines, requests, recurring charges) | areas: pay.deductions, pay.fines, setup.deductions, ip.recurring; pay/, engine/src/payroll/deductions.ts; API: GET/POST /v1/pay-deductions, /cancel | HR, GM, IT + grants: accountant, finance_officer, fleet_manager | built, both |  |
| 7.10 | Traffic fines to decide | areas: pay.fines, fleet.fines; pay/ | HR, GM, Mgr + grants: accountant, finance_officer, fleet_manager | built, in the demo |  |
| 7.11 | Overtime, rest-day and night pay lines | areas: pay.run; engine/src/payroll/variable.ts | HR, GM | built, both | Computed in the engine from time pay inputs. |
| 7.12 | End of service gratuity | areas: setup.eos, pay.gratuity-provision, reports.gratuity-liability, pay.settlements; engine/src/gratuity.ts, setup/rules/; API: POST /v1/exits/{id}/settlement | HR, GM, IT + grants: finance_officer | built, both |  |
| 7.13 | Final settlement (notice, leave pay, gratuity) | areas: pay.settlements, pay.exit, people.end; engine/src/settlement.ts, packages/api/src/exits/settlement.ts; API: POST /v1/exits/{id}/settlement | HR, GM | built, both |  |
| 7.14 | Off-cycle and extra pay run | areas: pay.offcycle, otherpay.list; pay/ | HR, GM + grants: finance_officer | built, in the demo | Other payments (otherpay) has draft/send/sign/pay. API has only the monthly run route; no off-cycle route. |
| 7.15 | Pay groups and pay elements | areas: setup.paygroups, setup.payelements; pay/, setup/ | HR, GM, IT | built, in the demo |  |
| 7.16 | Pay calendar and salary-file settings | areas: setup.calendar, setup.wps, setup.exemptions; setup/rules/; API: PUT /v1/company/wps-route, GET /v1/payroll-policy | HR, GM, IT | built, both |  |
| 7.17 | Salary hold and release | areas: pay.hold; pay/ | HR, GM | built, in the demo |  |
| 7.18 | What-if on a pay run and labour-law what-if | areas: pay.what-if, intel.whatif; pay/, intel/workforce/ | HR, GM | built, in the demo |  |
| 7.19 | Pay-structure sandbox (try a structure change) | areas: pay.sandbox; pay/sandbox/ | HR, GM | built, in the demo |  |
| 7.20 | Compensation planning and slider (pay trade-off) | areas: people.comp-plan, ip.slider, ip.me-slider; reports/planning/, intel/pay/ | HR, GM, Emp | built, in the demo |  |
| 7.21 | Pay equity analysis | areas: intel.pay-equity; intel/workforce/ | HR, GM | built, in the demo |  |
| 7.22 | Share plans (equity) and bonus pool drafts | areas: desk.equity, desk.bonus; desk/equity/, desk/bonus/ | HR, GM | built, in the demo |  |
| 7.23 | Multi-entity payroll | none | n/a | not built | Named 'In plan (F31)' in docs/superpowers/specs/2026-11-25-combined-feature-list.md. No screen, route or engine code (searched multi-entity, legal entity, subsidiary). One company per tenant. |
| 7.24 | Multi-currency payroll | none | n/a | not built | Named 'In plan (F32)' in docs/superpowers/specs/2026-11-25-combined-feature-list.md. No code: AED only (searched currency, exchange rate). |
| 7.25 | Personal income tax, ILOE premium, GPSSA arrears | packages/engine/src/payroll/not-computed.ts | n/a | partly | Engine lists these on every payslip as not computed: income tax n/a, ILOE not computed (no primary source read), GPSSA unpaid-leave reduction and late additions not computed. |

## 8. UAE payments and WPS (13)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 8.01 | SIF (salary file) generation and validation | areas: pay.file, ip.wps, pay.advice; packages/wps/src, packages/api/src/payroll/sif.ts; API: POST /v1/pay-runs/{id}/sif, GET /v1/sif-files/{id}, /download | HR, GM | built, both | Routing-code table is banks only; SIF chain is signed. Demo downloads a demo file. |
| 8.02 | Salary file for banks (non-SIF bank file) | areas: pay.file; packages/api/src/payroll/sif-files.ts; API: POST /v1/pay-runs/{id}/salary-file, GET /v1/salary-files/{id}, /download | HR, GM | built, both |  |
| 8.03 | File check before pay (IBAN, routing, totals) | areas: ip.wps, pay.gate; packages/wps/src/validate*.ts | HR, GM | built, both | Validation runs in the wps package; used by the API and by the demo data package. |
| 8.04 | WPS route setting (required, excluded, unconfirmed) and late-file fines | areas: setup.wps; packages/engine/src/deadlines/, setup/rules/; API: PUT /v1/company/wps-route | HR, GM, IT | built, both |  |
| 8.05 | Record where the file went (portal, email, host-to-host, exchange house) and the bank result | areas: pay.run; payrun/flow/ | HR, GM | partly | The person records the route and pastes result lines (rf-submit, rf-result); nothing is sent to a bank or exchange house, and no status is fetched. |
| 8.06 | Bank connectivity (host-to-host, bank API) | none | n/a | not built | Host-to-host is only a label for where the person says a file went (payrun/flow/words.ts). No connector, no bank API code. |
| 8.07 | Exchange houses | payrun/flow/words.ts | n/a | partly | Only a label in the record-where-it-went step. |
| 8.08 | Salary cards | none | n/a | not built | Named in docs/superpowers/specs/2026-11-25-master-feature-list.md (UQ31, earned-wage access and salary cards). No code. |
| 8.09 | Payment status tracking | areas: pay.run; payrun/flow/ (release status, result lines) | HR, GM | partly | Person-entered result lines per employee; no automatic tracking. |
| 8.10 | Bank reconciliation (statement import, match, sign-off) | areas: pay.recon, reports.recon; recon/ | HR, GM + grants: accountant, finance_officer | built, in the demo | Statement import is simulated from demo files; no live bank feed (recon/LoadStep.tsx). Preparer and signer must differ. |
| 8.11 | Supplier payments (batches) | areas: payables.payments; payables/; API: GET/POST /v1/payables/payment-batches | HR, GM + grants: accountant, finance_officer | built, both |  |
| 8.12 | Other payments (non-payroll payouts) | areas: otherpay.list; otherpay/ | HR, GM + grants: finance_officer | built, in the demo |  |
| 8.13 | Payee account changes (change of bank details control) | areas: pay.run; packages/api/src/payroll/payee-account.ts, payables; API: POST /v1/payables/suppliers/{id}/bank-changes | HR, GM | built, both |  |

## 9. Expenses and travel (7)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 9.01 | Expense claims with receipts, categories and VAT (submit, approve, pay) | areas: pay.expenses, me.expenses; pay/, me/, packages/api/src/expenses/; API: /v1/expense-claims (create, edit, submit, cancel), /v1/receipts, /v1/expense-categories, /v1/approvals/* | HR, GM, Mgr, Emp + grants: accountant, finance_officer | built, both | API checks caps, duplicates, pricing and freezes (many tests). |
| 9.02 | Expense policy | packages/api/src/expenses/; API: GET/PUT /v1/expense-policy | API roles: owner, hr, manager, employee | built, API |  |
| 9.03 | Expense reports (summary, VAT register, aging, unpaid, payouts) | packages/api/src/expenses/; API: GET /v1/expense-reports/* | API roles: owner, hr | built, API | No matching report screen in the demo. |
| 9.04 | Approvals inbox and approval chains (generalised) | areas: requests.waiting; home/Approvals.tsx, packages/api/src/approvals/; API: GET /v1/approvals/inbox, approve, reject, return, GET/PUT /v1/approval-chains/{subjectType} | Mgr | built, both |  |
| 9.05 | Business travel and tickets | areas: people.travel, ip.travel, ip.me-travel; people/requests/, intel/pay/ | HR, GM, Emp | built, in the demo |  |
| 9.06 | Fuel card fills | areas: desk.fuel; desk/fuel/ | HR, GM | built, in the demo |  |
| 9.07 | Receipt capture | packages/api/src/receipts/; API: POST /v1/receipts, GET /v1/receipts/{id}, /content | API roles: owner, hr, manager, employee | built, API |  |

## 10. Benefits, insurance and allowances (8)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 10.01 | Health insurance cover and cards | areas: people.insurance; people/safety/Insurance.tsx | HR, GM + grants: office_admin, pro_coordinator | built, in the demo | Mark-card actions only; no insurer link. |
| 10.02 | ILOE unemployment insurance status | areas: people.iloe; people/safety/Iloe.tsx | HR, GM | partly | Read-only status per person; engine says ILOE is not computed (no primary source read); nothing sent to an authority. |
| 10.03 | Allowances as pay elements (housing, transport, etc.) | areas: setup.payelements; packages/engine/src/payroll/earnings.ts, pay/; API: PUT /v1/employees/{id}/pay-terms | HR, GM, IT | built, both |  |
| 10.04 | Pension (GPSSA) contributions for nationals | areas: people.pension; packages/engine/src/payroll/gpssa.ts | HR, GM | built, both | Computed in payroll for nationals; the late-payment and unpaid-leave rules are listed as not computed. |
| 10.05 | Housing and beds | areas: intel.housing; intel/ops/ | HR, GM | built, in the demo |  |
| 10.06 | Kit and uniform issue | areas: intel.ppe, intel.my-kit; intel/ops/ | HR, GM, Mgr, Emp | built, in the demo |  |
| 10.07 | Gratuity provision view | areas: pay.gratuity-provision; reports/cost/ | HR, GM + grants: finance_officer | built, in the demo |  |
| 10.08 | Benefits enrolment, flexible benefits | none | n/a | not built | docs/research/2026-11-29-uae-intelligence-rules.md section 10 covers benefits in kind and flexible credits as rules research. No screen or route. |

## 11. Recruitment and hiring (9)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 11.01 | Open positions and requisitions (approve, close) | areas: people.requisitions, people.hiring-requests, people.hiring-budget, requests.hire; people/moves/, people/hiring/; API: GET/POST /v1/requisitions, /decision, /close | HR, GM, Mgr | built, both |  |
| 11.02 | Candidate pipeline board and applications | areas: people.board, people.rec-board, people.recruiting; recruiting/; API: GET/POST /v1/candidates, /v1/applications, POST /v1/applications/{id}/stage | HR, GM, Mgr + grants: branch_manager, recruiter | built, both |  |
| 11.03 | Interviews and scorecards | areas: people.rec-interviews; recruiting/; API: POST /v1/applications/{id}/scorecards, /interviews, POST /v1/interviews/{id}/cancel | HR, GM, Mgr | built, both |  |
| 11.04 | Offers (draft, approve, respond, withdraw, hire) | areas: people.offers, people.rec-offers; recruiting/, people/moves/; API: POST/GET /v1/offers, /decision, /response, /withdraw, POST /v1/offers/{id}/hire | HR, GM | built, both |  |
| 11.05 | Advertised jobs (vacancies) | areas: people.vacancies; people/moves/ | HR, GM + grants: recruiter | partly | Internal list; posting to a job board is a seam, not built (recruiting/panels/ReqPanel.tsx). |
| 11.06 | Recruiting reports | areas: people.rec-reports; recruiting/ | HR, GM | built, in the demo |  |
| 11.07 | Referrals and agency placements | areas: people.referrals, requests.refer, desk.agency; people/referrals/, desk/agency/ | HR, GM, Mgr, Emp + grants: recruiter | built, in the demo |  |
| 11.08 | Job posting to boards and career page | recruiting/panels/ReqPanel.tsx | n/a | not built | Deferred in docs/superpowers/plans/2026-11-26-plan-8-hiring-exit.md (job posts and careers page; resume parsing and AI screening). ReqPanel.tsx calls it a seam, not built. |
| 11.09 | Applicant tracking resume parsing | none | n/a | not built | Deferred in plan 8 (resume parsing and AI screening). No code. |

## 12. Performance, goals and reviews (10)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 12.01 | Appraisal cycles, manager review, acknowledgement | areas: people.appraisals, me.appraisal, me.team-reviews; people/appraisal/ | HR, GM, Mgr, Emp | built, in the demo | 26 reducer actions; the heaviest demo module. |
| 12.02 | Calibration and sign-off of ratings | areas: people.calibration; people/appraisal/ | HR, GM | built, in the demo |  |
| 12.03 | Goals with check-ins | areas: people.goals; people/growth/; API: GET/POST/PATCH /v1/goals, POST /v1/goals/{id}/check-ins | HR, GM + grants: branch_manager | built, both |  |
| 12.04 | OKRs (company, department, personal, tree, dashboard, quarterly review) | areas: okr.company, okr.me, okr.checkins, okr.departments, okr.tree, okr.dashboard +3 more; okr/ | HR, GM, IT, Mgr, Emp | built, in the demo | Separate from /v1/goals; no OKR route. |
| 12.05 | Performance view | areas: people.performance; people/growth/ | HR, GM | built, in the demo |  |
| 12.06 | KPI library and my KPIs | areas: setup.kpis, me.kpis; setup/structure/, me/ | HR, GM, IT, Mgr, Emp | built, in the demo |  |
| 12.07 | 1-on-1 briefs | areas: intel.one-on-one, intel.my-one-on-ones; intel/ops/ | HR, GM, Mgr, Emp | built, in the demo |  |
| 12.08 | Warnings and disciplinary record | areas: people.warnings; people/papers/ | HR, GM | built, in the demo |  |
| 12.09 | Probation decisions | areas: people.probation; people/growth/ | HR, GM | built, in the demo |  |
| 12.10 | 360 feedback, nine-box, succession | none | n/a | not built | Plan 10 lists 360 peer reviews (item 2) and a succession-readiness view (item 13). No code; bus-factor and role-review prompts are the nearest. |

## 13. Learning and development (3)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 13.01 | Training courses and completion records | areas: people.training; people/talent/Training.tsx | HR, GM, Mgr + grants: compliance_officer | partly | Read-only records and counts per course; no course authoring or booking action (no dispatch in people/talent). |
| 13.02 | Skills register and gigs | areas: people.skills, intel.skills, intel.my-skills; people/talent/, intel/ops/ | HR, GM, Mgr, Emp | built, in the demo |  |
| 13.03 | Short trainings (safety) | areas: desk.safety, desk.my-safety; desk/safety/ | HR, GM, IT, Mgr, Emp | built, in the demo |  |

## 14. Engagement, surveys and recognition (7)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 14.01 | Engagement surveys (results with a minimum group size) | areas: people.surveys; people/talent/Surveys.tsx | HR, GM | partly | Shows the closed September survey and the scheduled December one; no survey builder or send action. |
| 14.02 | Weekly pulse | areas: intel.pulse, me.pulse; intel/people/ | HR, GM, Mgr, Emp | built, in the demo |  |
| 14.03 | Concerns line (speak up) | areas: intel.concerns, me.concern; intel/people/ | HR, GM, IT, Mgr, Emp + grants: auditor_readonly, compliance_officer | built, in the demo |  |
| 14.04 | Workforce ESG report | areas: intel.esg; intel/people/ | HR, GM | built, in the demo |  |
| 14.05 | Recognition and kudos | none | n/a | not built | Planned as item 11 in docs/superpowers/plans/2026-11-26-plan-10-performance-learning.md. No code; the 1-on-1 brief reads a 'recognition notes' list only. |
| 14.06 | eNPS and survey builder | none | n/a | not built | Plan 10 item 10 (pulse surveys and eNPS). Built: the closed-survey results view and a weekly pulse; no eNPS or survey builder. |
| 14.07 | Birthdays and work anniversaries on Home | home/board/tiles.ts | n/a | built, in the demo | One tile for the next anniversary; birthdays not verified. |

## 15. Communication (chat, announcements, intranet, video) (10)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 15.01 | Messages (chat threads, votes, read marks) | areas: me.messages; messages/ | HR, GM, IT, Mgr, Emp | built, in the demo | Five reducer actions: start, send, read, acknowledge, vote. |
| 15.02 | Messages in the Time word (ops.messages) | areas: ops.messages; nav/areas/operations.ts | no seat in the default tenant (module flag off) | not built | Registry status 'planned'; not reachable. |
| 15.03 | Announcements | areas: ops.announcements; messages/Announcement.tsx, ops/ | HR, GM, IT, Mgr, Emp | built, in the demo |  |
| 15.04 | Notifications (in-app, email, WhatsApp) and preferences | packages/api/src/channels/; API: GET /v1/me/notifications, notification-prefs, deliveries, templates; WhatsApp opt-in and verify; /v1/hooks/whatsapp | API roles: owner, hr, manager, employee | built, API | Channel adapters: Postmark email, Meta WhatsApp; fallback and quiet hours in code. |
| 15.05 | Decisions by message (approve by WhatsApp) and Teams/chat settings | areas: setup.whatsapp, setup.teams; setup/more/, setup/erp/; API: POST /v1/hooks/whatsapp | HR, GM, IT | partly | Settings pages with change log; 'nothing is connected in the demo'. Real WhatsApp hook exists on the API. |
| 15.06 | Email in (forward an email, it becomes an item) | areas: setup.email-in; setup/more/, packages/api/src/inbound/; API: /v1/inbound/* (settings, items, accept, dismiss), POST /v1/hooks/email/{provider} | HR, GM, IT | built, both |  |
| 15.07 | Intranet / company news pages | none | n/a | not built | Planned as N1 in docs/superpowers/plans/2026-11-26-plan-17-assistant-import-intranet.md. Not built: company guidelines (me.guidelines) and announcements (ops.announcements) are the nearest. |
| 15.08 | Video calls | none | n/a | not built | Planned in docs/superpowers/plans/2026-11-26-plan-14-meetings.md (meeting scheduling, SFU adapter, lobby, recorded consent, transcripts). No code in api or web. |
| 15.09 | Team chat channels, mentions, files, moderation | none | n/a | not built | Plan 17 C1 plans channels and moderation. The built Messages screen (me.messages) is direct threads with votes and acknowledgements on demo state only. |
| 15.10 | Meeting summaries and action items | none | n/a | not built | Plan 14 MT6 to MT8 (transcripts, quote-anchored summaries). No code. |

## 16. Helpdesk, requests and workflows (9)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 16.01 | HR help desk and staff requests | areas: people.helpdesk, people.staff-requests, requests.asks, me.ask; people/requests/ | HR, GM, IT, Mgr, Emp | built, in the demo |  |
| 16.02 | Request something (ask, templates, who signs) | areas: me.ask, setup.who-signs, setup.request-templates; asks/ | HR, GM, IT, Mgr, Emp | built, in the demo |  |
| 16.03 | Access or role requests | areas: requests.access, setup.access-requests, me.change-details; people/requests/ | HR, GM, IT, Mgr, Emp | built, in the demo |  |
| 16.04 | Change sign-off (who approves what) | areas: setup.splits, setup.sign-off, setup.rules; people/requests/; API: PUT /v1/approval-chains/{subjectType} | HR, GM, IT | built, both |  |
| 16.05 | Sign-off levels and separation of duties | areas: setup.separation, setup.sign-off; setup/access/ | HR, GM, IT | built, in the demo |  |
| 16.06 | Pay run sign-off chain (configurable steps, no repeat signer) | areas: pay.approve; payrun/flow/ChainSetting.tsx; API: GET/PUT /v1/pay-run-chain | HR, GM | built, both |  |
| 16.07 | Tasks with comments and checklists | areas: ops.tasks, ops.my-tasks; tasks/, ops/; API: /v1/tasks | HR, GM, IT, Mgr, Emp | built, both |  |
| 16.08 | Workflow builder (custom workflows) | none | n/a | not built | docs/research/2026-11-29-competitor-advantage-product.md sizes a workflow builder 'L'. Approval chains are a fixed ordered list of steps; there is no general builder. |
| 16.09 | Waiting on HR queue | areas: people.waiting-hr; people/papers/ | HR, GM | built, in the demo |  |

## 17. Assets and IT (8)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 17.01 | IT requests | areas: it.requests, it.report; it/ | HR, GM, IT | built, in the demo |  |
| 17.02 | IT stock | areas: it.stock; it/ | HR, GM, IT | built, in the demo |  |
| 17.03 | Equipment records (assigned assets) | areas: it.assets; it/ | HR, GM, IT + grants: finance_officer, fleet_manager, office_admin | built, in the demo |  |
| 17.04 | Company cars and fines | areas: fleet.vehicles; fleet/ | HR, GM, Mgr | built, in the demo |  |
| 17.05 | Access review (who can open what) | areas: desk.access, setup.review; desk/access/ | HR, GM, IT | built, in the demo |  |
| 17.06 | Outsourced vendors | areas: desk.vendors; desk/vendors/ | HR, GM | built, in the demo |  |
| 17.07 | Site crews and trades (labour) | areas: labour.crews, labour.papers, labour.trades, labour.report; labour/ | no seat in the default tenant (module flag off) | built, in the demo | labour module is off in the default tenant; on in the construction pack (mirsal). |
| 17.08 | IT dashboard | areas: reports.it-dashboard; reports/ | HR, GM, IT | built, in the demo |  |

## 18. Reports, analytics and dashboards (including custom reports and workflow builders) (20)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 18.01 | Report catalogue (all reports, blurbs, open by role) | areas: reports.all; reports/Catalogue.tsx, reports/catalogue.ts | HR, GM | built, in the demo |  |
| 18.02 | Payroll summary, cost by department, pay elements, salary file register, journal, sign-offs | areas: reports.summary, reports.departments, reports.elements, reports.files, reports.journal, reports.sign-offs; reports/screens/, reports/analysis/; API: GET /v1/ledger/reports/* (ledger side only) | HR, GM + grants: accountant, finance_officer | built, in the demo |  |
| 18.03 | Payroll trend, variance, forecast, cost and budget, employer cost | areas: reports.trend, reports.variance, reports.forecast, reports.cost-budget, reports.employer-cost; reports/, reports/planning/, reports/cost/ | HR, GM + grants: finance_officer | built, in the demo |  |
| 18.04 | Headcount and turnover, nationalities, leave and absence, overtime cost | areas: reports.headcount, reports.nationality, reports.leave, reports.overtime; reports/screens/ | HR, GM + grants: compliance_officer | built, in the demo |  |
| 18.05 | HR dashboard, executive dashboard, owner brief, board report | areas: reports.dashboard-hr, reports.dashboard-exec, reports.owner-brief, reports.board-pack; reports/dash/ | HR, GM + grants: chairman_readonly | built, in the demo | Executive dashboard and board pack are GM only. |
| 18.06 | Analysis builder (pick fields and group) | areas: reports.analysis; reports/analysis/Analysis.tsx | HR, GM | built, in the demo | A fixed-field builder over demo data; saved views via checks slice (view-save). |
| 18.07 | Report templates and saved views | areas: reports.templates; reports/checks/ | HR, GM | built, in the demo |  |
| 18.08 | Anomaly checks | areas: reports.anomalies, intel.fraud; reports/checks/ | HR, GM + grants: finance_officer | built, in the demo | Rule checks; 'Payroll checks' (intel.fraud) is behind the fraud module flag. |
| 18.09 | Error-remedy record and inspection pack | areas: reports.error-remedies, reports.inspection, setup.auditor; reports/inspection/ | HR, GM, IT + grants: auditor_readonly, compliance_officer | built, in the demo |  |
| 18.10 | Ask for a report in words (rule matching, no model) | areas: reports.ask; reports/ask/ | HR, GM | built, in the demo |  |
| 18.11 | CSV and PDF export of a report | reports/csv.ts, pdf/; API: GET /v1/expense-reports/* (csv), /v1/ledger/reports/{report}/document | API roles: owner, hr, manager, employee | built, both | Demo exports masked when amounts are hidden or the role is IT. |
| 18.12 | Ledger reports (trial balance, general ledger, P&L, balance sheet, cash, close checklist) | areas: ledger.trial; packages/api/src/ledger/reports/; API: GET /v1/ledger/reports/* | HR, GM + grants: accountant, finance_officer | built, both |  |
| 18.13 | Audit trail report | areas: reports.audit; reports/; API: GET /v1/audit-events, /verify | HR, GM, IT + grants: auditor_readonly, chairman_readonly, compliance_officer, finance_officer | built, both |  |
| 18.14 | Gratuity liability, loans, bank reconciliation reports | areas: reports.gratuity-liability, reports.loans, reports.recon; reports/cost/ | HR, GM + grants: accountant, finance_officer | built, in the demo |  |
| 18.15 | Liability ticker and compensation reports | areas: ip.liability; intel/pay/ | HR, GM + grants: finance_officer | built, in the demo |  |
| 18.16 | Decision log, approval speed, approval routing | areas: intel.decisions, intel.latency, intel.routing; intel/governance/ | HR, GM + grants: chairman_readonly, finance_officer | built, in the demo |  |
| 18.17 | Data room (shared evidence) | areas: intel.room; intel/people/ | HR, GM + grants: finance_officer | built, in the demo |  |
| 18.18 | Custom report builder with scheduling and sharing | none | n/a | not built | docs/superpowers/plans/2026-11-26-plan-11-owner-view-evidence.md F6 plans a report builder and scheduled exports. Built: the fixed-field Analysis builder and templates; not built: schedule, share, free builder. |
| 18.19 | Insights from social and website platforms (Instagram, X, TikTok, Google Analytics) | none | n/a | not built | Plan 15. No connector code found. |
| 18.20 | Verifiable payslip QR, evidence locker, compliance score | none | n/a | not built | Plan 11 F5, F9, F10. Not found in code (verifiable letters exist, payslip QR not found). |

## 19. Compliance and government (Emiratisation, MOHRE, GPSSA, labour card, visa and permits, PRO services) (17)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 19.01 | Emiratisation tracking and targets | areas: people.emiratisation; people/papers/, packages/engine/src/emiratisation/; API: GET /v1/emiratisation, PUT /v1/emiratisation/settings, PUT /v1/employees/{id}/emiratisation | HR, GM + grants: compliance_officer | built, both |  |
| 19.02 | Emiratisation optimiser | areas: intel.emiratisation; intel/workforce/ | HR, GM | built, in the demo |  |
| 19.03 | Visas and residence papers | areas: people.visas; people/papers/ | HR, GM + grants: office_admin, pro_coordinator | built, in the demo |  |
| 19.04 | PRO cases, quotes and sharing with the PRO | areas: people.pro-cases, setup.pro; pro/ | HR, GM + grants: office_admin, pro_coordinator | built, in the demo | 13 reducer actions: ask, quote, answer, share, decide, move. |
| 19.05 | Government letters and authority correspondence | areas: people.gov-letters; people/expiry/ | HR, GM + grants: office_admin, pro_coordinator | built, in the demo |  |
| 19.06 | Labour card, Emirates ID and passport expiry feeds | areas: people.expiring, people.doc-expiry, me.papers-expiring, people.compliance, people.calendar; people/expiry/, nav/areas/expiry.ts; API: GET /v1/document-alerts | HR, GM, IT, Mgr, Emp + grants: compliance_officer, office_admin, pro_coordinator | built, both |  |
| 19.07 | Wage Protection System (MOHRE) file rules, route and late fines | areas: setup.wps; packages/engine/src/deadlines/, packages/wps/; API: PUT /v1/company/wps-route | HR, GM, IT | built, both | The engine states no WPS applicability as lawful: three routes (required, excluded, unconfirmed) chosen by the tenant. |
| 19.08 | GPSSA pension contribution and late rules | packages/engine/src/payroll/gpssa.ts, rules/gpssa-pack.ts | n/a | partly | Contribution computed; unpaid-leave reduction and late-payment additions listed as not computed. No GPSSA filing or portal link. |
| 19.09 | Regulated-role licences and training register | areas: regroles.register; regulated-roles/ | no seat in the default tenant (module flag off) | built, in the demo | Module off by default; the insurer-only seats (agency_admin, claims_underwriting_staff) are data-only: no screen opens (nav/seats.ts). |
| 19.10 | Safety incidents and reports | areas: people.incidents, me.report-incident, reports.safety-incidents; people/safety/ | HR, GM, Mgr, Emp + grants: compliance_officer | built, in the demo |  |
| 19.11 | Labour-law what-if and law watch | areas: intel.whatif, intel.law; intel/workforce/, intel/governance/ | HR, GM | built, in the demo |  |
| 19.12 | Site passport and case binder | areas: intel.passport, intel.binder; intel/governance/ | HR, GM (some areas flag-off in default tenant) | built, in the demo | Passport is behind a module flag and off in the default tenant. |
| 19.13 | Policy acknowledgement | areas: people.policies; people/safety/Policies.tsx | HR, GM + grants: compliance_officer | built, both |  |
| 19.14 | Privacy, personal data register, retention | areas: setup.privacy; setup/privacy/ | HR, GM, IT | built, in the demo |  |
| 19.15 | Contractor signals | areas: intel.contractors; intel/ops/ | HR, GM | built, in the demo |  |
| 19.16 | Corporate tax and VAT 201 returns | packages/engine/src/tax/, packages/engine/src/vat/ | n/a | partly | Engine and tests only: VAT 201 boxes, corporate tax, employee-expense VAT, e-invoicing; no route and no screen. |
| 19.17 | Notice periods and employment calendar rules | packages/engine/src/employment/ | n/a | partly | Engine only (notice, probation, calendar); consumed through settlement and exit routes. |

## 20. Accounting and ERP integrations (10)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 20.01 | General ledger: journals, chart of accounts, trial balance, posting matrix, periods and close | areas: ledger.journals, ledger.chart, ledger.trial, ledger.matrix, ledger.periods, setup.gl +1 more; ledger/, packages/api/src/ledger/; API: /v1/ledger/* (journals, journal-drafts, post, periods, period-close-requests, integrity, anchor, posting, rules) | HR, GM, IT + grants: accountant, finance_officer | built, both | Ledger screens use the ledger slice with one log action; the server has the full posting engine with tamper anchor. |
| 20.02 | Month-end close (accrual, provisions, expense schedules, sign-off, book) | packages/api/src/ledger/month-end*.ts; API: /v1/ledger/month-end/*, /v1/ledger/provisions/*, /v1/ledger/expense-schedules | API roles: owner, hr, manager, employee | built, API | No demo month-end screen beyond Periods and close. |
| 20.03 | Supplier payables (suppliers, bills, bank-change verification, statement check) | areas: payables.suppliers, payables.bills, payables.statement; payables/; API: /v1/payables/suppliers, /bills, /bills/from-reading, /bills/from-xml, /payment-batches | HR, GM + grants: accountant, finance_officer | built, both |  |
| 20.04 | E-invoice import (XML) for supplier bills | packages/engine/src/ledger/einvoice-*.ts; API: POST /v1/payables/bills/from-xml | API roles: owner, hr, manager, employee | built, API | Reverse charge is flagged not built in payables words (f.REVERSE_CHARGE_NOT_BUILT). |
| 20.05 | ERP connection and general-ledger export settings | areas: setup.erp, setup.gl; setup/erp/; API: GL batch export target 'client-gl' in packages/api/src/ledger/gl-batch.ts | HR, GM, IT + grants: finance_officer | partly | Settings pages and a preview of what would be sent; 'nothing is connected in the demo'. No named ERP connector (searched Zoho, Xero, QuickBooks, Tally, SAP, Odoo: none). |
| 20.06 | Payroll journal posting to the ledger on approval | areas: reports.journal; packages/api/src/ledger/payroll-events.ts; API: POST /v1/pay-runs/{id}/approve | HR, GM + grants: accountant, finance_officer | built, both |  |
| 20.07 | Bank reconciliation statement | areas: reports.recon; recon/ | HR, GM + grants: accountant, finance_officer | built, in the demo |  |
| 20.08 | Accounting export to Zoho Books, QuickBooks, Xero, Wafeq | none | n/a | not built | Plan 16 F10 plans it; no connector code (searched by name). The GL batch export target is a generic 'client-gl'. |
| 20.09 | Purchase orders, goods receipts, three-way match | packages/engine/src/ledger/match.ts | n/a | partly | Engine matching code and contract schema exist (ledger-payables); no purchase-order screen or route. Plan 16 F2, F3. |
| 20.10 | Client invoices, projects and project budgets, corporate card partner | none | n/a | not built | Plan 16 F5, F7, F9. No code found by search. |

## 21. Security and admin (roles, SSO, audit) (15)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 21.01 | Users, invites and roles | areas: setup.users, setup.roles, setup.who; setup/access/Users.tsx; API: GET /v1/users, POST /v1/users/invite, PATCH /v1/users/{id} | HR, GM, IT | built, both |  |
| 21.02 | Seats: grants on a base role (finance officer, PRO coordinator, auditor, chairman and others) | areas: setup.who, intel.gov-settings; nav/seats.ts | HR, GM, IT | built, in the demo | 12 grants; 10 are live seats and two (agency admin, claims and underwriting staff) are data-only. A grant never opens one person's pay. |
| 21.03 | Sign-in settings and SSO (OIDC) | areas: setup.signin; setup/access/Rules.tsx, packages/api/src/sso/; API: POST /v1/auth/sso/{provider}/start, /callback; GET/PUT /v1/sso-settings, domain verify, link/unlink | HR, GM, IT | built, both | API implements an OIDC flow; the demo page shows settings. |
| 21.04 | MFA enrol, confirm and step-up for sensitive routes | areas: intel.stepup; packages/api/src/auth/; API: POST /v1/auth/mfa/enrol, /confirm, /step-up; 45 routes need MFA | HR, GM | built, both | Step-up approval page uses a simulated phone code in the demo. |
| 21.05 | Audit trail (append-only, hash-chained, verify) | areas: reports.audit; audit/, packages/api/src/audit/; API: GET /v1/audit-events, GET /v1/audit-events/verify | HR, GM, IT + grants: auditor_readonly, chairman_readonly, compliance_officer, finance_officer | built, both |  |
| 21.06 | API keys and webhooks | areas: setup.keys, setup.hooks; setup/access/Connections.tsx, packages/api/src/apikeys/, webhooks/; API: /v1/api-keys, /v1/webhook-endpoints, deliveries, redeliver, openapi, developer guide | HR, GM, IT | built, both |  |
| 21.07 | Access review (periodic) | areas: setup.review; setup/access/Review.tsx | HR, GM, IT | built, in the demo |  |
| 21.08 | Auditor access (time-boxed, read-only) | areas: setup.auditor; setup/auditor/ | HR, GM, IT | built, in the demo |  |
| 21.09 | Data location and residency setting | areas: setup.location; setup/access/; API: GET /v1/tenant/config | HR, GM, IT | partly | Settings page; stated choice, no regional deployment code seen. |
| 21.10 | Privacy settings, data requests and retention run | areas: setup.privacy, setup.privacy-requests, setup.privacy-run, setup.privacy-register; setup/privacy/ | HR, GM, IT | built, in the demo |  |
| 21.11 | Rule packs, rules and sources, rule-change preview | areas: setup.rule-packs, setup.rule-change; setup/rules/, packages/tenant/; API: GET /v1/tenant/config, /full, /versions | HR, GM, IT | built, both |  |
| 21.12 | Tenant config versions and signed packs | packages/tenant/, packages/api/src/tenant/; API: GET /v1/tenant/config, /full, /versions, /versions/{version} | API roles: owner, hr, manager, employee | built, API |  |
| 21.13 | Hide amounts, mask money for IT, masked exports | ui/Money.tsx, docread/mask.ts | n/a | built, in the demo |  |
| 21.14 | Long-session notice and session reminder | session/ | n/a | built, in the demo |  |
| 21.15 | Monitoring and glossary guards (build-time) | packages/monitor, packages/glossary | n/a | built, in the demo | Not a user feature; guards the vocabulary and browser errors. |

## 22. AI features (7)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 22.01 | AI model calls (generation, summarisation, assistants) | none | n/a | not built | No model call anywhere in web or packages (searched anthropic, openai, llm, gpt, embedding with word boundaries). Not named in a menu as a product claim. |
| 22.02 | Rule-based report finder (reports.ask) | areas: reports.ask; reports/ask/ | HR, GM | built, in the demo | Not AI: phrase table and filters. |
| 22.03 | Rule-based screen finder, request paste, leave-or-letter trees, policy answers | areas: desk.concierge, desk.paste, desk.trees, me.policies; desk/concierge/, desk/paste/, me/policies/ | HR, GM, IT, Mgr, Emp | built, in the demo | Not AI: text rules. |
| 22.04 | Document reading (text-layer PDF reader, field and money checks) | areas: people.docread; docread/; API: POST /v1/payables/bills/from-reading | HR, GM, IT, Mgr, Emp | partly | Not OCR or a model; reads text already in a PDF. |
| 22.05 | Voice note capture | intel/people/VoiceNote.tsx | n/a | built, in the demo | Voice seam: the demo keeps only name, size and length, the audio is dropped on save; no transcription. |
| 22.06 | Anomaly and fraud checks | areas: reports.anomalies; reports/checks/ | HR, GM | built, in the demo | Rules, not learning. |
| 22.07 | AI assistant (governed, proposals into the approval queue, policy Q&A with citations) | none | n/a | not built | Planned as A1 to A5 in docs/superpowers/plans/2026-11-26-plan-17-assistant-import-intranet.md. No model port or call in code. |

## 23. Other (7)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 23.01 | Home with approvals inbox, what needs doing and pay run hero | home/; API: GET /v1/approvals/inbox | API roles: owner, hr, manager, employee | built, both |  |
| 23.02 | Command palette search (every area, role-filtered) | shell/CommandPalette.tsx | n/a | built, in the demo |  |
| 23.03 | Arabic and English with right-to-left layout | i18n/ | n/a | built, in the demo | Arabic is authored by Claude and flagged NEEDS NATIVE REVIEW (DEMO_AR_REVIEWED is false). |
| 23.04 | Light and dark, density, phone layout | theme/, prefs/ | n/a | built, in the demo |  |
| 23.05 | Welcome film (three.js opening) | welcome/ | n/a | built, in the demo |  |
| 23.06 | Offline single-file demo build | apps/web/scripts/build-offline.mjs | n/a | built, in the demo |  |
| 23.07 | Mobile app (native) | none | n/a | not built | Named 'native app F30' in docs/superpowers/specs/2026-11-25-combined-feature-list.md. None built; the web demo has phone layouts and a phone clock page. |

## 24. Extras beyond the taxonomy (17)

| # | Feature | Where | Who | State | Note |
|---|---|---|---|---|---|
| 24.01 | 'Why this number': click a figure to see the rule, inputs and source status (official, secondary, convention, unsourced) | components/explain/, packages/engine/src/explain, trace.ts | n/a | built, in the demo | Engine builds a trace per figure and a CLI explain; the web draws it with a PDF export. No API route returns the trace (not verified in routes: none named explain). |
| 24.02 | Not-computed disclosure on every payslip (what the engine did not calculate) | packages/engine/src/payroll/not-computed.ts | n/a | built, both |  |
| 24.03 | Two-person controls: pay-run chain with no repeat signer, account corrections signed by the owner with MFA, supplier bank changes verified, reconciliation preparer is not the signer, ledger rule and period-close sign-off | areas: pay.approve, intel.stepup, pay.recon; payrun/flow/, packages/api/src/payroll/chain.ts, ledger/, payables/, recon/; API: POST /v1/pay-runs/{id}/sign-off, /v1/account-corrections/{id}/sign-off, /v1/ledger/rules/{ruleId}/{version}/sign-off, /v1/ledger/period-close-requests | HR, GM + grants: accountant, finance_officer | built, both | Chain steps are enforced by a database key and trigger as well as code (payroll/chain.ts header). |
| 24.04 | Seats: base roles plus named grants with separation-of-duties exclusions and read-only chairman board | areas: reports.board-pack; nav/seats.ts, shell/CompanyStatus.tsx | GM + grants: chairman_readonly | built, in the demo |  |
| 24.05 | Tenant packs and sectors (bank, insurer, SME/construction) switching modules, vocabulary and rule values | areas: intel.settings, intel.culture-settings, intel.ops-settings, ip.settings; packages/tenant/, apps/web/src/tenant/; API: GET /v1/tenant/config, /full, /versions | HR, GM | built, both | Four sample packs: El Nilein Bank, Zarqan Demo Bank, Najma Demo Insurance, Mirsal Demo Contracting. Per-company module switches in intel settings. |
| 24.06 | Hide amounts as one gesture (screens, PDFs, exports, document reading) | ui/Money.tsx, ui/DownloadData.tsx, docread/mask.ts | n/a | built, in the demo |  |
| 24.07 | Undo on actions (every demo action has an undo that writes an audit entry) | kernel/define.ts, per-module slices | n/a | built, in the demo |  |
| 24.08 | Tamper-evident audit trail with a tamper demonstration and a verify check | audit/, packages/api/src/audit/; API: GET /v1/audit-events/verify | API roles: owner, hr | built, both |  |
| 24.09 | Ledger tamper anchor and integrity check | packages/api/src/ledger/anchor.ts, integrity.ts; API: GET /v1/ledger/integrity, POST /v1/ledger/anchor | API roles: owner, hr, manager, employee | built, API |  |
| 24.10 | Rules and sources page: each rule with its source and status | areas: setup.rule-packs; setup/rules/ | HR, GM, IT | built, in the demo |  |
| 24.11 | Idempotent pay run create and freeze of expense claims | packages/api/src/payroll/pay-runs.ts; API: POST /v1/pay-runs | API roles: owner, hr | built, API | Tests: pay-run-idempotency, expense-freeze. |
| 24.12 | Staff leave and roster flags (staffing minimum) computed on the server | packages/api/src/time/flags.ts; API: GET /v1/time/flags | API roles: owner, hr, manager, employee | built, API |  |
| 24.13 | Developer guide and OpenAPI served by the API | packages/contract/src/developer-guide.ts; API: GET /v1/openapi.json, GET /v1/developer/guide | API roles: see routes | built, API |  |
| 24.14 | Decisions by phone: approve from WhatsApp or email with opt-in | areas: setup.whatsapp; packages/api/src/whatsapp/; API: POST /v1/me/channels/whatsapp/opt-in, /verify, /withdraw | HR, GM, IT | built, both |  |
| 24.15 | Employee desktop agent for work-from-home evidence with consent, pause and retention | packages/time-client/; API: /v1/wfh/* | API roles: owner, hr, manager, employee | built, API |  |
| 24.16 | Command and guided desks: first weeks, week view, cover while away, check dates | areas: desk.my-week, desk.cover, desk.dates; desk/ | HR, GM, IT, Mgr, Emp | built, in the demo |  |
| 24.17 | Welcome film and offline single-file demo | welcome/, scripts/build-offline.mjs | n/a | built, in the demo |  |

## Searched, nothing found (not counted)

These taxonomy items were searched for and no menu, route or doc names them as planned. They are not rows above. Use them as 'we have no trace' when joining to competitor lists.

- Direct payment from payroll: No bank or payment-initiation code; payroll ends at the file. Only a research note (docs/research/2026-11-25-competitor-analysis.md) found no evidence of it. (heading: UAE payments and WPS)
- Learning content library / online courses: Searched course content/LMS: no trace. (heading: Learning and development)
- MOHRE portal filing, labour card issue, work permit transactions: No portal integration. PRO cases are the company's record of the work done by a PRO. (heading: Compliance and government)

## Appendix A: every navigation area and the feature row that covers it

| Area id | Label | Section | Seats | Feature row |
|---|---|---|---|---|
| people.everyone | Everyone | people | HR, GM, IT | 1.01, 1.05 |
| people.expiring | Documents expiring | people | HR, GM | 3.03, 19.06 |
| time.requests | Leave requests | time | HR, GM, IT, Mgr, Emp | 5.01 |
| pay.run | Pay run | pay | HR, GM | 7.01, 7.11, 8.05, 8.09, 8.13 |
| pay.approve | Sign-off | pay | HR, GM | 7.01, 16.06, 24.03 |
| pay.file | Salary file | pay | HR, GM | 8.01, 8.02 |
| pay.myslip | My payslip | pay | Mgr, Emp | 7.02 |
| reports.summary | Payroll summary | reports | HR, GM | 7.02, 18.02 |
| reports.departments | Cost by department | reports | HR, GM | 18.02 |
| reports.files | Salary file register | reports | HR, GM | 18.02 |
| reports.nationality | Nationalities | reports | HR, GM | 18.04 |
| reports.documents | Document expiry | reports | HR, GM | 3.03 |
| people.overview | Overview | people | HR, GM | 1.13 |
| people.positions | Positions | people | HR, GM | 2.02 |
| people.sites | Sites | people | HR, GM | 2.03 |
| people.centres | Cost centres | people | HR, GM | 1.13 |
| people.appraisals | Appraisals | people | HR, GM | 12.01 |
| people.goals | Goals | people | HR, GM | 12.03 |
| people.performance | Performance | people | HR, GM | 12.05 |
| people.probation | Probation | people | HR, GM | 1.08, 12.09 |
| people.org | Org chart | people | HR, GM, IT, Mgr, Emp | 2.01 |
| people.grades | Company grades | people | HR, GM, IT, Mgr, Emp | 1.14 |
| setup.grades | Grades and levels | setup | HR, GM, IT | 1.14 |
| me.org | My reporting line | me | Mgr, Emp | 1.02, 1.17 |
| me.grades | Company grades | me | Mgr, Emp | 1.14 |
| me.guidelines | Company guidelines | me | Mgr, Emp | 3.12 |
| people.requisitions | Open positions | people | HR, GM | 11.01 |
| people.board | Candidates | people | HR, GM | 11.02 |
| people.offers | Offers | people | HR, GM | 11.04 |
| people.vacancies | Advertised jobs | people | HR, GM | 11.05 |
| people.joiners | Joiners | people | HR, GM | 4.01 |
| people.leavers | Leavers | people | HR, GM | 4.05 |
| people.transfers | Transfers | people | HR, GM | 4.10 |
| people.end | Resignations | people | HR, GM | 4.05, 7.13 |
| people.staff-requests | Staff requests | people | HR, GM | 16.01 |
| people.letters | Letters | people | HR, GM | 3.04 |
| people.visas | Visas | people | HR, GM | 19.03 |
| people.warnings | Warnings | people | HR, GM | 12.08 |
| people.compliance | Checks and dates | people | HR, GM | 19.06 |
| people.calendar | Due dates | people | HR, GM | 5.10, 19.06 |
| people.emiratisation | Emiratisation | people | HR, GM | 19.01 |
| people.pension | Pension | people | HR, GM | 1.15, 10.04 |
| people.skills | Skills | people | HR, GM | 13.02 |
| people.training | Training and learning | people | HR, GM, Mgr | 13.01 |
| people.surveys | Engagement surveys | people | HR, GM | 14.01 |
| people.insurance | Health insurance | people | HR, GM | 10.01 |
| people.incidents | Safety incidents | people | HR, GM | 19.10 |
| people.iloe | ILOE insurance | people | HR, GM | 10.02 |
| people.policies | Policies | people | HR, GM | 3.12, 19.13 |
| reports.safety-incidents | Safety incidents report | reports | HR, GM | 19.10 |
| ops.attendance | Attendance today | time | HR, GM, IT, Mgr | 6.01 |
| ops.team-today | Team today | time | HR, GM, Mgr | 6.01 |
| ops.tasks | Tasks | time | HR, GM, Mgr | 6.18, 16.07 |
| ops.my-tasks | My tasks | time | HR, GM, IT, Mgr, Emp | 6.18, 16.07 |
| ops.messages | Messages | time | planned | 15.02 |
| ops.announcements | Announcements | time | HR, GM, IT, Mgr, Emp | 15.03 |
| ops.schedules | Schedules | time | HR, GM, Mgr | 6.05 |
| ops.my-schedule | My schedule | time | HR, GM, IT, Mgr, Emp | 6.05 |
| time.balances | Leave balances | time | HR, GM, Mgr | 5.03 |
| time.today | Clock-ins today | time | HR, GM, IT, Mgr | 6.01 |
| time.register | Register | time | HR, GM, IT, Mgr | 6.02 |
| time.punches | Clock-ins to match | time | HR, GM | 6.02 |
| time.roster | Rosters | time | HR, GM, Mgr | 6.05, 6.07 |
| time.plan | Planning | time | HR, GM | 6.05 |
| time.against | Attendance vs shifts | time | HR, GM, Mgr | 6.08 |
| time.overtime | Overtime | time | HR, GM, Mgr | 6.11 |
| time.crew | Crew overtime | time | HR, GM, Mgr | 6.11 |
| pay.runs | Past runs | pay | HR, GM | 7.03 |
| pay.offcycle | Extra pay run | pay | HR, GM | 7.14 |
| pay.corrections | Pay corrections | pay | HR, GM | 7.04 |
| pay.revisions | Salary revisions | pay | HR, GM | 7.05 |
| pay.expenses | Expense claims | pay | HR, GM | 9.01 |
| pay.fines | Traffic fines | pay | HR, GM | 7.09, 7.10 |
| pay.deductions | Deductions | pay | HR, GM | 7.09 |
| pay.loans | Loans and advances | pay | HR, GM | 7.08 |
| pay.settlements | Final settlements | pay | HR, GM | 7.12, 7.13 |
| setup.paygroups | Pay groups | setup | HR, GM, IT | 7.15 |
| setup.payelements | Pay elements | setup | HR, GM, IT | 7.15, 10.03 |
| pay.gate | Checks before pay | pay | HR, GM | 7.01, 8.03 |
| pay.what-if | What-if | pay | HR, GM | 7.18 |
| pay.advice | Salary file list | pay | HR, GM | 8.01 |
| pay.hold | Salary hold | pay | HR, GM | 7.17 |
| reports.elements | Pay elements report | reports | HR, GM | 18.02 |
| reports.journal | Payroll journal | reports | HR, GM | 18.02, 20.01, 20.06 |
| reports.analysis | Analysis builder | reports | HR, GM | 18.06 |
| reports.sign-offs | Sign-off report | reports | HR, GM | 18.02 |
| setup.parallel | Compare old payroll | setup | HR, GM | 1.18 |
| setup.custom-fields | Custom fields | setup | HR, GM, IT | 1.11 |
| pay.bonus | Bonus runs | pay | HR, GM | 7.06 |
| pay.commission | Sales commission | pay | HR, GM | 7.07 |
| reports.all | All reports | reports | HR, GM | 18.01 |
| reports.trend | Payroll trend | reports | HR, GM | 18.03 |
| reports.variance | Variance | reports | HR, GM | 18.03 |
| reports.overtime | Overtime cost | reports | HR, GM | 6.11, 18.04 |
| reports.headcount | Headcount and turnover | reports | HR, GM | 18.04 |
| reports.leave | Leave and absence | reports | HR, GM | 18.04 |
| reports.dashboard-hr | HR dashboard | reports | HR, GM | 18.05 |
| reports.dashboard-exec | Executive dashboard | reports | GM | 18.05 |
| reports.audit | Audit trail | reports | HR, GM, IT | 18.13, 21.05 |
| reports.ask | Ask for reports | reports | HR, GM | 18.10, 22.02 |
| pay.gratuity-provision | Gratuity provision | pay | HR, GM | 7.12, 10.07 |
| reports.gratuity-liability | Gratuity liability | reports | HR, GM | 7.12, 18.14 |
| reports.employer-cost | Employer cost | reports | HR, GM | 18.03 |
| setup.rule-packs | Rules and sources | setup | HR, GM, IT | 21.11, 24.10 |
| setup.leave | Leave policies | setup | HR, GM, IT | 5.02 |
| setup.hours | Working hours | setup | HR, GM, IT | 6.17 |
| setup.holidays | Holidays and Ramadan | setup | HR, GM, IT | 5.09 |
| setup.eos | End-of-service rules | setup | HR, GM, IT | 7.12 |
| setup.deductions | Deduction rules | setup | HR, GM, IT | 7.09 |
| setup.calendar | Pay calendar | setup | HR, GM, IT | 7.16 |
| setup.wps | Salary file settings | setup | HR, GM, IT | 7.16, 8.04, 19.07 |
| setup.company | Company details | setup | HR, GM, IT | 1.12 |
| setup.users | Users and roles | setup | HR, GM, IT | 21.01 |
| setup.roles | Roles | setup | HR, GM, IT | 21.01 |
| setup.who | Permissions | setup | HR, GM, IT | 21.01, 21.02 |
| setup.rules | Sign-off rules | setup | HR, GM, IT | 16.04 |
| setup.separation | Duties kept apart | setup | HR, GM, IT | 16.05 |
| setup.signin | Sign-in | setup | HR, GM, IT | 21.03 |
| setup.review | Access review | setup | HR, GM, IT | 4.08, 17.05, 21.07 |
| setup.keys | API keys | setup | HR, GM, IT | 21.06 |
| setup.hooks | Webhooks | setup | HR, GM, IT | 21.06 |
| setup.import | Data import | setup | HR, GM, IT | 1.18 |
| setup.location | Data location | setup | HR, GM, IT | 21.09 |
| setup.jobs | Jobs and grades | setup | HR, GM, IT | 1.14 |
| setup.documents | Document types | setup | HR, GM, IT | 3.04 |
| setup.letters | Letter templates | setup | HR, GM, IT | 3.04, 3.06 |
| setup.checklists | Checklist templates | setup | HR, GM, IT | 4.02 |
| setup.kpis | KPI library | setup | HR, GM, IT | 12.06 |
| setup.sign-off | Sign-off levels | setup | HR, GM, IT | 16.04, 16.05 |
| setup.exemptions | Pay exclusions | setup | HR, GM, IT | 7.16 |
| setup.devices | Attendance devices | setup | HR, GM, IT | 6.04, 6.17 |
| setup.public-holidays | Holiday calendar | setup | HR, GM, IT | 5.09 |
| setup.privacy | Privacy and retention | setup | HR, GM, IT | 3.13, 19.14, 21.10 |
| setup.privacy-register | Personal data kept | setup | HR, GM, IT | 3.13, 21.10 |
| setup.privacy-requests | Data requests | setup | HR, GM, IT | 3.13, 21.10 |
| setup.privacy-run | Retention run | setup | HR, GM, IT | 3.13, 21.10 |
| pay.prior | Pay before joining | pay | HR, GM | 4.11 |
| pay.exit | People leaving | pay | HR, GM | 7.13 |
| reports.owner-brief | Owner brief | reports | HR, GM | 18.05 |
| reports.board-pack | Board report | reports | GM | 18.05, 24.04 |
| reports.loans | Loans report | reports | HR, GM | 7.08, 18.14 |
| reports.it-dashboard | IT dashboard | reports | HR, GM, IT | 17.08 |
| setup.whatsapp | Decisions by message | setup | HR, GM, IT | 15.05, 24.14 |
| setup.calendar-feeds | Calendar feeds | setup | HR, GM, IT | 5.11 |
| setup.email-in | Email in | setup | HR, GM, IT | 15.06 |
| me.payslips | My payslips | me | Mgr, Emp | 7.02 |
| me.documents | My documents | me | Mgr, Emp | 1.16 |
| me.leave | My leave | me | Mgr, Emp | 5.01 |
| me.profile | My profile | me | Mgr, Emp | 1.02 |
| requests.waiting | Waiting for you | requests | Mgr | 5.01, 9.04 |
| requests.mine | My requests | requests | Mgr, Emp | 5.01 |
| people.profile-changes | Profile changes | people | HR, GM | 1.07 |
| people.travel | Travel and tickets | people | HR, GM | 9.05 |
| people.helpdesk | HR help desk | people | HR, GM | 16.01 |
| setup.access-requests | Access requests | setup | HR, GM, IT | 16.03 |
| setup.splits | Change sign-off | setup | HR, GM, IT | 16.04 |
| setup.help | Help | setup | HR, GM, IT | 1.16 |
| me.change-details | Change my details | me | Mgr, Emp | 1.07, 16.03 |
| me.calendar | My calendar | me | Mgr, Emp | 1.16, 5.11 |
| me.help | Help | me | Mgr, Emp | 1.16 |
| requests.asks | Requests and letters | requests | Mgr, Emp | 16.01 |
| requests.access | Access or role | requests | Mgr, Emp | 16.03 |
| people.exit | Exit interviews | people | HR, GM | 4.05, 4.07 |
| people.signatures | E-signatures | people | HR, GM, IT | 3.08 |
| people.documents | Document library | people | HR, GM, IT | 3.01, 3.02 |
| time.leave-for | Record leave | time | HR | 5.04 |
| time.encash | Leave encashment | time | HR, GM, Emp | 5.05 |
| time.liability | Leave liability | time | HR, GM | 5.06 |
| time.corrections | Attendance corrections | time | HR, GM | 6.03 |
| time.phone | Phone clock-in | time | HR, GM, IT | 6.01 |
| time.wfh | Work from home | time | HR, GM, IT | 6.12 |
| time.kiosk | Kiosk check-in | time | HR, IT | 6.01 |
| time.cover | Minimum on shift | time | HR, GM | 5.10 |
| people.comp-plan | Compensation planning | people | HR, GM | 7.20 |
| people.workforce-plan | Workforce planning | people | HR, GM | 2.06 |
| reports.cost-budget | Cost and budget | reports | HR, GM | 18.03 |
| reports.forecast | Payroll forecast | reports | HR, GM | 18.03 |
| people.new-employee | New employee | people | HR, GM | 1.03 |
| setup.cover | Decision cover | setup | HR, GM | 5.12 |
| requests.cover | My cover | requests | Mgr | 5.12 |
| me.expenses | My expenses | me | Mgr, Emp | 9.01 |
| time.my-card | My time card | time | HR, GM, Mgr, Emp | 6.02 |
| me.kpis | My KPIs | me | Mgr, Emp | 12.06 |
| me.team-reviews | Team reviews | me | Mgr | 12.01 |
| setup.erp | ERP connection | setup | HR, GM, IT | 20.05 |
| setup.gl | General ledger | setup | HR, GM, IT | 20.01, 20.05 |
| setup.teams | Chat messages | setup | HR, GM, IT | 15.05 |
| people.letter-codes | Verifiable letters | people | HR, GM | 3.05 |
| people.letter-check | Check a letter | people | HR, GM, IT, Mgr, Emp | 3.05 |
| people.doc-intake | Document intake | people | HR, GM | 3.02 |
| people.doc-expiry | Expiry list | people | HR, GM | 3.03, 19.06 |
| people.signing-profiles | Signing profiles | people | HR, GM, IT | 3.08 |
| people.signing-links | Signing links | people | HR, GM, IT | 3.08 |
| people.signing-link | Send to sign | people | HR, GM, IT, Mgr, Emp | 3.08 |
| me.sign | Documents to sign | me | Mgr, Emp | 3.08, 3.14 |
| me.policies | Policy answers | me | HR, GM, IT, Mgr, Emp | 3.12, 22.03 |
| me.messages | Messages | me | HR, GM, IT, Mgr, Emp | 15.01 |
| setup.rule-change | Rule change preview | setup | HR, GM, IT | 21.11 |
| pay.sandbox | Pay-structure sandbox | pay | HR, GM | 7.19 |
| people.referrals | Referrals and agencies | people | HR, GM | 11.07 |
| setup.auditor | Auditor access | setup | HR, GM, IT | 18.09, 21.08 |
| reports.inspection | Inspection pack | reports | HR, GM | 18.09 |
| reports.error-remedies | Error-remedy record | reports | HR, GM | 18.09 |
| time.comp-off | Comp-off days | time | HR, GM | 5.07 |
| time.grants | Leave grants | time | HR, GM | 5.07 |
| me.report-incident | Report an incident | me | Mgr, Emp | 19.10 |
| reports.anomalies | Anomaly checks | reports | HR, GM | 18.08, 22.06 |
| reports.templates | Report templates | reports | HR, GM | 18.07 |
| people.hiring-budget | Hiring budget | people | HR, GM | 4.13, 11.01 |
| people.hiring-requests | Hiring requests | people | HR, GM | 4.13, 11.01 |
| requests.hire | Request a hire | requests | Mgr | 4.13, 11.01 |
| me.ask | Request something | me | HR, GM, IT, Mgr, Emp | 16.01, 16.02 |
| setup.who-signs | Who signs what | setup | HR, GM | 3.09, 16.02 |
| setup.request-templates | Request templates | setup | HR, GM | 3.09, 16.02 |
| people.gov-letters | Government letters | people | HR, GM | 3.11, 19.05 |
| people.waiting-hr | Waiting on HR | people | HR, GM | 3.11, 16.09 |
| me.papers-expiring | My papers | me | IT, Mgr, Emp | 3.03, 19.06 |
| pay.recon | Bank reconciliation | pay | HR, GM | 8.10, 24.03 |
| reports.recon | Bank reconciliation statement | reports | HR, GM | 8.10, 18.14, 20.07 |
| it.requests | IT requests | time | HR, GM, IT | 17.01 |
| it.stock | IT stock | time | HR, GM, IT | 17.02 |
| it.assets | Equipment records | time | HR, GM, IT | 17.03 |
| it.report | IT requests report | reports | HR, GM, IT | 17.01 |
| people.pro-cases | PRO cases | people | HR, GM | 19.04 |
| setup.pro | PRO | setup | HR, GM | 19.04 |
| me.appraisal | My appraisal | me | Mgr, Emp | 12.01 |
| people.calibration | Calibration and sign-off | people | HR, GM | 12.02 |
| ops.shifts | Shifts and branches | time | HR, GM, Mgr | 6.06 |
| ops.my-shifts | My shifts | time | HR, GM, Mgr, Emp | 6.06 |
| pay.branches | Branch pay | pay | HR, GM, Mgr | 6.06 |
| reports.branches | Branch reports | reports | HR, GM, Mgr | 6.06 |
| people.documents-all | Documents | people | HR, GM, IT | 3.01 |
| me.documents-all | All my documents | me | Mgr, Emp | 1.16, 3.01 |
| fleet.vehicles | Company cars | time | HR, GM, Mgr | 6.16, 17.04 |
| fleet.fines | Traffic fines | time | HR, GM, Mgr | 6.16, 7.10 |
| fleet.reminders | Fleet reminders | time | HR, GM | 6.16 |
| fleet.mine | Car and fines | me | Mgr, Emp | 6.16 |
| fleet.report | Fleet report | reports | HR, GM | 6.16 |
| people.recruiting | Recruiting | people | HR, GM, Mgr | 11.02 |
| people.rec-board | Pipeline board | people | HR, GM, Mgr | 11.02 |
| people.rec-interviews | Interviews | people | HR, GM, Mgr | 11.03 |
| people.rec-offers | Recruiting offers | people | HR, GM | 11.04 |
| people.rec-reports | Recruiting reports | people | HR, GM | 11.06 |
| requests.refer | Refer a candidate | requests | HR, GM, Mgr, Emp | 11.07 |
| okr.company | Objectives | time | HR, GM, IT, Mgr, Emp | 12.04 |
| okr.me | My OKRs | time | HR, GM, IT, Mgr, Emp | 12.04 |
| okr.checkins | Check-ins | time | HR, GM, IT, Mgr, Emp | 12.04 |
| okr.departments | Department objectives | time | HR, GM, Mgr, Emp | 12.04 |
| okr.tree | Alignment tree | time | HR, GM, IT, Mgr, Emp | 12.04 |
| okr.dashboard | OKR dashboard | time | HR, GM | 12.04 |
| okr.review | Quarterly review | time | HR, GM, Mgr | 12.04 |
| me.okr | My OKRs | me | Mgr, Emp | 12.04 |
| reports.okr | OKR report | reports | HR, GM, Mgr | 12.04 |
| me.clock | My clock | me | Mgr, Emp | 6.01, 6.13 |
| me.attendance | My attendance | me | Mgr, Emp | 6.02 |
| time.clock-log | Clock-in log | time | HR, GM, Mgr | 6.02 |
| people.docread | Documents read | people | HR, GM, IT, Mgr, Emp | 3.10, 22.04 |
| intel.whatif | Labour-law what-if | people | HR, GM | 7.18, 19.11 |
| intel.org-merge | Structure sandbox | people | HR | 2.04 |
| intel.org-merge-shared | Shared structure drafts | people | GM | 2.04 |
| intel.emiratisation | Emiratisation optimiser | reports | HR, GM | 19.02 |
| intel.pay-equity | Pay equity | reports | HR, GM | 7.21 |
| intel.settings | Workforce intelligence | setup | HR | 24.05 |
| intel.fraud | Payroll checks | people | HR, GM | 18.08 |
| intel.passport | Site passport | people | flag off | 19.12 |
| intel.binder | Case binder | people | HR, GM | 19.12 |
| intel.stepup | Step-up approval | pay | HR, GM | 21.04, 24.03 |
| intel.latency | Approval speed | reports | HR, GM | 18.16 |
| intel.routing | Approval routing | reports | HR, GM | 18.16 |
| intel.law | Law watch | reports | HR, GM | 19.11 |
| intel.gov-settings | Governance settings | reports | HR, GM | 21.02 |
| intel.exit | Regulated exits | people | HR, GM | 4.09 |
| intel.knowledge | Leaver knowledge | people | HR, GM, Mgr | 4.09 |
| intel.survey | Exit follow-up survey | people | HR, GM | 4.09 |
| intel.alumni | Alumni | people | HR | 4.09 |
| intel.decisions | Decision log | people | HR, GM | 18.16 |
| intel.retention | Retention prompts | people | HR | 4.12 |
| intel.pulse | Weekly pulse | people | HR, GM | 14.02 |
| intel.concerns | Concerns | people | HR, GM | 14.03 |
| intel.room | Data room | reports | HR, GM | 18.17 |
| intel.esg | Workforce ESG report | reports | HR, GM | 14.04 |
| intel.culture-settings | Culture modules | setup | HR, GM | 24.05 |
| me.pulse | Weekly pulse | me | Mgr, Emp | 14.02 |
| me.retention | Team conversations | me | Mgr | 4.12 |
| me.knowledge | Leaver knowledge | me | Mgr, Emp | 4.09 |
| me.concern | Raise a concern | me | HR, GM, IT, Mgr, Emp | 14.03 |
| intel.bus-factor | Bus-factor | people | HR, GM, Mgr | 2.07 |
| intel.skills | Skills and gigs | people | HR, GM, Mgr | 13.02 |
| intel.ramp | New-hire progress | people | HR, GM, Mgr | 4.03 |
| intel.one-on-one | 1-on-1 brief | people | HR, GM, Mgr | 12.07 |
| intel.role-creep | Role review prompts | people | HR, GM, Mgr | 2.08 |
| intel.contractors | Contractor signals | people | HR, GM | 19.15 |
| intel.clash | Calendar check | people | HR, GM, Mgr | 6.15 |
| intel.housing | Housing and beds | people | HR, GM | 10.05 |
| intel.ppe | Kit and uniform | people | HR, GM, Mgr | 10.06 |
| intel.roll-call | Roll-call | people | HR, GM, IT, Mgr | 6.14 |
| intel.my-skills | My skills | me | Mgr, Emp | 13.02 |
| intel.my-one-on-ones | My 1-on-1s | me | Mgr, Emp | 12.07 |
| intel.my-kit | My kit | me | Mgr, Emp | 10.06 |
| intel.my-roll-call | Roll-call | me | Mgr, Emp | 6.14 |
| intel.ops-settings | Insight and operations | setup | HR | 24.05 |
| ip.liability | Liability ticker | pay | HR, GM | 18.15 |
| ip.wps | File check | pay | HR, GM | 8.01, 8.03 |
| ip.recurring | Recurring charges | pay | HR, GM | 7.09 |
| ip.holdback | Commission hold-back | pay | HR, GM | 7.07 |
| ip.slider | Compensation slider | pay | HR, GM | 7.20 |
| ip.travel | Business travel | pay | HR, GM | 9.05 |
| ip.dependants | Dependants | people | HR, GM | 1.10 |
| ip.lattice | Career lattice | people | HR, GM, Mgr | 2.05 |
| ip.me-holdback | Held commission | me | Emp | 7.07 |
| ip.me-slider | Pay trade-off | me | Emp | 7.20 |
| ip.me-lattice | My career lattice | me | Emp | 2.05 |
| ip.me-family | My family | me | Emp | 1.10 |
| ip.me-travel | My business trips | me | Emp | 9.05 |
| ip.settings | Pay intelligence settings | setup | HR, GM | 24.05 |
| time.absences | Absences | time | HR, GM, Mgr | 5.08 |
| time.leave-balances | Leave entitlements | time | HR, GM, Mgr | 5.02, 5.03 |
| me.absence | My absences | me | Mgr, Emp | 5.08 |
| commissions.statements | Agent commission | pay | flag off | 7.07 |
| commissions.clawbacks | Cancelled policies | pay | flag off | 7.07 |
| commissions.settings | Commission settings | setup | flag off | 7.07 |
| commissions.report | Commission report | reports | flag off | 7.07 |
| desk.access | Access review | people | HR, GM, IT | 17.05 |
| desk.agency | Agency placements | people | HR, GM | 11.07 |
| desk.asof | Company by date | people | HR, GM | 1.19 |
| desk.bonus | Bonus pool drafts | pay | HR, GM | 7.06, 7.22 |
| desk.concierge | Find a screen | me | HR, GM, IT, Mgr, Emp | 1.20, 22.03 |
| desk.courier | Paper letters | people | HR, GM | 3.07 |
| desk.cover | Cover while away | time | HR, GM, Mgr | 5.10, 24.16 |
| desk.dates | Check dates | time | HR, GM, IT, Mgr, Emp | 5.10, 24.16 |
| desk.equity | Share plans | pay | HR, GM | 7.22 |
| desk.fuel | Fuel card fills | people | HR, GM | 9.06 |
| desk.landing | First weeks | people | HR, GM, Mgr | 4.03 |
| desk.my-landing | My first weeks | me | Mgr, Emp | 4.03 |
| desk.paste | Paste a request | me | HR, GM, IT, Mgr, Emp | 1.20, 22.03 |
| desk.safety | Short trainings | people | HR, GM, IT | 4.04, 13.03 |
| desk.my-safety | My short trainings | me | Mgr, Emp | 4.04, 13.03 |
| desk.table | Staff table | people | HR, GM | 1.01 |
| desk.trees | Leave or letter? | me | HR, GM, IT, Mgr, Emp | 1.20, 22.03 |
| desk.vendors | Outsourced vendors | people | HR, GM | 17.06 |
| desk.my-week | My week | time | HR, GM, IT, Mgr, Emp | 6.18, 24.16 |
| labour.crews | Site crews | people | flag off | 17.07 |
| labour.papers | Crew papers | people | flag off | 17.07 |
| labour.trades | Trades | setup | flag off | 17.07 |
| labour.report | Crews report | reports | flag off | 17.07 |
| ledger.journals | Journals | reports | HR, GM | 20.01 |
| ledger.chart | Chart of accounts | reports | HR, GM | 20.01 |
| ledger.trial | Trial balance | reports | HR, GM | 18.12, 20.01 |
| ledger.matrix | Posting matrix | reports | HR, GM | 20.01 |
| ledger.periods | Periods and close | reports | HR, GM | 20.01 |
| otherpay.list | Other payments | pay | HR, GM | 7.14, 8.12 |
| payables.suppliers | Suppliers | pay | HR, GM | 20.03 |
| payables.bills | Supplier bills | pay | HR, GM | 20.03 |
| payables.payments | Supplier payments | pay | HR, GM | 8.11 |
| payables.statement | Supplier statement check | pay | HR, GM | 20.03 |
| pay.check | Finance check | pay | HR, GM | 7.01 |
| regroles.register | Regulated roles | people | flag off | 1.21, 19.09 |
| regroles.list | Regulated role list | setup | flag off | 1.21 |
| regroles.report | Roles report | reports | flag off | 1.21 |
| me.resign | Resignation | me | HR, GM, IT, Mgr, Emp | 4.05, 4.06 |

## Appendix B: API route groups (345 routes)

| First path word | Routes |
|---|---|
| /v1/ledger | 37 |
| /v1/time | 36 |
| /v1/employees | 17 |
| /v1/me | 16 |
| /v1/wfh | 15 |
| /v1/payables | 13 |
| /v1/pay-runs | 11 |
| /v1/attendance | 9 |
| /v1/exits | 9 |
| /v1/auth | 8 |
| /v1/library | 8 |
| /v1/inbound | 8 |
| /v1/offers | 7 |
| /v1/leave-requests | 6 |
| /v1/expense-claims | 6 |
| /v1/tasks | 6 |
| /v1/applications | 6 |
| /v1/letter-templates | 6 |
| /v1/letters | 6 |
| /v1/leave-types | 5 |
| /v1/expense-reports | 5 |
| /v1/requisitions | 5 |
| /v1/goals | 5 |
| /v1/webhook-endpoints | 5 |
| /v1/api-keys | 5 |
| /v1/users | 4 |
| /v1/departments | 4 |
| /v1/approvals | 4 |
| /v1/employee-documents | 4 |
| /v1/tenant | 4 |
| /v1/sso-settings | 4 |
| /v1/company | 3 |
| /v1/receipts | 3 |
| /v1/expense-categories | 3 |
| /v1/leave-blackouts | 3 |
| /v1/pay-deductions | 3 |
| /v1/hooks | 3 |
| /v1/sif-files | 2 |
| /v1/salary-files | 2 |
| /v1/audit-events | 2 |
| /v1/approval-chains | 2 |
| /v1/expense-policy | 2 |
| /v1/candidates | 2 |
| /v1/checklist-templates | 2 |
| /v1/document-settings | 2 |
| /v1/emiratisation | 2 |
| /v1/account-corrections | 2 |
| /v1/payroll-policy | 2 |
| /v1/pay-run-chain | 2 |
| /v1/channel-settings | 2 |
| /v1/webhook-deliveries | 2 |
| /v1/signup | 1 |
| /v1/health | 1 |
| /v1/leave-adjustments | 1 |
| /v1/payslips | 1 |
| /v1/interviews | 1 |
| /v1/files | 1 |
| /v1/document-alerts | 1 |
| /v1/document-retention | 1 |
| /v1/letter-fields | 1 |
| /v1/leave-carry-over | 1 |
| /v1/notification-deliveries | 1 |
| /v1/notification-templates | 1 |
| /v1/calendar | 1 |
| /v1/openapi.json | 1 |
| /v1/developer | 1 |

## Appendix C: how this was made

A temporary vitest file (deleted, never committed) loaded the real kernel registry and wrote: every area (id, label, section, group, status, roles, flag, module, owning module), `areasFor(role)` for the five base roles, the grants per area from `nav/seats.ts`, each module's state slice action names, and `ROUTES` from `@payroll/contract`. Features were then written as data rows, and the counts above were computed by script from those rows so heading and state totals reconcile. Screens were opened for the Payroll, UAE payments, e-signature, recruiting, talent, safety, reconciliation, ERP-connection and AI-like pages; many other demo rows are judged from the module's reducer actions and file headers, not from reading every screen.
