# MubinFlow baseline: what exists today

Read-only inventory of the staging tree `/tmp/wt2` (branch `wave2`, head `11699e25`, LEDGER 24eb), 30 Nov 2026. Written for the module catalogue (LEDGER 24eb). Internal working document: not for customers; no compliance, certification or regulator-acceptance claim is made or implied.

## Sources read

- `apps/web/src/*/module.ts`: 106 files, each one `defineModule` with an `id` (ids equal the folder name). Only 34 carry a `title`; the rest are described from their header comment and sections.
- `apps/web/src/nav/areas/*.ts`: 65 files (64 area files plus index.ts), 288 navigation areas (listed in section 4).
- `packages/*`: 11 packages (section 5). `apps/mobile` (section 6).
- `docs/marketing/inventory/MASTER-FEATURES.md`: 389 rows (241 built-demo, 22 built-wired, 21 at handover, 88 committed for handover, 3 coming later, 5 excluded, 1 certification later, 8 open question; the file's own summary table).
- `LEDGER.md` sections 24cv to 24ea (committed builds and owner rulings).

## Status key and how it was assigned

- BUILT-WIRED: the web screens exist AND a matching server area exists in `packages/api/src` (people, payroll, leave, time, hiring, ledger, payables, crm, documents, letters, exits, goals, tasks, expenses, calendar-sync, wfh, approvals, audit, messaging-channel, emiratisation). Judged by folder match, not by running the server.
- BUILT-DEMO: web screens, state and tests against the demo data; no server area of its own.
- PARTLY: built but a named part is a port with a Demo channel only, or rule values not yet confirmed (bank channel, bank feeds, connectors, pension and DEWS, devices, e-invoicing, messaging channel, insights, monitoring).
- BUILDING NOW: no module in the tree is mid-build; nothing is marked so. Pending items are in section 7.
- Only module ids and folders were verified by reading `module.ts` and the folder; statuses are a reading judgment and should be re-checked before any sales use.

## 1. Counts per group (web modules, `module.ts`)

| Group | Modules | Wired | Demo | Partly | Building now |
|---|---|---|---|---|---|
| HR | 35 | 13 | 21 | 1 | 0 |
| PAYROLL | 17 | 4 | 11 | 2 | 0 |
| FINANCE | 11 | 2 | 7 | 2 | 0 |
| SALES | 3 | 1 | 2 | 0 | 0 |
| INVENTORY | 1 | 0 | 1 | 0 | 0 |
| PROCUREMENT | 1 | 0 | 1 | 0 | 0 |
| PROJECTS AND SERVICES | 3 | 0 | 3 | 0 | 0 |
| PLATFORM | 31 | 5 | 23 | 3 | 0 |
| OTHER (found outside the briefed groups) | 4 | 0 | 3 | 1 | 0 |
| **Total** | **106** | **25** | **72** | **9** | **0** |

Plus, outside the 106 `module.ts` files: 11 packages, 1 mobile app, 288 nav areas (each belongs to a module above). These are not counted as modules.

## 2. Modules by product group

### HR (35 modules)

| Id | Sub-area | Purpose | Status | Folder |
|---|---|---|---|---|
| docgaps | Documents | Missing mandatory documents per employee | BUILT-DEMO | apps/web/src/docgaps/ |
| docread | Documents | Sample-document reader and receipt/ID field reading | BUILT-DEMO | apps/web/src/docread/ |
| docs | Documents | Employee documents, expiry, sign, library | BUILT-WIRED | apps/web/src/docs/ |
| mailmerge | Documents | Mail merge and letter library for HR documents | BUILT-WIRED | apps/web/src/mailmerge/ |
| hirecost | Hiring | Cost of hire and Emiratisation plan on a hire | BUILT-DEMO | apps/web/src/hirecost/ |
| hirepol | Hiring | Client hiring settings (job-description rules) | BUILT-DEMO | apps/web/src/hirepol/ |
| postings | Hiring | Job postings, public careers page, job boards, pool and alumni | BUILT-WIRED | apps/web/src/postings/ |
| recruiting | Hiring | Requisitions, pipeline board, interviews, scorecards, offers, CV ranking | BUILT-WIRED | apps/web/src/recruiting/ |
| bulkexit | Joining and leaving | Bulk final settlement import and resettlement run | BUILT-DEMO | apps/web/src/bulkexit/ |
| exitdocs | Joining and leaving | Leaver reads and signs own settlement document | BUILT-DEMO | apps/web/src/exitdocs/ |
| resign | Joining and leaving | Resignation request, decision chain, exit letter | BUILT-WIRED | apps/web/src/resign/ |
| resume | Joining and leaving | Duty resumption after long leave | BUILT-DEMO | apps/web/src/resume/ |
| learning | Learning | LMS: course catalogue, paths, self-enrol, certificates | BUILT-DEMO | apps/web/src/learning/ |
| absence | Leave and time | Leave balances, proof for leave, unexplained absence, pay impact notice | BUILT-WIRED | apps/web/src/absence/ |
| clock | Leave and time | Attendance logging: web, phone and kiosk punches, alerts | BUILT-WIRED | apps/web/src/clock/ |
| compoff | Leave and time | Compensatory off earned from punches | BUILT-DEMO | apps/web/src/compoff/ |
| dayrules | Leave and time | Day and overtime policy per client | BUILT-DEMO | apps/web/src/dayrules/ |
| devices | Leave and time | Attendance device registry (biometric, card, kiosk) | PARTLY | apps/web/src/devices/ |
| partleave | Leave and time | Part-day and hourly leave | BUILT-DEMO | apps/web/src/partleave/ |
| parttime | Leave and time | Part-time workers: contract hours with leave and gratuity | BUILT-DEMO | apps/web/src/parttime/ |
| shifts | Leave and time | Shifts, rotation, patterns, change requests, branch pay | BUILT-DEMO | apps/web/src/shifts/ |
| staffing | Leave and time | Staffing minimums for leave and rosters | BUILT-DEMO | apps/web/src/staffing/ |
| time | Leave and time | Leave and time-off area (balances, grants) | BUILT-WIRED | apps/web/src/time/ |
| timeoff | Leave and time | Leave requests and approvals | BUILT-WIRED | apps/web/src/timeoff/ |
| warnings | Leave and time | Warnings suggested from attendance rules | BUILT-DEMO | apps/web/src/warnings/ |
| wfhagent | Leave and time | Work-from-home desktop agent with consent and pause | BUILT-WIRED | apps/web/src/wfhagent/ |
| emirati | People and records | Emirati records, Emiratisation rules and Nafis data | BUILT-WIRED | apps/web/src/emirati/ |
| hrflags | People and records | Red flags: person with no payment account, missing pay settings | BUILT-DEMO | apps/web/src/hrflags/ |
| people | People and records | Employee records, profile, history, Emirates ID masking, company by date | BUILT-WIRED | apps/web/src/people/ |
| peopleterms | People and records | Employment terms, pay terms, employee categories incl. contingent staff | BUILT-DEMO | apps/web/src/peopleterms/ |
| regulated-roles | People and records | Regulated-role register (insurer profile) | BUILT-DEMO | apps/web/src/regulated-roles/ |
| suspension | People and records | Suspension as a recorded lifecycle state with reason | BUILT-DEMO | apps/web/src/suspension/ |
| engage | Performance | Engagement surveys (anonymous) and recognition | BUILT-DEMO | apps/web/src/engage/ |
| okr | Performance | Objectives, key results, check-ins, alignment tree | BUILT-WIRED | apps/web/src/okr/ |
| review360 | Performance | 360 feedback and nine-box | BUILT-DEMO | apps/web/src/review360/ |

### PAYROLL (17 modules)

| Id | Sub-area | Purpose | Status | Folder |
|---|---|---|---|---|
| airticket | Expenses and benefits | Air ticket entitlement, allowance and claims | BUILT-DEMO | apps/web/src/airticket/ |
| exppolicy | Expenses and benefits | Expense policy, limits and reports | BUILT-WIRED | apps/web/src/exppolicy/ |
| benchmarks | Pay analysis | Pay benchmarks, compa-ratio, pay-gap check | BUILT-DEMO | apps/web/src/benchmarks/ |
| pay | Pay area | Pay area: past runs, extra runs, corrections, revisions, loans, fines, settlements | BUILT-WIRED | apps/web/src/pay/ |
| gratacc | Pay elements | Gratuity liability and accrual report | BUILT-DEMO | apps/web/src/gratacc/ |
| leaveadv | Pay elements | Leave salary in advance | BUILT-DEMO | apps/web/src/leaveadv/ |
| loanask | Pay elements | Employee loan request with limit from accrued gratuity | BUILT-DEMO | apps/web/src/loanask/ |
| otherpay | Pay elements | Bonuses, commissions, one-off payments, recurring and formula elements | BUILT-DEMO | apps/web/src/otherpay/ |
| payhist | Pay elements | Salary history import and bank records (SWIFT) | BUILT-DEMO | apps/web/src/payhist/ |
| attpay | Pay run | Attendance in pay and cut-off day | BUILT-WIRED | apps/web/src/attpay/ |
| dedbasis | Pay run | Deduction basis recorded per deduction | BUILT-DEMO | apps/web/src/dedbasis/ |
| midmonth | Pay run | Mid-month salary change pro-rating | BUILT-DEMO | apps/web/src/midmonth/ |
| payrun | Pay run | Pay run in four steps with sign-off chain | BUILT-WIRED | apps/web/src/payrun/ |
| runkey | Pay run | Repeat-safe pay-run creation | BUILT-DEMO | apps/web/src/runkey/ |
| selpay | Pay run | Selective payments (part now, rest later) | BUILT-DEMO | apps/web/src/selpay/ |
| bankchan | Salary payment | Bank channel for salary payment (Demo channel) | PARTLY | apps/web/src/bankchan/ |
| pension | Statutory | GPSSA pension and DIFC DEWS for the pay run | PARTLY | apps/web/src/pension/ |

### FINANCE (11 modules)

| Id | Sub-area | Purpose | Status | Folder |
|---|---|---|---|---|
| accountant | Accountant | Time-boxed outside accountant workspace | BUILT-DEMO | apps/web/src/accountant/ |
| bankfeed | Banking | Bank feeds: statement lines through a port | PARTLY | apps/web/src/bankfeed/ |
| recon | Banking | Bank reconciliation | BUILT-DEMO | apps/web/src/recon/ |
| budgets | Budgets | Budgets with commitments and over-budget alerts | BUILT-DEMO | apps/web/src/budgets/ |
| books | Core books | Books of a small company: statements, integrity check, month-end | BUILT-DEMO | apps/web/src/books/ |
| gexport | Core books | Journal export for a period | BUILT-DEMO | apps/web/src/gexport/ |
| ledger | Core books | Chart of accounts, journals, posting hook, statements | BUILT-WIRED | apps/web/src/ledger/ |
| assets | Fixed assets | Fixed assets and depreciation | BUILT-DEMO | apps/web/src/assets/ |
| payables | Payables | Supplier payables, bills, credit notes, payment file | BUILT-WIRED | apps/web/src/payables/ |
| einvoice | Tax | E-invoicing readiness checks and import | PARTLY | apps/web/src/einvoice/ |
| taxreturns | Tax | VAT 201 and corporate tax worksheet preparation | BUILT-DEMO | apps/web/src/taxreturns/ |

### SALES (3 modules)

| Id | Sub-area | Purpose | Status | Folder |
|---|---|---|---|---|
| crm | CRM | Leads, companies, contacts, opportunities, pipeline, quotations, activities, 4 industry templates | BUILT-WIRED | apps/web/src/crm/ |
| commissions | Commission | Agent and broker commission (insurer profile) | BUILT-DEMO | apps/web/src/commissions/ |
| sales | Sales invoicing | Sales invoicing and receivables | BUILT-DEMO | apps/web/src/sales/ |

### INVENTORY (1 modules)

| Id | Sub-area | Purpose | Status | Folder |
|---|---|---|---|---|
| stock | Inventory | Items, stock, valuation, movements | BUILT-DEMO | apps/web/src/stock/ |

### PROCUREMENT (1 modules)

| Id | Sub-area | Purpose | Status | Folder |
|---|---|---|---|---|
| purchase | Procurement | Requisitions, quotes, orders, receipts, three-way match | BUILT-DEMO | apps/web/src/purchase/ |

### PROJECTS AND SERVICES (3 modules)

| Id | Sub-area | Purpose | Status | Folder |
|---|---|---|---|---|
| billing | Projects | Project and timesheet billing with client rates | BUILT-DEMO | apps/web/src/billing/ |
| labour | Services | Site crews, their papers and company trades | BUILT-DEMO | apps/web/src/labour/ |
| tempstaff | Services | Temp-worker staffing: schedule, timesheets, invoicing | BUILT-DEMO | apps/web/src/tempstaff/ |

### PLATFORM (31 modules)

| Id | Sub-area | Purpose | Status | Folder |
|---|---|---|---|---|
| assist | AI | Assistant over own records, rules, receipt scan | BUILT-DEMO | apps/web/src/assist/ |
| home | App shell | Home | BUILT-DEMO | apps/web/src/home/ |
| item | App shell | Item records and fix links | BUILT-DEMO | apps/web/src/item/ |
| me | App shell | Self-service: my records | BUILT-DEMO | apps/web/src/me/ |
| nav | App shell | Navigation areas, index, rail, seats | BUILT-DEMO | apps/web/src/nav/ |
| shell | App shell | App shell, command palette, display menu | BUILT-DEMO | apps/web/src/shell/ |
| config-versions | Configuration | Versioned company configuration | BUILT-DEMO | apps/web/src/config-versions/ |
| setup | Configuration | Setup: access, rules, structure, migration, privacy | BUILT-DEMO | apps/web/src/setup/ |
| desk | Daily operations | Daily-work desk: small modules for repeated jobs | BUILT-DEMO | apps/web/src/desk/ |
| ops | Daily operations | Attendance today, team today, my tasks, schedules | BUILT-DEMO | apps/web/src/ops/ |
| calsync | Integrations | Two-way Google and Outlook calendar sync | BUILT-WIRED | apps/web/src/calsync/ |
| connectors | Integrations | Named connectors | PARTLY | apps/web/src/connectors/ |
| dataimport | Integrations | People file and opening balances import with rollback | BUILT-DEMO | apps/web/src/dataimport/ |
| intranet | Messaging | Company news, intranet pages, people directory | BUILT-DEMO | apps/web/src/intranet/ |
| meetings | Messaging | Meeting scheduler and Meeting assistant | BUILT-DEMO | apps/web/src/meetings/ |
| messages | Messaging | Direct message threads | BUILT-WIRED | apps/web/src/messages/ |
| messaging-channel | Messaging | Messaging channel for notices (WhatsApp, chat), labelled Demo | PARTLY | apps/web/src/messaging-channel/ |
| monitor | Monitoring | Error monitoring and uptime (demo source; backend routes finished at handover) | PARTLY | apps/web/src/monitor/ |
| entities | Multi-entity | Multiple legal entities, currencies, chat across entities | BUILT-DEMO | apps/web/src/entities/ |
| intel | Reports | Intelligence families: pay, people, ops, workforce what-ifs | BUILT-DEMO | apps/web/src/intel/ |
| reports | Reports | Report library, report builder, BI feed, statutory layouts | BUILT-DEMO | apps/web/src/reports/ |
| schedule | Reports | Scheduled reports to people | BUILT-DEMO | apps/web/src/schedule/ |
| asks | Requests and workflow | Request templates, who signs what, request records | BUILT-WIRED | apps/web/src/asks/ |
| workflow | Requests and workflow | Free-form workflow builder (expense claims wired, off by default) | BUILT-DEMO | apps/web/src/workflow/ |
| audit | Security and audit | Audit trail of actions | BUILT-WIRED | apps/web/src/audit/ |
| photo-privacy | Security and audit | Photo location metadata stripped | BUILT-DEMO | apps/web/src/photo-privacy/ |
| residency | Security and audit | Data residency statement | BUILT-DEMO | apps/web/src/residency/ |
| second-step | Security and audit | Second-step code before sensitive actions | BUILT-DEMO | apps/web/src/second-step/ |
| security-review | Security and audit | In-house security review, bank requirement mapping | BUILT-DEMO | apps/web/src/security-review/ |
| session | Security and audit | Sign-out reminder and long-session notice | BUILT-DEMO | apps/web/src/session/ |
| tasks | Tasks | Tasks and notes | BUILT-WIRED | apps/web/src/tasks/ |

### OTHER (found outside the briefed groups) (4 modules)

| Id | Sub-area | Purpose | Status | Folder |
|---|---|---|---|---|
| fleet | Assets, IT and fleet | Company cars, traffic fines, fleet reminders and report | BUILT-DEMO | apps/web/src/fleet/ |
| it | Assets, IT and fleet | IT requests, IT stock, equipment records | BUILT-DEMO | apps/web/src/it/ |
| insights | Marketing | Website and social media insights (Demo data) | PARTLY | apps/web/src/insights/ |
| pro | PRO and government paperwork | PRO transaction A to Z, cases, government letters | BUILT-DEMO | apps/web/src/pro/ |

## 3. Capabilities that sit across modules (not separate `module.ts`)

- Pay engine: gratuity, settlement, WPS/SIF files, tax and VAT, GCC pension rules, DIFC DEWS, Emiratisation, labour rules, leave accrual (packages/engine). Status BUILT-WIRED (engine, tested), pension and DEWS shown as sourced values only.
- Arabic and right-to-left: all strings in en and ar catalogues, 0 hard-coded English, native review pending (24dz). Folder apps/web/src/i18n.
- Welcome film story and display themes: apps/web/src/welcome, theme, ui (presentation, not product modules).
- Settle-difc (DIFC settlement lines): apps/web/src/settle-difc, no module.ts.

## 4. Navigation areas (apps/web/src/nav/areas, 288 areas in 65 files)

- appraisals (My appraisal, Calibration and sign-off)
- ask (Ask for reports)
- asks (Request something, Who signs what, Request templates)
- assist (Assistant, Assistant rules, Scan a receipt)
- audit-room (Auditor access, Inspection pack, Error-remedy record)
- checks (Anomaly checks, Report templates)
- clock (Log attendance, My attendance, Attendance log)
- config-versions (Configuration versions)
- core (Everyone, Documents expiring, Leave requests, Pay run, Sign-off)
- cost (Gratuity provision, Gratuity liability, Employer cost)
- docread (Documents read)
- docs (Documents, All my documents)
- erp (Setup of ERP, no labels)
- esign (Signing profiles, Signing links, Send to sign, Documents to sign)
- exit-files (Exit interviews, E-signatures, Document library, Record leave, Leave encashment)
- expiry (Government letters, Waiting on HR, My papers)
- fleet (Company cars, Traffic fines, Fleet reminders, Fleet report)
- hiring (Hiring budget, Hiring requests, Request a hire)
- home-me (Waiting for you, My requests)
- intel (Payroll checks, Site passport, Case binder, Step-up approval, Approval speed)
- intel-ops (Bus-factor, Skills and gigs, New-hire progress, 1-on-1 brief, Role review prompts)
- intel-pay (Liability ticker, File check, Recurring charges, Commission hold-back, Compensation slider)
- intel-people (Regulated exits, Leaver knowledge, Exit follow-up survey, Alumni, Decision log)
- intel-workforce (Labour-law what-if, Structure sandbox, Shared structure drafts, Emiratisation optimiser, Pay equity)
- it (IT requests, IT stock, Equipment records)
- mailmerge (Letter library, Letter batches)
- messages (Messages)
- notify-cards (Chat cards)
- notify-email (E-mail notifications, My notifications, Demo mailbox)
- okr (Objectives, My OKRs, Check-ins, Department objectives, Alignment tree)
- operations (Attendance today, Team today, Tasks, My tasks, Messages)
- pay (Past runs, Extra pay run, Pay corrections, Salary revisions, Expense claims)
- pay-variable (Bonus runs, Sales commission)
- payroll-extras (Checks before pay, What-if, Salary file list, Salary hold, Pay elements report)
- people-moves (Open positions, Candidates, Offers, Advertised jobs, Joiners)
- people-org (Org chart, Company grades, Grades and levels, My reporting line)
- people-papers (Staff requests, Letters, Visas, Warnings, Checks and dates)
- people-safety (Health insurance, Safety incidents, ILOE insurance, Policies)
- people-talent (Skills, Training and learning, Engagement surveys)
- people-team (team pages)
- photo-privacy (Photo privacy)
- planning (Compensation planning, Workforce planning, Cost and budget, Payroll forecast)
- policies (Policy answers)
- postings (Job postings, Pool and alumni)
- privacy
- pro (PRO cases, PRO)
- recon (Bank reconciliation, statement)
- recruiting (Recruiting, Pipeline board, Interviews, Offers, Reports)
- reports (All reports, Payroll trend, Variance, Overtime cost, Headcount and turnover)
- requests (Profile changes, Travel and tickets, HR help desk, Access requests, Change sign-off)
- residency (Data residency)
- rule-change (Rule change preview)
- sandbox (Pay-structure sandbox, Referrals and agencies)
- second-step (Second step)
- security-review (Security review)
- setup-access, setup-rules, setup-structure (Setup pages)
- shifts (Shifts and branches, My shifts, Branch pay, Branch reports)
- sweep-pay (Pay before joining, People leaving, Owner brief, Board report, Loans report)
- sweep-people (New employee, Decision cover, My cover, My expenses, My time card)
- time (Leave balances, Attendance logged today, Register, Punches to match, Rosters)
- time-finish (Comp-off days, Leave grants, Report an incident)
- verify (Verifiable letters, Check a letter, Document intake, Expiry list)

Note: the nav has no area for CRM, sales, stock, purchase, ledger, budgets or tax; those modules own their own sections (`#/crm`, `#/sales`, `#/stock`, `#/purchase`, `#/ledger` and so on) in their module.ts.

## 5. Packages

| Package | Purpose | Status |
|---|---|---|
| packages/engine | Pure rule and calculation engine: payroll, gratuity, settlement, leave, time, tax and VAT, pension, Emiratisation, books, CRM maths, purchase, bank feed, privacy | BUILT-WIRED |
| packages/api | Server: auth, SSO, people, payroll, leave, time, hiring, ledger, payables, CRM, documents, letters, expenses, approvals, audit, webhooks, API keys, BI feed, WhatsApp, calendar sync, privacy removal | BUILT-WIRED |
| packages/contract | Shared schemas between web, mobile and server | BUILT-WIRED |
| packages/wps | Salary information file (WPS/SIF) generation, IBAN and layout checks, bank-specific layouts | BUILT-WIRED |
| packages/tenant | Per-client configuration packs, merge, lint, modules scan (client-by-duplicate ruling 24dm) | BUILT-DEMO |
| packages/monitor | Error monitoring and uptime, no pay or personal data in reports | PARTLY |
| packages/ai | Guard, mask, redact and audit for AI use; provider interface with a Demo model | PARTLY |
| packages/mcp | Read-only MCP server over the company data, report catalogue, policy | PARTLY |
| packages/time-client | Attendance clients: desktop agent, activity meter, devices, offline batching | PARTLY |
| packages/demo-data | Seeded demo company (Zarqan Demo Bank) and sample documents | BUILT-DEMO |
| packages/glossary | Approved and forbidden terms, audited against screens | BUILT-DEMO |

## 6. Mobile (apps/mobile)

Expo app (EAS config present), signed-in home and jobs: Today, Leave (form), Payslips and detail, Papers, Expiries, Approvals, Requests, Tasks, Messages, Team, Announcements, Away, Waiting, Sign, Settings, plus open-on-web fallbacks. Status PARTLY: built and tested, store release is COMING LATER (24cz).

## 7. Promised or planned, not in the tree

- LEDGER 24eb master plan: shipping, logistics, manufacturing, projects (beyond billing), service, marketing (beyond insights) and more. Not started in the tree. The Odoo and Zoho module catalogue and `docs/catalogue/MASTER-CATALOGUE.md` do not exist yet (folder created by this file).
- Native iOS and Android store apps (COMING LATER).
- Pending items 24cv/24da not yet in the tree or still Demo-only: direct bank payment, live device readers, live connectors, error monitoring backend, per-bank salary file layouts confirmation, e-invoice exchange through an accredited provider, background verification, video interviews and assessments, WhatsApp payslip bot depth.
- Excluded by owner: insurance brokerage (24cw), US-style benefits enrolment (24db).

## 8. Totals

- HR: 35
- PAYROLL: 17
- FINANCE: 11
- SALES: 3
- INVENTORY: 1
- PROCUREMENT: 1
- PROJECTS AND SERVICES: 3
- PLATFORM: 31
- OTHER (found outside the briefed groups): 4
- Total web modules: 106  (wired 25, demo 72, partly 9, building now 0)
