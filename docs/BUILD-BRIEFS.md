# Build briefs for the MubinFlow sessions (30 Nov 2026)

Use: to restart a build, create a NEW session (create_session) with
source_url https://github.com/ahmadmhdnabilalzain-bot/HR-Payroll and
source_revision = the session's branch, and give it: the SHARED HEADER
below, then its TASK, then this line: "You are RESUMING: first read
docs/verification/<task>-checkpoint-2026-11-30.md on your branch (what is
DONE, what REMAINS, the exact next step, the test commands). Do not redo
finished work." Each session pushes ONLY to its own branch.

## SHARED HEADER (give to every build session)
You are a build session for MubinFlow (HR, payroll, finance and operations
for UAE companies; pnpm monorepo; apps/web = React 19 + Vite + CSS modules +
a browser-only demo store; packages engine, wps, contract, api, demo-data,
time-client, monitor, tenant, glossary). Repo:
ahmadmhdnabilalzain-bot/HR-Payroll. Start from your branch (checked out).
Run `pnpm install --frozen-lockfile`. Push ONLY to the branch named in your
TASK (never to claude/affectionate-carson-0qoxdu, no pull requests, never
touch Render). Own CPUs: Playwright with --workers=1 --trace off, at most 2
heavy processes.
READ FIRST: HANDOVER.md (START HERE), LEDGER.md sections 22 to 24di (owner
rulings; 24cv to 24di are the committed builds), docs/engineering-standards.md,
docs/marketing/inventory/MASTER-FEATURES.md (status of every feature),
apps/web/src/nav/areas/*.ts (navigation registry),
tests/unit/kernel-registry.test.ts and tests/unit/module-state.test.ts (new
modules and state must be registered), and the existing feature closest to
your task as the pattern.
HARD RULES: lines at most 80 characters (`pnpm lines` from the repo root);
type tokens only 12/13/15/17/22/28/56 px; ink/paper/grey only, 44 px tap
targets, motion fail-open (ui/safeAnimate.ts for any .animate(; content
visible and clickable by default), reduced-motion path; British spelling;
Arabic parity for every new string (en and ar, same placeholders; never the
word 'approved': use sign off / book / decline); no Date.now() or new Date()
outside main.tsx (use the demo's AS_OF clock); product name only via
src/brand.ts; the vendor 'Keka' never on screen; IT sees no pay and Hide
amounts masks everywhere (Money component and mask helpers); headline
figures must not change (net 933,730.94; gross 938,680.94; file 908,430.94
with 25,300.00 held; Oct vs Sep -19,669.06 with U+2212 minus; leaver
settlement 191,702.27; HR 'Waiting for a decision' 4; hiring totals
1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00) and the golden text
files in apps/web/e2e/golden must keep passing: new features that add
numbers to the default story must be behind a setting that is OFF by default
or live on new pages not in the golden walk; no compliance, certification or
regulator/authority-acceptance claim anywhere; no prices; fictional data only
('Zarqan Demo Bank'). New module-level state needs an entry in
tests/unit/module-state.test.ts REVIEWED; new modules follow the module
pattern (module.ts manifest, registry, kernel-registry ADDED lists). Every
new screen needs unit tests, an e2e spec added to the right shard in
apps/web/scripts/e2e-shards.mjs (`pnpm e2e:shard verify` must pass), an
explain drawer for any figure, an audit-trail entry for every action, and no
dead clicks (shared RowLink/useRowLink patterns).
DONE MEANS: `pnpm lines`, `pnpm -r typecheck`, `cd apps/web && npx vitest run
tests/unit` all pass; your e2e spec passes alone on desktop and phone
(preview on a non-4173 port); headline figures unchanged; write
docs/verification/<task>-2026-11-30.md (what was built, routes, tests, what
remains) and a short 'built' note under a new LEDGER.md section. Commit small
commits ending with these two lines:
Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01VEtrwiojZPAR3EzGZsctYW
Before finishing call the advisor tool once if you have it, for a hard
critique, and fix what it flags. Report in under 150 words to the controller.

## TASKS

### 1. build-pro-transaction (branch claude/build-pro-transaction) ~90% done
Build the PRO transaction from A to Z exactly as LEDGER.md 24df specifies: a
case REFERENCE (PRO-0001...) per request; the PRO's promised duration as data
(set in the PRO portal with the quotation; drives reminders); Finance's own
acceptance of the payment as quoted (separate sign-off from HR's acceptance,
recorded with date and person); the hand-off: an accepted quotation reaches
the finance module as a payable on that reference (reuse the supplier
payables flow in apps/web/src/payables; the PRO firm becomes a supplier);
payment method recorded: bank transfer (appears in the bank reconciliation
and matches there) or cheque (the account holder attaches a copy); the PRO's
second link to share the INVOICE after the work is done, matched to quotation
and payment (flag a different total or duplicate); closing with the new
expiry date written back to the person's papers; a dated history on the case
(raised, quoted, accepted by HR, accepted by Finance, paid, invoiced, closed)
and notifications for HR and Finance. Extend apps/web/src/pro, the demo
state (apps/web/src/demo/pro-state.ts) and the PRO portal pages; keep the
existing PRO e2e specs passing. KNOWN GAPS to fix: a declined payables bill
leaves a case stuck; Finance decline is a dead end for the PRO; legacy
strings English only; the Finance bell for non-GM seats links to a page they
cannot open; the full unit run was not repeated after the last fixes.

### 2. build-meetings (branch claude/build-meetings) ~85% done
Build the MEETING SCHEDULER and the AI MEETING ASSISTANT (owner rulings 24dd,
24dc). Staff and managers schedule a meeting from the portal: pick people
(search by name; availability from leave, shifts and existing meetings), a
time slot, duration, title and agenda; an invite goes to each person (in-app
notification and calendar feed entry); a meeting link field for the client's
own tool (Teams, Zoom, Meet; the existing 'meeting link from an absence'
feature becomes one entry point); accept, decline or propose another time;
reminders; recurring one-to-ones link to the existing one-to-one briefs. The
assistant is deterministic and rule-based (no external AI call): after a
meeting the organiser pastes or dictates notes and it produces a summary,
minutes (decisions and open points) and PROPOSED TASKS with owner and due
date extracted by simple documented rules; the organiser accepts or edits
each, and accepted ones become Tasks assigned to the person; minutes are
stored on the meeting and listed on 'My week'. Place it in Operations, add to
the nav registry and the command palette, show 'Today's meetings' on the
employee and manager Home, add meetings to the team calendar. Audit trail for
every action. State the assistant's rules in an explain drawer ('Rules
used'). Call it 'Meeting assistant'; no claim of real AI in the UI wording.

### 3. build-finance-a (branch claude/build-finance-a) ~55% done
Extend the finance module (apps/web/src/ledger, payables, and the engine and
api ledger) with SALES INVOICING (customers, quotes to invoices, numbering,
VAT lines at the rules' default rate with the rule source shown, statements,
receipts matched to the bank statement, aged receivables report, a journal
posted once per invoice and per receipt like the payroll posting), INVENTORY
(items, units, stock in and out, valuation method shown, low-stock list,
stock movement journals), FIXED ASSETS (register, categories, straight-line
depreciation schedule with a monthly run posting a journal, disposal, a
register report) and BUDGETING (budget per cost centre and account per month;
budget against actual from the ledger; variance with reasons; the existing
hiring budget stays; approval chain). Follow supplier payables patterns
(LEDGER 24ax, 24bq). Everything posts through the existing journal engine so
the trial balance still balances and period locks apply. Reports for each
(receivables aging, stock valuation, asset register, budget against actual)
with PDFs on the letterhead. Nav under Finance. No e-invoicing claim in this
task. Sales lacks tests and e2e so far.

### 4. build-finance-b (branch claude/build-finance-b) ~70% done
(1) VAT 201 and CORPORATE TAX return PREPARATION screens (engine pieces exist
with no screen: grep vat201, corporate, e-invoic; read
docs/research/2026-11-25-vat-corporate-tax-einvoicing.md): VAT workings from
the ledger (output, input, adjustments, due amount) and corporate-tax
workings, each line with rule source and status in the explain drawer, a
prepared return PDF on the letterhead, a sign-off chain. Wording 'prepared
for filing'; never claim an authority accepts, files or approves anything.
(2) E-INVOICING READINESS: invoice data checks (mandatory fields, TRN shape,
VAT lines, numbering), a readiness report and an export in a generic
structured format (JSON/XML) with a checksum; no claim of any accredited
provider or authority acceptance. (3) BANK FEEDS: a connector interface plus a
clearly labelled 'Demo feed' channel (like the Demo payment channel, LEDGER
24cb) delivering statement lines into the bank reconciliation with a feed
status page. (4) PAYMENT OVER THE BANK'S OWN CHANNEL: extend the payment
channel interface so the salary file and supplier batches can be sent over a
connected bank channel (Demo channel only in the demo) with the bank's result
lines matched to the file, a per-bank layout registry with 3 clearly
fictional layouts, status per employee. Keep the 'Demo channel' label.
Remaining: tax e2e spec, regenerated leak-route files, full gates, LEDGER.

### 5. build-entities (branch claude/build-entities) ~75% done
MULTI-ENTITY and MULTI-CURRENCY for payroll and finance plus CHAT ACROSS
ENTITIES (committed 24cv, 24cx; read packages/tenant, apps/web/src/demo/data,
the company profile in Setup). (1) a group of legal entities under one
account: entity switcher in the top bar, per-entity company profile and
letterhead, employees, cost centres, pay calendar, WPS establishment and
salary file, ledger and chart of accounts, an 'All entities' consolidated view
for the GM and chairman; transfers as a recorded staff move; intercompany
payables or recharges posted as a pair of journals. (2) multi-currency: a
currency per entity and per employee pay (AED default; USD, EUR, GBP, SAR,
INR, PKR, PHP shown), an exchange rates table with source and date entered by
the finance officer (no live feed claimed), pay converted at the pay-date
rate, payslip showing paid currency with the rate and working in the explain
drawer, ledger in the entity's base currency with the foreign amount kept, a
realised difference line. (3) chat across entities: Messages can address
colleagues in other entities, entity shown beside the name, seat permissions
respected. The headline sample company stays ONE entity in AED and its figures
must not change: add the group as extra fictional entities behind a Setup
switch 'Group view' that is OFF by default so goldens and headline numbers
are untouched. Remaining: agent A's screens (2 typecheck errors, 1 long
line), full unit suite, golden text, docs.

### 6. build-people-extras (branch claude/build-people-extras) ~85% done
(1) LEARNING (LMS): catalogue, enrol or assign, learning paths, completion
with proof, certificates, expiring mandatory trainings (existing short safety
trainings and records are the base), manager view, reports; (2) ENGAGEMENT: a
survey BUILDER (question types, anonymous option with a minimum group size,
schedule, close, results by team) and RECOGNITION (a wall of kudos, categories,
shown on Home and the profile; no cash value); (3) 360 FEEDBACK (raters chosen
by manager and HR, anonymous aggregation with a minimum rater count) feeding
the appraisal cycles and calibration, and a NINE-BOX grid with keyboard
placement; (4) SCHEDULED REPORTS: any report or saved view scheduled (daily,
weekly, monthly, recipients, PDF or CSV), a schedule list and run log
(delivery shown as 'queued to the in-app inbox'; no email claim); (5)
ASSISTANTS AND RECEIPT SCANNING: a rule-based 'Assistant' panel answering from
the user's own records with the existing finders and the report finder
(documented rules shown, no generative AI claim), and a receipt scanner that
reads a pasted or sample receipt text into a draft expense claim (the docread
pattern). Remaining: lines, typecheck and full unit run on the merged tree;
learning.spec and assist.spec unrun.

### 7. build-payroll-depth (branch claude/build-payroll-depth) ~75% done
(packages/engine, packages/api, apps/web/src/pay*). (1) gratuity ACCRUAL
posted to the ledger after each signed-off pay run and a gratuity liability
report by date or range; (2) BULK final settlement from an imported CSV paste
with unpaid leave counted for gratuity, and a RESETTLEMENT pay run; (3)
RECURRING and unit-based or formula EARNINGS (quarterly to biennial, per-unit
rates, basic from gross, air-travel allowance) as pay elements with explain
drawers; (4) pro-rated employer and employee social-security lines by days
worked as rule-pack values with source and status (unsourced values show Not
computed); (5) import of past salary revision history and SWIFT code on bank
records; (6) EARLY-LEAVING PAY PENALTY as a company POLICY (off by default;
flag-only stays the default, LEDGER 24ch) and DUTY RESUMPTION after long
leave; (7) wire ATTENDANCE into the pay run (hours below standard and extra
hours feed pay elements only when the policy flag is on) and make the CUT-OFF
DAY reach the pay engine (apps/web/src/payfx ignores it: fix and test); (8)
LOAN self-request with a limit computed from accrued gratuity or policy,
chain and audit. Existing pay-shard e2e specs must keep passing. Status:
items 1,3,4,6,7,8 built with e2e; 2 and 5 built without e2e; goldens not
regenerated.

### 8. build-time-extras (branch claude/build-time-extras) ~85% done
(apps/web/src/clock, absence, attendance, roster, packages/time-client). (1)
COMPENSATORY OFF (earned, grants with expiry, request and use) and the
BRADFORD score with the rule shown; (2) SHIFT ROTATION and PATTERNS (templates
generating rosters) and shift CHANGE requests with sign-off; (3) the
WORK-FROM-HOME desktop agent with consent: documented protocol and page
(consent text, on-screen indicator, pause, retention limit, evidence list per
day; read docs/research/2026-11-25-remote-work-tracking-feasibility.md); in
the demo a clearly labelled 'Demo agent' posts active and idle minutes to the
WFH evidence views; (4) BIOMETRIC and device integration LAYER: device
registry, a punch import (CSV or pasted lines plus an API endpoint contract in
packages/contract and packages/api) creating register punches awaiting a
match, a match screen, unmatched list; 3 fictional vendor adapters behind one
interface and a 'Demo device'; no real vendor claims; (5) PROJECT and
TIMESHEET BILLING: projects with clients and rates, timesheets feeding
billable hours, draft invoices handed to finance as DRAFTS only (another
session owns invoicing: only a handoff record type and list). Remaining:
shifts e2e failing locators, devices e2e not written, golden regeneration,
full gates.

### 9. build-hiring-workflow (branch claude/build-hiring-workflow) ~85% done
(1) APPLICANT TRACKING DEPTH on recruiting and hiring: CV intake with a
rule-based CV reader (rules shown; no AI claim), ranking by criteria weights
set on the requisition (explain drawer), interview scheduling with a
video-link field and slots, JOB BOARD posting abstraction (registry of boards
with a Demo board), a public CAREER PAGE (standalone route listing vacancies
and taking applications), talent pool and alumni match; (2) a free-form
WORKFLOW BUILDER: an admin builds a sign-off route from steps (who or role,
condition on amount or department, parallel or sequential, escalate after N
days, notify), stored per company and used by the request/inbox engine for
the types switched to custom (existing chains stay the defaults); (3) PAY
BENCHMARKS: the client imports its own survey data (CSV paste) into pay bands
per grade and job family; compa-ratio and position in band (HR and GM only,
masked with Hide amounts), pay-gap check by group; no market data claimed;
(4) ACCOUNTANT COLLABORATION workspace: an external accountant seat with a
time-boxed workspace (read-only plus comments) extending the auditor seat and
evidence room; (5) MAIL MERGE and an e-signature TEMPLATE LIBRARY for HR
documents: merge fields with a per-person preview, bulk generation, a library
by category, the signing chain per template (verdict points 10 and 11b).
Remaining: 1 failing workflow-render test; full unit suite and all e2e specs
unrun.

### 10. build-platform (branch claude/build-platform) ~55% done
(1) NAMED CONNECTORS framework: a registry (id, name, direction, mapping,
status, last run, error log) with a Setup page and 8 export/import MAPPERS (no
live calls; each has a 'Demo run' that produces and validates the file): Xero,
QuickBooks, Zoho Books, Tally, SAP, Oracle, Odoo, Dynamics: chart-of-accounts
mapping, journal export per layout, supplier and customer import; keep the
journal export with account mapping (24bx); LEDGER 24cj removed Xero and
QuickBooks layouts: it is superseded by 24cv; write that note in the ledger;
connectors are mappers, never claim a vendor certified or endorses them; (2)
ERROR MONITORING and uptime (finish packages/monitor backend; LEDGER 24al):
an error report endpoint contract in packages/contract and packages/api,
storage, an IT monitoring page (errors grouped by fingerprint, first seen,
count, seat, route), an uptime status page with /healthz and /readyz routes
specified in the api, alert rules to the in-app inbox; no PII in payloads (a
scrub test); (3) PRIVACY REMOVAL as a client POLICY SETTING (owner ruling
24dc): ON or OFF per client; when ON a removal request follows HR then GM,
anonymises personal fields while keeping payroll and audit records the
retention setting requires, with an audit entry; when OFF the screen explains
the policy; extend the privacy register and retention run; (4) WEBSITE
INSIGHTS and SOCIAL MEDIA INSIGHTS (read the two research notes in
docs/research): an Insights area with two dashboards fed by manual CSV import
or a 'Demo source', company-owned accounts only, no scraping of private data,
reports with PDFs; (5) a MESSAGING CHANNEL abstraction for the WhatsApp
payslip bot: a channel interface with a labelled 'Demo channel' delivering a
password-protected payslip PDF link and payroll notices, opt-in per employee,
delivery log; the 'decisions by message' feature (LEDGER 24.14) uses the same
interface. Remaining: monitoring backend 45% and web module not started;
insights test files have long lines; full unit and e2e not run.

### 11. build-pension-dews (branch claude/build-pension-dews) ~85% done
Pension and DEWS from PRIMARY SOURCES ONLY (LEDGER 24cx). Read
docs/research/2026-11-25-gpssa-emiratisation-nafis.md and
2026-11-25-labour-law-rules.md, the rule packs and how values carry source and
status. (1) RESEARCH first with web tools, only official texts: the UAE
federal pension law and GPSSA contribution tables for UAE nationals in the
private sector, the DIFC DEWS regulations and DIFC Employment Law pages; quote
article numbers, effective dates, shares, base and caps; record URL and
retrieval date for each value in docs/research/2026-11-30-pension-dews-sources.md;
anything not confirmed from an official page is UNCONFIRMED and not used as a
number. (2) BUILD from confirmed values only: rule-pack values with source,
tier and status (engine tests with worked examples), pension contributions
for UAE nationals as pay lines from the rule values, DEWS employer
contribution and statement for DIFC companies (company setting 'DIFC
employer', default off), the payslip showing each line with 'Rules used',
pension record view, reports with PDFs, the gratuity-versus-DEWS interplay.
(3) GATE: every UNCONFIRMED value keeps 'Not computed' with the reason; behind
a company setting 'Compute pension' OFF by default so the default sample story,
goldens and headline numbers do not change. Never claim acceptance, approval
or compliance with any authority; wording 'as we read it' with the source.
Remaining: golden text regeneration (new labels only; figure proof required).

### 12. build-arabic-sweep (branch claude/build-arabic-sweep) ~55% done
The 'Arabic sweep for screens outside the catalogues'. (1) FIND every
user-visible hard-coded English string (scripts/find-hardcoded-english.mjs:
JSX text, aria-labels, placeholders, titles, toasts, table headings, ignoring
figures, names, codes, test ids); (2) MOVE each into the catalogues (apps/web/
src/i18n/en and ar) with a stable key and an Arabic translation (modern
standard Arabic, business register; placeholders identical; never the word for
'approved': use sign off / book / decline equivalents; figures stay Western
digits like the existing Arabic surfaces; 'MubinFlow' stays Latin), a glossary
docs/arabic/glossary-2026-11-30.md (reuse packages/glossary); (3) make the
parity audit enforce that no new hard-coded English can be added (a unit test
over src with a baseline of zero); (4) RTL polish with e2e arabic-rtl on
desktop and phone; (5) docs/arabic/native-review-pack-2026-11-30.md: all
Arabic strings (key, English, Arabic) by area for a native reviewer plus the
risky legal/pay terms. English wording unchanged except extraction; headline
figures and English goldens unchanged. Status: about 13 of 18 areas converted
(about 6,000 strings); parity and surfaces tests red; e2e and RTL not run.

### 13. build-mobile-app (branch claude/build-mobile-app) COMPLETE, not merged
Expo (React Native) app in apps/mobile: sign-in with named people, per-role
Home, clock in/out, leave, payslips with 'Why this number' and Hide amounts,
requests, announcements, messages, tasks, documents to sign, approvals,
Arabic/RTL with a parity test, offline cache, biometric gate, demo push, deep
links, EAS config, docs/mobile/RELEASE.md, 87 tests. Not verified on a real
device or simulator. Needs a design pass (generic icons, plain cards) before
any store submission. Merge after the Arabic sweep; check that Render's build
command (which installs only the web app's packages) is unaffected.

### 14. build-ui-longtail (branch claude/build-ui-longtail) ~35% done
Concept D 'Ledger console' (LEDGER 24cq, 24cr; docs/design/concepts/D/
RATIONALE.md and the HTML sheets; docs/design/2026-11-30-ui-program.md). Other
sessions build features in parallel: touch only presentation, small
file-scoped commits. (1) AUDIT: scripts/ui-conformance.mjs walks the nav
registry and every routed screen and checks the D template (page header with
breadcrumb, title, state word, one primary action; the shared Row/RowLink;
hairline section rules; Skeleton; designed Empty and Filtered-empty states;
the D button family; numerals via Money; no side-tab accent borders); write
docs/verification/ui-conformance-before.md. (2) MIGRATE non-conforming
screens by AREA in batches of 15 to 30 (People, Pay, Time, Documents and PRO,
Reports, Setup, Finance, Hiring, Performance, Operations, Assets and IT,
Security) reusing apps/web/src/ui/templates (add a missing template once);
after each batch take 1440x900 screenshots of 5 screens in Paper and Ink into
docs/verification/ui-screens/<area>/ and look at them (fix order: spacing,
colour, icons, copy, type, layout, details, visuals, motion). (3) a
tests/unit/ui-conformance.test.ts ratchet with a baseline that only shrinks.
(4) ink/paper/grey only, no purple gradients or glows, no emoji labels; Hide
amounts masks everything including charts and print; no new .animate( outside
ui/safeAnimate.ts. (5) WALKTHROUGH at 1440, 1024, 768, 360, Paper and Ink,
English and Arabic: no sideways scroll, nothing cut off, no console errors, no
dead clicks (nodead shards) and a contrast check for all four themes
(docs/design/concepts/D/contrast.py wired as a script). Golden text only
changes in wording (regenerate with `pnpm e2e:shard golden` with figure proof).
Status: audit, ratchet, contrast script and shared templates built; eight area
branches merged; unit tests, audit and screenshots not re-run since.

### 15. build-ui-home (branch claude/build-ui-home) ~35% done
You own ONLY: apps/web/src/home/*, apps/web/src/people (workspace and list),
apps/web/src/ui/Row* and row motion, apps/web/src/theme/*, the motion system
files. (1) HOME as the 'Today' board per concept D for every role (HR, GM,
manager, employee, IT, chairman): a hero with ONE figure and ONE action and
its provenance, a KPI strip with hairline sparklines (explain drawers), the
top four priorities ('All N' opens the rest), a 'Today' digest instead of a
feed, hero folding to a 56 px bar on scroll, provenance footers, phone
everyday tiles, event modes (payday, audit) as a priority-order change; under
about 2,000 px tall at 1440 for HR and GM; keep every existing Home link and
bell behaviour (nodead-home must pass), HR 'Waiting for a decision' 4 and
#/home/decisions. (2) PEOPLE workspace and list per concept D: list-and-record
split with the history drawer, tabs for open people, density control
(remembered per person), sticky headers, row actions on hover and focus,
grades beside names. (3) ROW MOTION: row reveal, route cross-fade via
routeMotion.ts (view transitions stay OFF; do NOT enable SNAPSHOT_MOTION),
figure rolling with the mask-width rule, tab and drawer motion, command-surface
stagger, all with reduced-motion paths. (4) THEME: four themes on one token
set; add --tone, --tone-2, --ink-hover, --ink-press, --rule-w, motion
durations, --nums; numeric typography as a system; wire contrast.py into a
check covering all four themes (WCAG 2.2 AA). (5) screenshots at 1440x900 and
390x844 (DPR 2) in Paper and Ink into docs/verification/ui-home/ and look at
them. Status: theme, contrast and numerals done and gated; Home and People/row
motion are work in progress; typecheck fails on in-progress ui/Row.tsx; 2
unidentified unit failures.

## RELEASE GATE sessions (run after everything is merged)
Gate A (leak scans): `cd apps/web && node scripts/e2e-shard.mjs
leak-bank-hidden|leak-bank-action|leak-najma|leak-mirsal|leak-elnilein
--rebuild` (first run; later `--resume`). Gate B: nodead-home, nodead-bell,
nodead-dashboards, blank-bank, nodead-clicks, blank-ratchet, blank-najma,
blank-mirsal, blank-elnilein. Gate C: failopen-weak-graphics,
failopen-hr-desktop, -gm-desktop, -hr-phone, -gm-phone, then manager,
employee, it desktop and phone. Each: run in the background with nohup and
poll with bounded loops, report PASS or FAIL per shard; for a failure rerun
alone once, then classify: STALE TEST (update the test, on a gate-fixes
branch), FLAKY, or REAL BUG (report route, role, viewport, element,
screenshot; do not fix product code in a gate session). Never skip, delete or
weaken a test. Accepted known item: one transparent fade layer (data-veil)
on #/reports/dashboard-hr in the 'browser APIs removed' walk.
Results so far (on the earlier release candidate): leak-bank-hidden PASS (14),
leak-bank-action PASS (14), failopen-weak-graphics PASS, failopen-hr-desktop
8 parts passed 0 failures when stopped, nodead-home PASS; FAILS to fix:
nodead-bell employee-bell-and-notices-open-real-pages (2 list items without a
link), nodead-dashboards waiting-rows-open-the-decisions-list (Decisions
heading not focused after #/home/decisions), blank-bank part 1 of 3 failing
for every bank role seat (finance_officer, accountant, pro_coordinator,
office_admin, compliance_officer: one systematic cause: find it), and the
session shard's session-reminder spec (timing after the idle default changed
to 10 minutes).

## COMMERCIAL MODULES (LEDGER 24dk): tasks 16 to 18
Binding contract for all three: docs/specs/2026-11-30-commercial-modules-
contract.md (read it first and obey it). Branch from the integration head
(already created for you). Do NOT edit ledger/books.ts or ledger/derive.ts,
nav registry files of other modules, or build-finance-a's folders (sales,
stock, assets, budgets): they are not merged yet; write
`<module>/postings.ts` and ports, the controller wires the hook at merge.
Default OFF in the sample company. Same HARD RULES and DONE MEANS as the
SHARED HEADER.

### 16. build-crm-sales (branch claude/build-crm-sales)
Module `crm` (apps/web/src/crm, packages/contract/crm, packages/api, engine
for any arithmetic): leads and contacts and companies; opportunities in a
pipeline board and list; activities (call, meeting, task, note) with due
dates and an owner; QUOTATIONS (lines, validity, versions, sign-off route by
amount, PDF on the letterhead) with a one-click conversion to a customer and
a sales invoice DRAFT through the sales port (Finance A's sales module is
not merged: define the port and an in-module fallback, test both); documents
and attachments on every record; a dated timeline per record; RENEWALS (a
won opportunity with a term creates a renewal date; a reminder task and
notification N days before, default 30; a 'Due for renewal' list and a
renewal pipeline stage); follow-up nudges for quotes without an answer
(rules shown, tasks created, contact over the labelled Demo channel only);
lost reasons; forecast by stage with probabilities (explain drawer);
reports (pipeline, win rate, activity, renewals due) with PDFs; seat
permissions (sales manager, sales rep, finance read-only, others none).
TEMPLATES as data per the contract: generic, trading, bank-products,
insurance-renewal, plus the test that a fifth template added as pure data
runs end to end. A Setup page 'CRM templates' chooses the template and
edits stages and custom fields. Audit trail for every action, notes and
tasks into Home, command palette entries, nav under a new 'Sales' area.
No real calling or sending; no KYC or insurance-regulation claim.

### 17. build-purchase (branch claude/build-purchase)
Module `purchase` (apps/web/src/purchase, contract, api, engine): purchase
REQUISITIONS (request, sign-off route by amount and cost centre), RFQ and
supplier QUOTE comparison, PURCHASE ORDERS (lines, terms, versions, PDF on
the letterhead), GOODS RECEIPT (partial receipts) and THREE-WAY MATCH (order,
receipt, supplier bill) with tolerances as a setting; the HANDOFF of a
matched bill to the existing supplier payables flow (apps/web/src/payables:
reuse the supplier master, bill and payment screens, never copy them); the
stock port: receipt into stock when `stock` is on, receipt only when it is
off (test both); commitments and open orders report; supplier performance
(on-time, price variance); posting of the accrual for goods received not
billed through `purchase/postings.ts` (balanced, once per event, taken back
with the step). Seats: purchasing officer, department head, finance officer.
Audit, notes, tasks, nav under Finance or a 'Purchasing' area, palette,
Arabic parity, explain drawers.

### 18. build-modularity (branch claude/build-modularity)
The PROOF that modules can be removed. (1) Setup 'Modules' page: one switch
per optional module (crm, sales, purchase, stock, assets, budgets and the
existing optional modules), each showing what it needs and what depends on
it (from `requires` and ports), a plain consequence line before switching,
audit entry; sample company default OFF for the new ones. (2) Pack support:
extend packages/tenant packs so a pack can set module switches and the CRM
template (docs/specs section 4); document 'How to set up a new client' in
docs/ops/new-client-pack.md with a worked example pack for a bank sales
desk, a trader, an insurer and an HR-and-payroll-only client. (3) The import
BOUNDARY test (tests/unit): finance and core never import optional
modules; ports only through ports.ts. (4) The MODULE-OFF MATRIX
(contract section 3) as a unit test over the registry plus one e2e that
switches modules off in Setup and walks Home, Finance, Reports and the
palette with no dead link and no blank page. (5) A wiring map doc
docs/specs/module-wiring-map.md generated or hand-written from the real
code: every cross-module link, port, posting source and shared master.
Because other builds are not merged yet, write the matrix over the modules
that exist on the integration head plus stubs for crm, purchase, sales,
stock, assets, budgets declared through manifests, and make the test list
new module ids from a single array so it extends when they merge.

## REMAINING LEDGER ITEMS (LEDGER 24dl): tasks 19 to 24
Found by checking every COMMITTED, AT HANDOVER and OPEN row of
docs/marketing/inventory/MASTER-FEATURES.md against tasks 1 to 18. Same rule
set as COMMERCIAL MODULES: obey the SHARED HEADER and
docs/specs/2026-11-30-commercial-modules-contract.md (one-way dependency,
ports with a fallback, features behind settings OFF by default so goldens
and headline numbers do not move, new files in your own folders, do not
edit other sessions' folders). Row ids below are the MASTER-FEATURES ids:
update their status note in your verification doc, not in the master file.

### 19. build-people-core (branch claude/build-people-core)
PEO-004 employee terms and pay terms held per person and company; PEO-024
data import from a file with dry run, rollback and opening balances from a
previous payroll; PEO-025 suspension as a lifecycle state (pay effect
by policy); PEO-028 employee categories including contingent staff; ATT-026
temp-worker staffing; DOC-022 missing mandatory documents per employee
(list, reminder, per grade or role rules); UAE-012 hospitality and logistics
sector profiles as configuration data (extend the sector configurations,
WRK-011); COM-012 company news, intranet pages and a directory (extend
Messages and announcements; pages editable by HR, per audience).

### 20. build-leave-policy (branch claude/build-leave-policy)
LEA-014 half-day and absence policy (standard day, break, half-day length,
pay per unjustified day, days classified from hours); LEA-015 staffing
flags (leave and roster minimums, computed in the engine/api, not only the
browser); LEA-019 overtime windows, holiday and night premium, tolerance,
grace and breaks as a client policy (the rules come from the client; no
rule is claimed to be the law unless sourced in the rule pack); LEA-020
hourly and half-day leave requests; LEA-021 two-way calendar sync with
Google and Outlook as a CONNECTOR with a labelled 'Demo calendar' only (no
live call, no claim); EXP-011 expense policy and reports (limits per
category and grade, receipts required over an amount, policy breaches
flagged, reports by person, category and cost centre); EXP-017 air ticket
entitlement, allowance and claims (entitlement per contract, accrual, claim
against the allowance, the existing air-ticket requests link to it).

### 21. build-finance-core (branch claude/build-finance-core)
The books of a small company, on top of the existing ledger, in NEW folders
(apps/web/src/ledger/close, statements, integrity; packages/api ledger):
FIN-006 ledger statements (account and supplier/customer statements,
period, PDF on the letterhead); FIN-008 ledger integrity check (balance of
every journal, gaps in series, orphan postings, period lock breaches; a
report and a scheduled check); FIN-009 month-end close (checklist with
owners, locks the period, opening balances roll, sign-off chain, reopen with
reason); FIN-024 manual journals with sign-off, recurring journals,
financial statements (trial balance, income statement, balance sheet, cash
flow as 'prepared from the ledger'), comparatives; FIN-007 e-invoice
import (read a structured supplier invoice file into a payables bill
draft with checks; no accredited provider claim); FIN-025 supplier payables
extras (foreign currency with the rate and working shown, credit notes,
payment batch files per bank layout when finance-b's layout registry
exists: build against an interface). Do not edit ledger/books.ts or
ledger/derive.ts: Finance A owns them until it merges; extend through new
files and ports. Trial balance must balance; period locks hold.

### 22. build-talent-extras (branch claude/build-talent-extras)
HIR-012 video interviews and skill assessments (interview link field per
slot in the client's own tool, scorecards, assessment as a question set
with auto-score, results on the candidate; no in-app video, owner ruling
24bh); HIR-013 background verification as a case record with a labelled
'Demo provider' and document checklist; PER-023 succession planning and
talent pools (critical roles, successors with readiness, bench strength,
reports; HR and GM only, masked with Hide amounts where pay appears);
PER-024 performance-linked pay proposals (from appraisal ratings and
calibration to a proposed revision per person, budget pool, sign-off chain,
ending as a salary revision proposal that HR books; never changes pay by
itself).

### 23. build-reports-builder (branch claude/build-reports-builder)
REP-018 report builder (choose a data source from a registry of existing
report datasets, columns, filters, grouping, totals, save as a named view,
share by seat, export CSV/PDF; masking and seat rules apply to every
column); REP-020 link to BI tools (a documented read-only export endpoint
contract in packages/contract and api with a token per client, CSV and JSON
feeds of chosen datasets; a 'Demo feed' page; no vendor connector claimed);
REP-021 statutory report templates (layouts the client fills from their own
data, named by what they show, never claiming an authority accepts them);
REP-019 gratuity liability report is owned by build-payroll-depth, do not
duplicate it.

### 24. build-security-platform (branch claude/build-security-platform)
Backend and platform items: SEC-005 second-step check (re-confirm identity
before a sensitive action: pay run sign-off, bank detail change; demo uses
a labelled test code); SEC-014 photo upload stripped of location data
(client-side before storage, with a test); SEC-015 multi-tenant isolation
with row-level security (policies, a test that proves one tenant cannot
read another's rows), SEC-016 per-company encryption keys with master-key
rotation, SEC-017 server hardening (headers, shared rate limits, refusal of
unsafe settings): wire what exists, document what is deployment-only;
SEC-019 data residency setting and hosting notes (UAE or client's own
server; claim nothing about a provider); SEC-020 in-house security review
and a mapping of common bank requirements to what the product does, with
evidence links (never a certification claim); PLT-006 configuration
versions and the developer guide (versioned pack config, diff, rollback,
docs/ops guide); PLT-007 e-mail notifications (a channel on the messaging
interface with a labelled 'Demo mailbox', templates en/ar, per-person
preferences, delivery log); PLT-012 Teams and Slack action cards (cards
with sign off / decline buttons through the same interface, labelled demo
webhook); PLT-015 container deploy kit with backups and a restore test
(verify docs/deploy, make the restore test run). Coordinate with
build-platform (task 10) by using the messaging-channel interface it
defines: if it is not merged yet, define your channel against the same
interface name and note it.


## RULING 24dm OVERRIDES (read before tasks 16 to 24)
This repo is the MASTER: every module is built and ON; no packs, editions or
module switches; no 'default OFF' for tasks 16 to 24 (company policy
settings of earlier tasks stay). New pages and nav areas; seeds post nothing
to the default story; headline figures and goldens stay (wording-only golden
changes with figure proof). Task 18 is now the REMOVAL KIT: scripts/
remove-module.mjs, the proof on a temporary copy per group, the import
boundary test, the wiring map and docs/ops/new-client-fork.md. See LEDGER
24dm and docs/specs/2026-11-30-commercial-modules-contract.md section 6.

### 25. build-payroll-depth-2 (branch claude/build-payroll-depth-2)
Started after build-payroll-depth was merged (LEDGER 24dl). PAY-031
mid-month salary change (pro-rated by days, both rates shown, effective
date, explain drawer); PAY-032 deduction basis (what a deduction is taken
from: basic, gross, net; per deduction type, company policy); PAY-033
repeat-safe pay-run creation (the same run cannot be created twice; a
request key; a clear message; test the double click and the retry);
PAY-038 server pay run computed from stored records (packages/api computes
the run from stored records and the web demo reads the same result; a test
proves both give the same figures for the sample company); PAY-049
selective payments (pay some now, the rest later: a held and release flow
per person on the run and in the salary file, audit entries). Headline
figures must not change (net 933,730.94 etc.); new behaviour lives behind
the company policy that selects it, with the default story untouched.
Existing pay-shard e2e must keep passing: run `pay` and `golden` shards.

### 26. build-inventory-depth (branch claude/build-inventory-depth)
Started after build-finance-a was merged (LEDGER 24dk, 24dm). Deepen the stock
module (apps/web/src/stock, packages/engine and api ledger): LOCATIONS and
BINS (warehouse, location, bin; stock per location; transfers between
locations through an in-transit state that posts only on a shortage);
REORDER rules (min and max on free stock plus incoming; a low-stock list that
can raise a purchase requisition through a PORT with a fallback when the
purchase module is absent); RESERVATIONS (enforced inside the single
stock-movement function, not advisory; a reservation reduces free stock;
released on cancel; expiry); RECEIPTS from purchase orders through a PORT
(stock works when purchase is absent; purchase works when stock is absent);
COUNTS (a count freezes a snapshot of movements; the adjustment reconciles
against movements since the freeze, so there are no false losses); valuation
weighted average per item and location with the exact value stored,
negative stock refused; reports with PDFs; Arabic parity; audit entries; no
change to headline figures. Read docs/reference/erp-digest-purchase-
inventory.md as reference only (the contract wins): it records that
reservations were advisory at first, counts were frozen snapshots that caused
false losses, and valuation drifted until reports summed stored values.
Postings only through stock/postings.ts and the hook; one-way dependency
holds (ledger never imports stock). Master repo: everything ON (24dm); seeds
post nothing to the default story.

## NOT-STARTED ITEMS (owner: start them in parallel sub-sessions): tasks 27 to 31

### 27. build-ports-wiring (branch claude/build-ports-wiring)
The real adapters between the commercial modules, which were built in
parallel against ports with fallbacks (contract rule 3). Start from this
branch, then merge origin/claude/build-crm-sales and
origin/claude/build-purchase (latest heads; they are still being finished:
re-merge hourly). Write the adapters in NEW files only, never inside the
other sessions' files: (1) crm <-> sales: a won quotation converts to a
customer and a sales invoice DRAFT; the sales customer master links back to
the CRM account; (2) purchase <-> stock: a goods receipt creates stock
movements, replenishment raises a purchase requisition; (3) purchase <->
payables: a matched bill reaches the supplier payables; (4) stock <-> sales:
a quote line shows free stock; an invoice issues stock. Each adapter
registers itself so that when the other module is absent the port's
fallback runs: a test for BOTH cases per port (on and off), and the
module-off tests of build-modularity's removal kit must still pass. Journals
only through the posting hook; trial balance balances; one-way dependency
(ledger never imports these). Docs: docs/specs/module-wiring-map.md updated.
### 28. build-gaps-backend (branch claude/build-gaps-backend)
Backend leftovers reported by finished sessions; one agent each:
(a) Time extras: the attendance-device match endpoint needs a database
migration and an owner for the attendance rows it creates (packages/api,
packages/time-client, migrations; read docs/verification/time-extras-*);
(b) Report builder: the BI feed's per-client dataset allow-list needs its
migration and API enforcement (docs/verification/reports-builder-*);
(c) Platform: the messaging-channel and privacy-removal API routes
(docs/verification/platform-*, packages/contract and api): contract schemas,
routes, tests, a scrub test that no PII leaves in payloads;
(d) Hiring workflow: the expense-only wiring and the two shard misses it
listed (docs/verification/hiring-workflow-*): wire the expense type to the
custom workflow engine and fix the two shards. Each with unit tests and the
relevant e2e; no change to headline figures.
### 29. build-pension-gcc (branch claude/build-pension-gcc)
UAE-015 'Other UAE pension schemes and GCC nationals' social security',
PRIMARY SOURCES ONLY (LEDGER 24cx). The pension session recorded the GPSSA
GCC rate table in docs/research/2026-11-30-pension-dews-sources.md and left
it 'Not computed' because employees need a home-country field. Build: the
home-country (nationality of the pension scheme) field on the employee
record as an additive, optional field (new files and a setting; people-core
is editing people records: extend, do not rewrite); the rule-pack values from
the recorded GCC table with source, tier and status (anything unconfirmed
stays 'Not computed' with the reason); contribution lines shown behind the
existing 'Compute pension' setting (OFF by default in the sample company's
pay run so headline figures do not move; ON in the pension pages); worked
examples in engine tests; 'as we read it' wording; no acceptance or
compliance claim. Re-verify each value against its official source before
use; report which values stayed unconfirmed.
### 30. build-ai-mcp (branch claude/build-ai-mcp)
PLT-011 beyond the rule-based assistant, with no real model call and no
claim of one: (1) an AI PROVIDER INTERFACE (packages/api or a new
packages/ai): a typed request/response contract, guardrails (seat
permissions, Hide amounts masking, IT sees no pay, no personal data in
prompts, redaction before any provider call, a per-client switch and an
audit trail of every question), a labelled 'Demo model' adapter that answers
from the existing rule-based finders so the whole path works offline, and an
interface where a real provider can be added later without touching the
screens (document it); (2) a read-only MCP SERVER (packages/mcp) exposing a
small tool set (search people by permitted fields, payslip explanation,
leave balance, open approvals, report finder) that obeys the same seat and
masking rules, with tests for each seat (IT sees no pay; Hide amounts masks)
and a README on running it; (3) the Assistant panel's 'Rules used' drawer
shows which path answered. No claim that a real AI model is in the product.
### 31. build-insights-deep (branch claude/build-insights-deep)
Website insights and social media insights, deeper phases beyond the first
dashboards the platform session built (read docs/research for the two notes
and docs/verification/platform-*): company-owned accounts only, no scraping
of private data; (1) more dashboard views (acquisition by source, campaigns,
funnel, content performance, period comparison with explain drawers),
(2) scheduled imports through the connector registry with a labelled 'Demo
source' and a CSV import with validation and a rejection report,
(3) saved views and report PDFs on the letterhead, (4) alert rules to the
in-app inbox (a metric crossing a threshold), (5) per-seat permissions and a
privacy page saying what is stored. No live platform calls and no
partnership claims. Unit tests and an e2e spec.

## LEDGER AUDIT RESULT (30 Nov 2026): tasks 32 to 37
A line-by-line audit of LEDGER.md (docs/verification/ledger-audit-2026-11-30/
ledger-part1..5.md: each row says BUILT, PARTLY, NOT BUILT, EXCLUDED or
DEFERRED with evidence) found items that no task 1 to 31 covers. Read the
rows named in your task (search the part files for the section numbers) and
check the code before you build: some rows may have been fixed since.
Respect owner rulings (24dm master repo, 24dp no deploy, primary sources only
for law and rates, no compliance or acceptance claims, sign off / book /
decline, no Keka, fictional data). packages/tenant is left alone: skip every
tenant-pack item (signed-pack registry, tenant apply/review/rollback routes).

### 32. build-api-pay (branch claude/build-api-pay)
Pay-run and payments API completion (packages/contract, api, engine; the web
demo exists, the server side does not): approvals-inbox kind per pay-run chain
step and an approval chain per pay group; OTHER PAYMENTS API (routes, table,
contract; the demo is apps/web/src/otherpay) with foreign currency, payment
file and statement check; PAY CORRECTION AFTER APPROVAL (spec
docs/specs/2026-11-29-api-pay-computation.md section 7); loan and fine
ORIGINATION journal (engine/ledger/rules.ts:347 credits 1110 and nothing
debits it); leaver claims, loans and fines worked into a payslip, loan
running balance, a hold reaching Settlements; the leaver settlement inside
the salary file and deduction amounts stored encrypted not in clear; the
two file-clearing postings (2110, 1090, 1010) with a CALLER: file lifecycle
and statement match; the payables Statement check wired into Pay > Bank
reconciliation; leave-advance payments POSTING to the books; held salary,
fines, bonus and commission sends with a recipient and a note, GM list for
pay requests; web: mount ApiProvider and make VITE_API_MODE selectable
(default stays mock for the demo), the Setup WPS-route screen and the pay-run
correction screens (24ac). Named-bank SIF layouts (24da row 23): ONLY as
layouts modelled on each bank's publicly documented file specification, each
labelled 'as we read the bank's published specification', never a claim that
a bank accepts it; any layout you cannot source stays out and is listed.
### 33. build-api-people-ledger (branch claude/build-api-people-ledger)
API completion for people and books: EXIT SETTLEMENT API exact leave share
(not whole days; leave for 6 to 12 months of service derived), exit policy
and notice-override company settings on the API (24cl), the visa-cancellation
lock as a SERVER rule; WARNINGS API (contract and routes: sanctions
deduction, suspension, dismissal; the day-justification store); expense claims
reaching the API ledger (a claim event), per-group expense accounts, the 15
new accounts for companies with a copied chart, claims repaid via the file
matched to statement lines; hiring requisition API carrying the new extras
and a one-step (HR alone) chain; payables API gaps (ageing, supplier IBAN
mod-97 check, supplier threshold test, field reviews, XML mime), month-end
blocked-reason codes and real-PostgreSQL race tests; e-invoicing slice F
storage and route, dry-run flag masking decision (decide, document); the
server-side PRO SHARE portal (token, expiry, revoke; contract and routes;
the PRO demo is web only); API notice texts that still say 'clocked in'.
### 34. build-ux-residuals (branch claude/build-ux-residuals)
Web leftovers and the 24n interaction ideas: Finance-step demo seed and a
returned-line sample list; 'Not a payroll' label on the commissions screen;
item pages for pay-run steps and Other payments; the 'Re-issue in the next
file' step (the owner call is: keep it unless a returned line is handled
elsewhere; ask nothing, keep and note); Arabic letter templates and the
settlement-document PDF in Arabic (the PDF engine takes lang; fix the '?'
glyph in the Arabic resignation letter); new-hire residuals (gender field so
a joiner is not treated as male, Arabic name and role, payslip, leave
balance); resignation residuals (leaver checklist, the person moves to
'left', shorter agreed notice, the palette finds resignations); Art 30(4)
sick-child leave payslip step; docread text still saying 'a later step' and
its spec; hard-coded 'bank' strings and ReqPanel.tsx:128 'central bank' for
every client; Home sign-off confirmation sheet; the 24n ideas NOT BUILT:
focus-tunnel mode, undo-history drawer with batch rollback, drag-to-delegate
(keyboard equivalent required), floating context pill, onion profiles,
empathetic mode (wording, not claims); leave picker coverage overlay, live
letter preview, sample-import empty states. All ink/paper/grey, 44 px tap
targets, fail-open motion, reduced-motion paths, Arabic parity.
### 35. build-intel-ideas (branch claude/build-intel-ideas)
The owner's intelligence ideas 24g to 24k that are NOT BUILT, each as a
screen with an explain drawer, from the client's own data only (no market
data claimed, no scraping): heat-index midday-break evidence; payroll
cash-flow forecast; calendar focus protection and meeting cost (extends
build-meetings: new files, a port); sales quota balancer; duplicate-work
radar and building-systems port as CONNECTOR PORTS with a labelled demo
adapter; corporate-tax disallowed-expense flags (fines, entertainment: rules
shown, 'as we read it'); hiring ROI and revenue per head; policy against
practice; declared-travel residence tracker; remittance split; office-space
optimiser; IP-leak offboarding checklist. Skip any idea an owner ruling
excludes (profiling, transcript scanning, wearables, LinkedIn, card
auto-freeze unless the card feature exists: check first and say). Market
salary radar only from the client's own imported survey data (benchmarks).
### 36. build-labour-rules (branch claude/build-labour-rules)
Labour-rule gaps, PRIMARY SOURCES ONLY for every number or deadline (official
text, article, URL, retrieval date in docs/research/2026-11-30-labour-rules-
sources.md; anything unconfirmed is NOT used and stays 'Not computed' with the
reason): permit and labour-card deadlines as the client's own reminders (no
filing, no authority claim); notice during leave; probation-once check;
part-time workers; visa-cancellation due rule; cost of hire (beyond the
hiring budget); candidate-data retention (PDPL) as a client setting; the
email-in resignation route (the inbound mail intake exists); Emiratisation
target on the requisition; the unsourced GCC end-of-service gratuity
(UNSOURCED_PARAM in engine/gratuity.ts) only if confirmed; ILOE and the WPS
85% test only if confirmed; plan 5 review items M1, M5, M10, M11: verify
first and fix; ER misconduct case for unpaid sick leave. Rule packs carry
source, tier and status; worked examples in engine tests; headline figures
unchanged.
### 37. build-hardening (branch claude/build-hardening)
Security and CI hardening that the repository can prove: KMS adapter
interface for the master key (rotation exists in crypto/rotate.ts; build the
adapter interface and a local test adapter, document real providers);
virus-scan hook for uploads (an interface and a labelled test scanner; no
claim of a product); ext_code constraint validation and a contract pattern so
a bad code is 400 not 500; rate counts that survive rollback for API keys,
WhatsApp and inbound email; per-test pool leak in the real-PG tests;
throttle-purge job scheduler; CI: pnpm audit, SAST, a browser smoke job, the
postgres image pinned by digest; engine hygiene notes of section 7 (purity
test aliased globals, source id, wording, Arabic comma); GlitchTip and ops
steps documented as runnable scripts. Skip every tenant-pack item.

## ERP PORTS (owner's own earlier ERP): tasks 38 and 39
The owner built an earlier ERP (his own repository). Whatever is portable is
COPIED and adapted, not rewritten. Study docs: docs/catalogue/erp-port-
inventory-hr-platform.md (and -ops.md when it exists): verdicts A1 (copy and
run its tests), A2 (swap money to bigint fils and errors to EngineError, tests
translate one to one), B (schema to SQL migrations), C (UI: rewrite).
### 38. build-erp-port-1 (branch claude/build-erp-port-1)
Port the top ready-to-port files in import/erp/ (41 files and 29 tests copied
from the source), in this order, each as its own commit with its tests
running in MubinFlow's vitest: (1) import engine (csv, fields, checks) into a
data-import module that the existing people-core import uses; (2) approvals:
field-conditions, delegation-rules, fallback-chain, bulk-rules, then chain,
routing, sub-chains, expression as the ENGINE of a richer approval chain that
the existing request/inbox engine can call (conditions, branches, delegation,
bulk sign-off): keep the existing amount-only chains working as the default;
(3) arabic-numbers (amount in Arabic words) and arabic-values for letters and
cheques; (4) analysis engine, chart and types as the engine under
build-reports-builder's builder (adapter, not a rewrite); (5) pay elements
formula, calc, retro, proration, amounts (a formula language with retro pay)
behind a company policy, default off, headline figures unchanged; (6) SSO
claims and SCIM format helpers (pure), group rules (leave SAML libraries out
for now: write down the library licences and what is needed); (7) segregation
of duties matrix and access-review rules, customization field modes; (8) loan
schedule, fine deductions, journal-entry testing rules (jet-rules), signing
canonical and seal (the signature seal), webhook SSRF guard (extend url-guard
with a DNS check); (9) the small A1 drop-ins: jobs lease and schedule, chat
rules, leave tiers, vacancy calc, phone-clock calc; (10) the device protocol
and grouping into the attendance-device layer WITHOUT naming any device
vendor (generic adapter). For each: scrub client and system names, convert
money to fils, errors to EngineError, text to catalogues (en and ar), constants
into rule packs with source and status, add a screen or setting only where one
is needed (new files; other sessions edit nearby code), unit tests, Arabic
parity, audit entries; delete import/erp when done. Headline figures never
change. Each ported module registers like a normal module (24dm: everything on,
own pages).
