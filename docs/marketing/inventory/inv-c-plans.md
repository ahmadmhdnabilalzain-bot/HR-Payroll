# Inventory C: what the plans, specs, research and the owner verdict promise

Date: 2026-11-30. Tree read: `claude/affectionate-carson-0qoxdu` at 4978b77.
Read-only research; no code edited. Sources: `docs/superpowers/plans/` (17
plans and their build reports), `docs/specs/`, `docs/design/` (incl.
concepts/D and the owner verdict), `docs/research/`, `docs/ops/`,
`docs/decisions/`, `docs/demo/`, `apps/web/src/nav/areas/*.ts` (the live
nav registry) and `packages/*` exports. Crosswalks used as leads and
re-checked by grep: `docs/verification/2026-11-29-feature-inventory.md`,
`feature-gap-table.md`, `idea-coverage.md`, `docs/marketing/src/held-until-built.md`,
`docs/marketing/src/build.py` (PLANNED_NEXT, PLANNED_LATER) and the root
`LEDGER.md` (owner rulings).

## 1. Rules used (read first)

- **Status, one per row, precedence BUILT then PLANNED then FEASIBILITY.**
  - BUILT = a screen, package or route exists in THIS tree, checked by
    grep. The evidence column names the nav area id (registry file in
    `apps/web/src/nav/areas/` or a module `areas.ts`), a screen folder
    under `apps/web/src/`, a contract or API folder, or an engine file.
  - PLANNED = designed or promised in a plan, spec, ruling or build list,
    with no code in this tree.
  - FEASIBILITY = researched only (a `docs/research` note), not promised.
- **Layer, stated on every BUILT row.** W = browser demo screen on fictional
  data. A = server route with tests (`packages/api`, `packages/contract`).
  E = pure engine or package only. The web demo never calls the server
  (feature-inventory, "Read this first", point 1), so W+A means both
  exist, not that they are wired together. A BUILT row with layer E, A or
  PKG and no W has no screen and is tagged **NO-SCREEN**. Rows that need a
  human decision are tagged **UNCLEAR** and repeated in section 6.
- **Plans 10, 11, 14, 15, 17 and most of 16 are not in this tree as API
  code.** Only plans 1 to 9, 13 and the payables slice have API folders
  here. Plans 10 to 14 and 17 sit on `origin/claude/wip-api-plan-10`, `-11`,
  `-12`, `-13`, `-14`, `-17` (LEDGER 23d). `git branch -r --merged HEAD` does
  not list them, so they are not ancestors of this tree. Where the web demo
  built the same job by hand (OKRs, appraisals, calibration), the row is
  BUILT at layer W with a note.
- **Later rulings supersede plans.** In-app video (Plan 14) is replaced by
  meeting links (LEDGER 24bh). Plan 12 and 16 accounting hand-offs are
  replaced by 24ci and 24cj (accounting is built in; Xero and QuickBooks
  layouts removed). Data erasure is replaced by 24as and 24ak (records are
  kept). Those rows say so. `docs/demo/pending-features.md` (26 Nov) is
  stale and was not used for status.
- No compliance wording. Customer outcomes come from each source's own
  Goal, Does or Removes line.
- Source keys: `P<n>` = `docs/superpowers/plans/2026-11-2x-plan-<n>-*.md`
  (heading named); `SPEC x` = `docs/specs/2026-11-29-x.md`; `RES x` =
  `docs/research/…x.md`; `LEDGER` = root `LEDGER.md` (section number);
  `GAP id` = a feature-gap-table row; `INV n` = a feature-inventory row;
  `IDEA id` = an idea-coverage row; `V#` = owner verdict point in
  `docs/design/2026-11-27-owner-verdict.md`.

## 2. Main table

Counts (by script, rows 1 to 257): BUILT 152, PLANNED 95, FEASIBILITY 10.
Twelve rows carry UNCLEAR. Every nav area id cited was checked against the
registry.

| # | Feature | Module | Status | Layer and evidence | Customer outcome | Source |
|---|---|---|---|---|---|---|
| 1 | Employee directory, search, profile | People | BUILT | W+A; people.everyone, me.profile; api/src/people/employees.ts | Find anyone and open their file in one place | P3 T5; P4 T3; INV 1.01 |
| 2 | Salary and bank record with field protection and masking | People | BUILT | W+A; people.everyone; api people/redact.ts; ui/mask.ts | Sensitive fields stay hidden until someone chooses to show them | P3 T5; INV 1.05 |
| 3 | Profile-change requests and new-employee form | People | BUILT | W; people.profile-changes, people.new-employee, me.change-details | Staff correct their details; HR decides; no retyping | LEDGER 24ao; INV 1.03, 1.07 |
| 4 | Custom fields | People | BUILT | W; setup.custom-fields | Add company-specific fields without a developer | INV 1.11 |
| 5 | Company profile and letterhead | Setup | BUILT | W+A; setup.company; api company | One legal name and letterhead on every letter and file | P3 T4; INV 1.12 |
| 6 | Departments, cost centres, sites, positions | Org | BUILT | W+A; people.overview, people.positions, people.sites, people.centres; api department | See the company structure and cost by department | P3 T5; INV 1.13, 2.02, 2.03 |
| 7 | Org chart and reporting line ("who do I report to") | Org | BUILT | W; people.org, me.org (PNG/PDF export of the chart not found, LEDGER 23 gaps) | Everyone sees their line manager and reports | P10 T2 (14); V7 |
| 8 | Responsibilities per position | Org | BUILT | W; people/team/RoleSheet.tsx, setup.jobs | A position states what it is responsible for | V7 |
| 9 | Grades with step ("5C") beside every name; starting level by position | Org | BUILT | W; people.grades, me.grades, setup.grades | Grade shown next to the name everywhere | V8; docs/design/2026-11-27-ops-inventory.md gap 6 |
| 10 | Company guidelines list | Org | BUILT | W; me.guidelines, me.policies | Staff read company guidelines in the app | V8; INV 3.12 |
| 11 | Company by date (as-of view) | People | BUILT | W; desk/asof | See the company as it stood on any date | LEDGER 24n; IDEA U11 |
| 12 | Regulated-roles register | People | BUILT | W (sector option); regulated-roles/ | Licences of regulated jobs tracked | SPEC intel-people 1 |
| 13 | Probation tracking | People | BUILT | W+A; people.probation; engine employment pack | Know who is in probation and when it ends | P8 T1; INV 1.08 |
| 14 | Effective-dated records with full history | People | PLANNED | none; as-of view and audit trail only (GAP CH-13 PARTLY) | Full history of a record by date | GAP CH-13 |
| 15 | Employee categories incl. contingent staff | People | PLANNED | none; caption-only evidence (GAP CH-07 PARTLY) | Contingent staff as a type | GAP CH-07 |
| 16 | Multiple legal entities under one account | People | PLANNED | none; when a client has more than one entity | One login for several trade licences | GAP CH-06, PR-22; build.py PLANNED_LATER |
| 17 | Suspension as a lifecycle state | People | PLANNED | none; the warnings screen says it is not built | Suspend a person as a recorded state | GAP CH-08; held-until-built |
| 18 | Succession planning, talent pools, nine-box | Performance | PLANNED | none; bus-factor and career lattice exist but are not it | See who can step into a role | P10 T2 (13); GAP CH-17, PF-04 |
| 19 | Skills matrix | Performance | BUILT | W; people.skills, intel.skills, intel.my-skills | Know who holds which skills | P10 T2 (12) |
| 20 | Document vault with versions and expiry alerts | Documents | BUILT | W+A; people.documents-all, people.expiring, people.doc-expiry; api documents/ | Never miss an expiring visa or card | P7 T4; INV 3.02-3.03 |
| 21 | Company library with read and acknowledge receipts | Documents | BUILT | W+A; people.documents, people.policies, me.policies; api library/ | Know who has read each policy | P7 T5; P10 T8 |
| 22 | Letters from templates, English and Arabic, as PDF | Documents | BUILT | W+A; people.letters, setup.letters, requests.asks; api letters/ | Request a letter and type nothing | P7 T6-7; V11 |
| 23 | Letter template editor (create, edit, placeholders, signing chain) | Documents | BUILT | W; setup.letters, setup.request-templates | HR makes its own letter templates | V11b; INV 3.06 |
| 24 | Signing authority per letter type (HR manager, then GM) | Documents | BUILT | W; setup.who-signs, setup.sign-off | The employee never picks the signer | V10 |
| 25 | Verifiable letters: check code, QR on the check page | Documents | BUILT | W; people.letter-codes, people.letter-check, ui/QrCode.tsx | Anyone confirms a letter was issued | P11 F9 (letters only); LEDGER 24n U07 |
| 26 | Verifiable payslip PDF with QR | Documents | PLANNED | none; QR found only on letters (INV 18.20) | A payslip anyone can verify | P11 T6 (F9) |
| 27 | On-screen signing and signing links | Documents | BUILT | W; people.signing-profiles, people.signing-links, people.signing-link, people.signatures, me.sign | Sign on a phone with a typed name | LEDGER 20; INV 3.08 |
| 28 | Qualified electronic signature | Documents | FEASIBILITY | RES 2025-11-25 documents-module-feasibility (trust service provider) | Legally stronger signatures | RES documents-module-feasibility |
| 29 | Documents to read and sign stack | Documents | BUILT | W; me.documents-all, me.sign, people.waiting-hr | One stack of what to read or sign | V10; INV 3.14 |
| 30 | Government letters and PRO papers register | Documents | BUILT | W; people.gov-letters, people.pro-cases, setup.pro; pro/ | Track authority letters, owner and due date | V2; ops-inventory gap 8 |
| 31 | PRO share (case package and PRO portal link) | Documents | BUILT | W; pro/ (`#/pro/<token>`) | The PRO gets documents, comments and quotes in one link | LEDGER 24a |
| 32 | Document intelligence: attach a file, review draft, duplicate check | Documents | BUILT | W (demo reader on bundled samples only); docread/, people.docread, people.doc-intake | Less retyping from invoices and visa copies | SPEC document-intelligence; LEDGER 24a |
| 33 | Real OCR or document-AI reader | Documents | PLANNED | none; port exists; needs a service and data-protection check | Read arbitrary scans | SPEC document-intelligence; LEDGER 24a |
| 34 | Paper letters by courier, print and courier queue | Documents | BUILT | W; desk/courier, exitdocs/ | Track printed letters sent by courier | IDEA U31; INV 3.07 |
| 35 | Missing mandatory documents per employee; bulk generation; retention policies; handbook pack | Documents | PLANNED | none (GAP DL-02/08/09/10 PARTLY) | Spot gaps; issue in bulk | GAP DL-02, DL-08 to DL-10 |
| 36 | Per-class retention settings | Documents | BUILT | W+A; setup.privacy, setup.privacy-run; api documents retention | Set how long each class is kept | P7 T4; INV 3.13 |
| 37 | Privacy register and data requests (access only, no removal) | Documents | BUILT | W; setup.privacy-register, setup.privacy-requests | See and answer data requests; records are kept | LEDGER 24as, 24ak |
| 38 | Staff personal-data erasure | Documents | PLANNED | ruled OUT: records are kept (superseded) | n/a | GAP SC-08; LEDGER 24ak; P14 T9 erasure |
| 39 | Hiring requisitions with approval | Hiring | BUILT | W+A; people.requisitions, requests.hire, people.hiring-requests; api hiring/ | Ask for a hire; HR and GM sign off | P8 T3; V16 |
| 40 | Hiring budget per position; job description, criteria, timeline | Hiring | BUILT | W; people.hiring-budget, hirepol/ | Management sets a budget per position | V16 |
| 41 | Requisition templates (e.g. teller) with allowance breakdown, experience, nationality | Hiring | BUILT | W; recruiting/reqs.ts, hirepol/ | Standard requisitions in seconds | LEDGER 24cf; GAP RC-02 |
| 42 | Candidate pipeline, scorecards, interviews, offers, offer letters | Hiring | BUILT | W+A; people.board, people.rec-board, people.rec-interviews, people.offers, people.rec-offers; api offers/ | Hire from "we need a seat" to a joiner checklist | P8 T3-5; SPEC recruiting |
| 43 | Recruiting reports, source and time-to-hire, talent pool | Hiring | BUILT | W; people.rec-reports, recruiting/analytics.ts, recruiting/Pool.tsx | See which sources hire | SPEC recruiting |
| 44 | Referrals, referral bounty, agency tracker with guarantee period | Hiring | BUILT | W; people.referrals, requests.refer, desk/agency | Track referrals and agency placements | LEDGER 24i, 24k; IDEA I06, K01 |
| 45 | Offer to hire, onboarding checklist, first-weeks plan, joiners | Joining | BUILT | W+A; people.joiners, setup.checklists, desk/landing; api onboarding/ | New-hire plan visible to hire and manager | P8 T5; INV 4.01-4.03 |
| 46 | Job posting to boards and a careers page | Hiring | PLANNED | none (Plan 8 deferred); vacancies list is internal only | Post jobs to boards | P8 "Not in this plan"; GAP RC-06; INV 11.08 |
| 47 | CV parsing, AI matching and ranking, AI screening | Hiring | PLANNED | none; any ranking must show its basis and a person decides | Fewer hours reading CVs | GAP RC-07, AI-05; LEDGER 24e |
| 48 | Video interviews, skill assessments, background verification | Hiring | PLANNED | none; third-party connectors | Run checks inside the flow | GAP RC-08, RC-11 |
| 49 | Offer simulation and salary configurator | Hiring | PLANNED | none (GAP PR-20 PARTLY) | Test an offer before sending | GAP PR-20 |
| 50 | Exit flow: resignation, notice, clearance, leavers, access removal | Joining | BUILT | W+A; people.end, people.leavers, pay.exit; api exits/ | One exit path with legal dates from rules | P8 T6-7; LEDGER 24at |
| 51 | Final settlement document the leaver signs; termination routes | Joining | BUILT | W+E; pay.settlements, exitdocs/; engine settlement.ts, termination.ts | HR issues dues in one document; leaver signs | LEDGER 24cd, 24cc; INV N1-N4 |
| 52 | Exit interviews, knowledge capture, follow-up survey, alumni | Joining | BUILT | W; people.exit, intel.knowledge, intel.survey, intel.alumni | Learn why people leave; keep their knowledge | SPEC intel-people 2, 3, 10 |
| 53 | Transfers, moves, pay before joining | Joining | BUILT | W; people.transfers, pay.prior | Record team and site moves | INV 4.10-4.11 |
| 54 | Leave requests, types, policies, accrual, carry-over, blackout | Leave | BUILT | W+A+E; time.requests, setup.leave; api leave/; engine leave-accrual.ts | Employees request any leave type | P9 T2, T7; V9 |
| 55 | Leave balances, grants, comp-off, encashment, liability | Leave | BUILT | W; time.balances, time.grants, time.comp-off, time.encash, time.liability | Know balances and what is owed | INV 5.03-5.07 |
| 56 | Leave calendar, team availability, minimum cover | Leave | BUILT | W+A; time.cover, me.calendar, intel.clash | See who is away and whether cover holds | P9 T8 |
| 57 | Leave salary in advance (before a vacation) | Leave | BUILT | W; leaveadv/ | Ask for salary before a planned vacation | LEDGER 24cf; GAP LV-08 |
| 58 | Hourly leave, Bradford score, stress days | Leave | PLANNED | none (GAP LV-05, LV-12 PARTLY) | Finer leave rules | GAP LV-05, LV-12 |
| 59 | Two-way calendar sync with Google and Outlook | Leave | PLANNED | one-way ICS feed built; push adapters planned | Leave appears in the work calendar both ways | P13 T6; GAP LV-13; build.py PLANNED_LATER |
| 60 | Calendar feed (secret-URL ICS) | Leave | BUILT | W+A; setup.calendar-feeds; api calendar/feeds.ts | Subscribe to leave and dates in a calendar app | P13 C1 |
| 61 | Unjustified absence flag, half-day policy, absence records | Leave | BUILT | W; absence/, hrflags/, time.corrections | A no-show stays flagged until justified | LEDGER 24bj, 24bb |
| 62 | Attendance: web, phone, kiosk clock-in, geofence, one selfie and one fix | Attendance | BUILT | W+A; me.clock, time.phone, time.kiosk, clock/; api attendance/ | Check in from anywhere without a device | P9 T5; LEDGER 24r |
| 63 | Attendance register, punches to match, corrections | Attendance | BUILT | W+A; time.register, time.punches, time.corrections, time.clock-log | One log of who was where | P9 T5 |
| 64 | Rosters, shifts, swaps, branches, schedules, cover, planning | Attendance | BUILT | W+A; time.roster, time.plan, time.against, ops.schedules, ops.my-schedule, ops.shifts, ops.my-shifts; api time-rosters, time-swaps | Staff schedules are findable and publishable | P9 T4; V3; SPEC shifts-branches |
| 65 | Multi-branch pay and branch reports | Attendance | BUILT | W (demo screens only); pay.branches, reports.branches | See pay by branch | SPEC shifts-branches; INV 6.06 |
| 66 | Auto-rostering from skills, auto-replacement, bidding, swap guardrails | Attendance | PLANNED | none (GAP TA-08 NOT BUILT; IDEA G14 NOT BUILT) | Fill gaps without manual work | LEDGER 24e; GAP TA-08 |
| 67 | Timesheets, overtime review, payroll time inputs | Attendance | BUILT | W+A; time.overtime, time.crew, time.my-card; api time-timesheets | Only reviewed hours feed pay | P9 T6 |
| 68 | Overtime windows, tolerance, grace, breaks, validated-hours-only | Attendance | PLANNED | per-client policy (24cc); configuration, not features | Per-client overtime rules | GAP TA-09, TA-10, TA-12; LEDGER 24cc |
| 69 | Check-in records read by the pay computation | Attendance | PLANNED | none; build.py NOT_COMPUTED_OTHER says pay does not read them yet | Pay follows real attendance | LEDGER 24bj item 5 |
| 70 | Work-from-home settings, notice, consent, pause, summary | Attendance | BUILT | W+A; time.wfh, clock consent bar; api wfh*.ts | WFH hours with consent, no screen capture | P9 T9-10; INV 6.12-6.13 |
| 71 | Desktop agent evidence (activity sampler) | Attendance | BUILT | PKG, NO-SCREEN; packages/time-client/src/desktop-agent.ts, hourly-sampler.ts; API /v1/wfh | HR sees remote-hours evidence | P9 T11; held-until-built TA-15 (UNCLEAR: marketing moved it to held) |
| 72 | Attendance device integration (biometric, RFID) | Attendance | PLANNED | setup.devices is a settings page; no connector | Punches arrive from the client's devices | LEDGER 24by(4); GAP TA-03; build.py PLANNED_LATER |
| 73 | Face clock-in with liveness; QR attendance | Attendance | PLANNED | selfie photo exists without matching; QR none | Stronger identity at the door | GAP TA-04, TA-05; LEDGER 24r |
| 74 | Emergency roll-call by text, push or messaging app | Attendance | PLANNED | in-app roll-call is BUILT (intel.roll-call, intel.my-roll-call); outbound channels none | Account for everyone in an emergency | SPEC intel-ops 8; GAP TA-16 |
| 75 | Predictive absence analytics, time-theft claims | Attendance | PLANNED | none; warnings from attendance are built (INV N9) | Spot absence patterns | GAP TA-17, TA-18 |
| 76 | Monthly pay run, maker-checker, nobody signs twice | Payroll | BUILT | W+A+E; pay.run, pay.approve; api payroll/pay-runs.ts; engine payroll-pack | A traced, signed-off month | P5; P3 T7; INV 7.01 |
| 77 | Traced payslips, explanation in English and Arabic, not-computed list | Payroll | BUILT | W+A+E; pay.myslip, me.payslips; engine explain/ | Click any figure for the rule and source | P5 T7-8; INV 24.01-24.02 |
| 78 | Gratuity, final settlement, leave encashment in the engine | Payroll | BUILT | W+A+E; pay.settlements, pay.gratuity-provision; engine gratuity.ts, settlement.ts | Right dues at exit | P1 T5-6; INV 7.12-7.13 |
| 79 | Overtime, rest-day, holiday work pay lines | Payroll | BUILT | E+W; engine rules/payroll-pack.ts, time-pack.ts | Overtime paid from approved hours | P5 T4; INV 7.11 |
| 80 | Deductions with caps, loans and advances | Payroll | BUILT | W+E; pay.deductions, pay.loans, reports.loans | Deductions stay within the cap | P5 T6 |
| 81 | Corrections, salary revisions, off-cycle runs, past runs | Payroll | BUILT | W; pay.corrections, pay.revisions, pay.offcycle, pay.runs | Fix a signed run with a second check | INV 7.03-7.05 |
| 82 | Salary revisions with effective month and arrears on the server | Payroll | PLANNED | none server-side | Back pay computed by the engine | build.py PLANNED_NEXT |
| 83 | Salary change in the middle of a month (proration) | Payroll | PLANNED | none; one basic per month today | Split a month at a raise | GAP PR-10; build.py PLANNED_NEXT |
| 84 | Bonus runs and sales commission statements | Payroll | BUILT | W (amounts entered by people, not computed); pay.bonus, pay.commission | Record and sign off bonus and commission | INV 7.06-7.07 |
| 85 | Bonus amounts as an input to the pay engine | Payroll | PLANNED | none; the engine takes no input for them | Bonus flows into net pay | build.py PLANNED_NEXT; P10 T6 |
| 86 | Pay groups, pay elements, pay calendar, pay exclusions | Payroll | BUILT | W; setup.paygroups, setup.payelements, setup.calendar, setup.exemptions | Configure pay without code | INV 7.15-7.16 |
| 87 | Salary hold and release; red flag for no payment account; cut-off day | Payroll | BUILT | W; pay.hold, setup.calendar (cut-off day), hrflags/ | Nobody is paid into a bad account | LEDGER 24bj; INV N10-N11 |
| 88 | Checks before pay (pre-pay gate) | Payroll | BUILT | W (no API route here); pay.gate | Catch problems before sign-off | P11 F1 (T2) |
| 89 | What-if and rule-change replay of a past run | Payroll | BUILT | W+E; pay.what-if, setup.rule-change; engine preview.ts | Try a change on a copy; nothing saved | P1 T7; P11 F2 |
| 90 | Pay-structure sandbox, compensation slider, compensation planning | Payroll | BUILT | W; pay.sandbox, ip.slider, ip.me-slider, people.comp-plan | See a trade-off before proposing it | SPEC intel-pay 5 |
| 91 | Pension contributions for UAE nationals in the run | Payroll | PLANNED | shows "Not computed"; needs a primary source and sign-off | Pension on the payslip | GAP UC-02; build.py PLANNED_NEXT |
| 92 | ILOE premium, personal income tax | Payroll | PLANNED | ILOE status only (people.iloe); no premium | Insurance premium computed | GAP PR-24 |
| 93 | Sanction-deduction limit, alimony ranking, deduction basis recorded | Payroll | PLANNED | none; basis column is held until built | Lawful basis on each deduction | GAP PR-25, PR-26; held-until-built |
| 94 | Ramadan hours and 144-hour rule in pay | Payroll | PLANNED | calendar shows the hours; pay does not use them | Pay follows reduced hours | GAP PR-27 |
| 95 | Recurring scheduled earnings, selective payments, payable units (hourly, piece) | Payroll | PLANNED | none (GAP PR-29, PR-13, PR-17 PARTLY) | Quarterly pay items; hourly or piece pay | GAP PR-13, PR-17, PR-29 |
| 96 | Gig and contractor payments | Payroll | PLANNED | none; other payments exist (INV 8.12) | Pay non-employees outside payroll | GAP PR-31 |
| 97 | Multi-currency payroll and FX | Payroll | PLANNED | none; only if a client asks | Pay in other currencies | LEDGER 24cc; GAP PR-23 |
| 98 | Earned wage access (mid-month draw), opt-in | Payroll | PLANNED | none; opt-in only, not a headline | Advance on request | LEDGER 24cc; GAP LA-04 |
| 99 | Managed payroll as a service | Payroll | PLANNED | none; no ruling | Outsourced payroll | GAP PR-32 |
| 100 | Parallel-run comparison with the old system | Payroll | BUILT | W; setup.parallel | A measured match against current payroll | P17 T4 (P1) |
| 101 | Pay computed from stored records in the API | Payroll | BUILT | A; api payroll/compute.ts, run-load.ts | Server pay equals the demo to the fil | LEDGER 24av; SPEC api-pay-computation |
| 102 | WPS SIF generator, validator, routing codes, report | WPS | BUILT | W+E; pay.file, pay.advice; packages/wps | A checked salary file | P2 |
| 103 | File check before pay; bank rule profiles as data | WPS | BUILT | W; ip.wps, pay.file | Fix bad accounts before the file leaves | SPEC intel-pay 2 |
| 104 | Per-bank SIF layouts, EIF file, WPS 85 percent check | WPS | PLANNED | none; when the bank is known (24bc) | Bank-specific files | GAP WP-02, WP-04, WP-05; build.py PLANNED_NEXT |
| 105 | Exchange-house layouts (Lulu, Al Ansari) | WPS | PLANNED | none | Pay via an exchange house | GAP BP-03; build.py PLANNED_LATER |
| 106 | Record where the file went; payment status; labelled demo channel | WPS | BUILT | W+A+E; pay.run; engine payments/channels.ts, demo.ts; api payments/ | Honest record of the file's route | LEDGER 24cb; INV 8.05, 8.09 |
| 107 | Reconciliation of file results and rejected records | WPS | PLANNED | pasted results only | Rejected lines handled | GAP WP-07; build.py PLANNED_NEXT |
| 108 | Direct bank payment (host-to-host, bank API) with status and funds confirmation | WPS | PLANNED | none; per bank once known | Pay salaries from payroll through the bank | LEDGER 24by(2), 24bz; GAP BP-01, BP-02 |
| 109 | Salary cards, unbanked staff, international payments | WPS | PLANNED | none; not assumed (24as) | Pay staff without bank accounts | GAP BP-04, BP-07; INV 8.08 |
| 110 | Bank reconciliation (statement import, match, sign-off) | WPS | BUILT | W; pay.recon, reports.recon; recon/ | Match the bank statement; second signer | LEDGER 24a; INV 8.10 |
| 111 | Supplier payments, other payments (separate from payroll), payee account changes | WPS | BUILT | W+A; payables.payments; api payments/ | A second payment is never a payroll | LEDGER 24ba; INV 8.11-8.13 |
| 112 | Expense claims with receipts, mileage, per diem, VAT capture | Expenses | BUILT | W+A; pay.expenses, me.expenses; api expenses/ | Claims reimbursed through payroll | P6; INV 9.01 |
| 113 | Receipt capture, categories, policy checks, expense-to-account map | Expenses | BUILT | W+E; ledger.expense-map; engine ledger/expense-map.ts | A claim codes itself to the right account | P6 T3-4; LEDGER 24bn |
| 114 | Expense map API side (claims reaching the ledger) | Expenses | PLANNED | note only; API claims do not reach the ledger | Server claims post to the ledger | SPEC expense-map-api-note |
| 115 | Business travel, tickets, per diem settler | Expenses | BUILT | W; people.travel, ip.travel, ip.me-travel | Travel requests and settlement | SPEC intel-pay 8; P16 F8 (travel only) |
| 116 | Air ticket entitlement and claims | Expenses | PLANNED | none; dependants allowance only | Track and claim tickets | build.py PLANNED_NEXT; GAP LA-05 |
| 117 | Company cars, fines, Salik, reminders, fleet report | Fleet | BUILT | W; fleet.vehicles, fleet.fines, fleet.reminders, fleet.report, fleet.mine | Cars, fines and deductions in one place | SPEC fleet; LEDGER 24a |
| 118 | Fuel and maintenance anomaly detector | Fleet | BUILT | W; desk/fuel | Flag odd fuel lines | IDEA K03 |
| 119 | Corporate cards (issuer-neutral, limits, freeze) | Finance | PLANNED | none; partner port only; regulated product | Spend controls on cards | P16 F9 (T10); GAP EX-05 |
| 120 | Card auto-freeze | Finance | PLANNED | connector | Freeze on policy breach | IDEA I13 |
| 121 | Supplier master, bills, bank-change verification, statement check | Finance | BUILT | W+A; payables.suppliers, payables.bills, payables.statement; api payables/ | Pay the right supplier once | P16 F1, F3; LEDGER 24aa |
| 122 | Purchase orders, goods receipts, three-way match | Finance | PLANNED | engine ledger/match.ts only; no PO screen or route | Match order, receipt and bill | P16 F2; GAP EX-10; build.py PLANNED_LATER (UNCLEAR: engine only) |
| 123 | Due calendar, payment proposals and batches as export files | Finance | BUILT | W+A; payables.payments; api payments/ | Payment run proposals without moving money | P16 F4 |
| 124 | Projects, clients, billable time, client invoices (receivables) | Finance | PLANNED | none | Bill clients from time and expenses | P16 F5, F7; GAP EX-09, TA-14 |
| 125 | Budgets by department, project, category with commitments | Finance | PLANNED | cost-and-budget report exists (reports.cost-budget); commitments none | Over-budget alerts | P16 F6 |
| 126 | Spend reports, leak and copy checks | Finance | PLANNED | cost reports only | Spend visibility | P16 T12 |
| 127 | Double-entry sub-ledger, posting rules, hash-chained journals | Finance | BUILT | W+A+E; ledger.journals, ledger.chart, ledger.trial, ledger.matrix, ledger.periods; api ledger/; engine ledger/ | Auditors can test one set of entries | docs/decisions/2026-11-29-ledger.md; SPEC finance-bookkeeping |
| 128 | Payroll journal posting; journal export with client account mapping | Finance | BUILT | W+A; reports.journal, setup.gl; api ledger/gl-batch.ts | A paid run posts once and ties to the GL | LEDGER 24bx; INV 20.06 |
| 129 | Ledger reports, close checklist, auditor pack | Finance | BUILT | W+A+E; reports.recon, reports.audit; engine ledger/report-*.ts; api ledger-reports | Trial balance to P&L to close | SPEC finance-bookkeeping slice D; INV 18.12 |
| 130 | Month-end accruals, depreciation, prepayments | Finance | BUILT | A+E, NO-SCREEN; api ledger/accrual-store.ts, month-end*.ts; engine accrual*.ts | Year-end lump booked by hand goes to zero | SPEC finance-bookkeeping slice E (UNCLEAR: screen unverified) |
| 131 | VAT tax analysis per bill line (sub-ledger mode) | Finance | BUILT | A+E; contract ledger-tax.ts; engine ledger/treatment.ts | Net, VAT and tax code per line, exported | SPEC finance-bookkeeping slice C1 |
| 132 | VAT 201 return, VAT ledger, TRN checks | Tax | BUILT | E, NO-SCREEN; engine vat/box201.ts, tax/vat201.ts | A worked VAT 201 to type into the portal | P12 F1-F6 (UNCLEAR: no route, no screen) |
| 133 | Employee-expense input-VAT rule pack (Decision 17) | Tax | BUILT | E, NO-SCREEN; engine rules/employee-expense-vat-pack.ts | Know which staff expenses recover VAT | P12 F3 |
| 134 | Corporate tax worksheet | Tax | BUILT | E, NO-SCREEN; engine rules/ct-pack.ts, tax/corporate-tax.ts | Tax estimate from entered figures | P12 F7 |
| 135 | E-invoicing readiness tracker, deadlines, fine exposure | Tax | BUILT | E, NO-SCREEN; engine rules/einvoicing-pack.ts, tax/einvoicing.ts, ledger/einvoice-scope.ts | Know your e-invoicing dates | P12 F8; SPEC slice-f-einvoice-ports |
| 136 | E-invoice send and receive through an accredited provider; received matching | Tax | PLANNED | ports only; no provider, no screen | Exchange e-invoices | P12 F9-F10; SPEC slice-f-einvoice-ports |
| 137 | Screens for VAT 201, corporate tax, purchase-order matching | Tax | PLANNED | calculations exist, no screen | See and export the return | build.py PLANNED_LATER |
| 138 | VAT engine in books mode (recovery, ratios); books mode itself | Tax | PLANNED | later; sub-ledger mode first | SME books | SPEC finance-bookkeeping slice C2; decisions ledger |
| 139 | Corporate-tax disallowed-expense flags | Tax | PLANNED | none (needs ledger) | Flag non-deductible spend | IDEA J05; LEDGER 24j |
| 140 | Named accounting connectors (Zoho, QuickBooks, Xero, Wafeq, Tally) and ERP (SAP, Oracle, Dynamics, Odoo) | Finance | PLANNED | superseded: accounting is built in (24ci, 24cj); ERP when named | Hand-off to the client's system | P16 F10; GAP IA-02, IA-03 |
| 141 | ERP and accounting settings pages (say nothing is connected) | Setup | BUILT | W; setup.erp, setup.gl, setup.teams | Preview what would be sent | INV 20.05 (partial) |
| 142 | Chat-message cards to Teams or Slack | Setup | PLANNED | setup.teams is a settings page only | Decisions notified in the client's chat | P13; GAP IA-06 |
| 143 | KPI library, my KPIs, goals with check-ins | Performance | BUILT | W+A; setup.kpis, me.kpis, people.goals; api goals/ | Set and track KPIs | P10 T3; P8 T8 |
| 144 | OKRs: company, department, personal, tree, dashboard, quarterly review | Performance | BUILT | W; okr.company, okr.me, okr.checkins, okr.departments, okr.tree, okr.dashboard, okr.review, reports.okr, me.okr | See how work connects to company goals | SPEC okr |
| 145 | Appraisal cycles (self, manager) and my appraisal | Performance | BUILT | W; people.appraisals, me.appraisal, me.team-reviews | Run reviews in one place | P10 T4 |
| 146 | 360 peer reviews | Performance | PLANNED | none | Multi-rater feedback | P10 T4; GAP PF-03; build.py PLANNED_LATER |
| 147 | Calibration and sign-off | Performance | BUILT | W; people.calibration | Calibrate ratings fairly | P10 T5 |
| 148 | Rating scales as company parameters | Performance | PLANNED | none found (UNCLEAR) | Company-defined scales | P10 T1 |
| 149 | Appraisal-to-bonus proposals into pay inputs | Performance | PLANNED | none; bonus runs are typed by people | Bonus proposals from reviews | P10 T6; GAP PF-06 |
| 150 | Performance improvement plans | Performance | PLANNED | none | Documented improvement path | GAP PF-08 |
| 151 | Training catalogue, assignments, completion, certifications, mandatory-training compliance | Learning | BUILT | W (records and counts; no authoring or booking); people.training, desk/safety | Record who is trained | P10 T7; INV 13.01 (UNCLEAR: partial) |
| 152 | Course content library, booking, AI course authoring | Learning | PLANNED | none | Host courses | GAP LD-01, LD-04 |
| 153 | Policy acknowledgement tracking | Learning | BUILT | W+A; people.policies, me.policies | See who acknowledged a policy | P10 T8 |
| 154 | Recognition, kudos feed, rewards | Engagement | PLANNED | none | Peer recognition | P10 T8 (11); GAP SE-04 |
| 155 | Pulse survey results with minimum group size; weekly pulse | Engagement | BUILT | W (no eNPS, no survey builder); people.surveys, me.pulse, intel.pulse | Know how people feel | P10 T9; INV 14.01-14.02 |
| 156 | eNPS and survey builder | Engagement | PLANNED | none | Build and score surveys | P10 T9; GAP SE-03; build.py PLANNED_LATER |
| 157 | Anonymous concerns line, whistleblower channel (flow only) | Engagement | BUILT | W; me.concern, intel.concerns | Raise a concern without a name | SPEC intel-people 4 |
| 158 | Warnings from attendance and written warnings | Performance | BUILT | W; people.warnings | Warning letters held in the system | LEDGER 24cc; RES uae-warnings-discipline |
| 159 | Safety incidents, report an incident | Safety | BUILT | W; people.incidents, me.report-incident, reports.safety-incidents | Record and report incidents | INV 19.10 |
| 160 | Flexible benefits and benefits enrolment | Benefits | PLANNED | none; if a client has a scheme | Choose benefits | GAP BN-02 |
| 161 | Health insurance cover, ILOE status | Benefits | BUILT | W; people.insurance, people.iloe | See cover and status per person | INV 10.01-10.02 |
| 162 | Insurance marketplace, telehealth, pharmacy, wellness, fitness | Benefits | PLANNED | ruled "not ours" (24cc) | n/a | GAP BN-04, BN-05, SE-08 |
| 163 | Emiratisation tracker, optimiser, Nafis rules | UAE | BUILT | W+A+E; people.emiratisation, intel.emiratisation; api emiratisation/; engine rules/emiratisation-rules.ts | Know whether you must hire more | P7 T2; LEDGER 24bt |
| 164 | Visas, residence papers, due dates, checks | UAE | BUILT | W; people.visas, people.compliance, people.calendar | One due-date list | INV 19.03 |
| 165 | Deadline calendar with late alerts and ICS | UAE | BUILT | E+W; engine deadlines/; people.calendar | Know what is due and when | P11 F3 (T3, T5) |
| 166 | Compliance score with fine exposure | UAE | PLANNED | none found (INV 18.20) | A single readiness figure | P11 F5 |
| 167 | Gratuity liability report and live ticker | UAE | BUILT | W; reports.gratuity-liability, ip.liability, pay.gratuity-provision | Know the liability at any date | P11 F7; SPEC intel-pay 1 |
| 168 | Other UAE pension schemes, GCC nationals' social security, DEWS | UAE | PLANNED | none | Other pension schemes | GAP UC-03, UC-04, GS-09; build.py PLANNED_LATER |
| 169 | MOHRE portal filing, labour card transactions | UAE | PLANNED | PRO's job; we hold the record | n/a | GAP UC-05, UC-07; LEDGER 24cc |
| 170 | Statutory report templates (labour, social insurance forms) | UAE | PLANNED | when a primary source is obtained | Filing forms | GAP AN-07 |
| 171 | Heat midday-break evidence | UAE | PLANNED | MOHRE text not read | Evidence of the schedule | IDEA I11; LEDGER 24i |
| 172 | Owner brief, board report, executive and HR dashboards | Reports | BUILT | W; reports.owner-brief, reports.board-pack, reports.dashboard-exec, reports.dashboard-hr | Founder or chairman sees the whole status | P11 F4; V22 |
| 173 | Payroll reports (summary, cost by dept, register, trend, variance, forecast) | Reports | BUILT | W; reports.summary, reports.departments, reports.files, reports.trend, reports.variance, reports.forecast, reports.employer-cost, reports.overtime | Every report opens | P11 F7; V14 |
| 174 | People reports (headcount, leave, nationalities, expiry) | Reports | BUILT | W; reports.headcount, reports.leave, reports.nationality, reports.documents | Standard people reports | INV 18.04 |
| 175 | Report catalogue, analysis builder, templates and saved views, ask for a report in words | Reports | BUILT | W; reports.all, reports.analysis, reports.templates, reports.ask | Find or build any report | P11 F6; INV 18.06-18.10 |
| 176 | Scheduled report delivery by email; client-built reports with sharing | Reports | PLANNED | none | Reports arrive on a schedule | P11 F6; build.py PLANNED_NEXT; GAP AN-02, AN-03 |
| 177 | Every report and document as an official PDF with letterhead, CSV and Excel | Reports | BUILT | W; apps/web/src/pdf/report.ts, pdf/engine/ | Print or download an official document | V15; LEDGER 24a, 24bw |
| 178 | Inspection pack, error-remedy record, anomaly checks | Reports | BUILT | W; reports.inspection, reports.error-remedies, reports.anomalies | One pack for an inspector | P11 F8; INV 18.08-18.09 |
| 179 | Evidence locker and audit-readiness checklist | Reports | PLANNED | data room exists (intel.room); locker not found (UNCLEAR: overlap) | Evidence in one place | P11 F10 |
| 180 | Investor and board data room; ESG workforce report; pay equity | Reports | BUILT | W; intel.room, intel.esg, intel.pay-equity | Evidence for boards and investors | SPEC intel-people 8, 9; intel-workforce 4 |
| 181 | Embedded BI; predictive attrition | Reports | PLANNED | none | BI tool link | GAP AN-04, AN-05 |
| 182 | Cash-flow forecast from bank balance | Reports | PLANNED | payroll forecast built (reports.forecast); bank-balance version needs a connector | Forecast cash for payday | IDEA I12 |
| 183 | Decision log, sign-off speed, approval routing and latency | Reports | BUILT | W; intel.decisions, intel.latency, intel.routing, reports.sign-offs | See where approvals stall | SPEC intel-governance 5, 6 |
| 184 | Home: priorities by urgency, role-specific Home, GM board | Home | BUILT | W; apps/web/src/home/, home/board | Open the app and see what to do | V2, V19 |
| 185 | Notifications and decisions open the root item with history | Home | BUILT | W; item/History.tsx, item/ItemLink.tsx | Never a dead notification | V18, V20 |
| 186 | Item next steps: assign, ask, remind, escalate, message, create task | Home | BUILT | W; item/NextSteps.tsx, item/steps.ts | No phone call to chase | V21 |
| 187 | Sign-in with named people; "Demo: switch person"; chairman view | Access | BUILT | W; demo/sign-in.ts, shell/RoleMenu.tsx, nav/seats.ts (chairman_readonly) | Every action belongs to one person | V1, V22 |
| 188 | Request access or a role change | Access | BUILT | W; requests.access, setup.access-requests | Employees ask through a signing chain | V1 |
| 189 | Users, invites, roles, seats, separation of duties, access review | Access | BUILT | W+A; setup.users, setup.roles, setup.who, setup.separation, setup.review | Right access, reviewed | P3 T4; INV 21.01-21.02 |
| 190 | Sign-off rules, who signs what, delegation (cover while away) | Access | BUILT | W; setup.rules, setup.who-signs, setup.cover, requests.cover | Approval follows department and role | V10, V19 |
| 191 | Drag-to-delegate in who-signs | Access | PLANNED | none | Delegate by dragging | IDEA U17; docs/design/2026-11-30-ui-program.md |
| 192 | Step-up approval for IBAN and urgent bonus changes | Access | BUILT | W (flow only); intel.stepup | A second confirmation on risky changes | SPEC intel-governance 2 |
| 193 | Ghost-employee and payroll-fraud detector | Access | BUILT | W; intel.fraud | Catch duplicate bank accounts | SPEC intel-governance 1 |
| 194 | Audit trail, hash chain, verify, undo log | Access | BUILT | W+A; reports.audit; api audit/; auditdiff/ | Tamper evidence; every action undoable | P3 T3; INV 21.05, 24.07 |
| 195 | MFA, SSO (OIDC), sessions | Access | BUILT | A+W; setup.signin; api sso/, auth/ | Sign in with the company identity provider | P13 S1 (T7); INV 21.03-21.04 |
| 196 | Auditor access (time-boxed, read-only) | Access | BUILT | W; setup.auditor | Give an auditor read-only access | INV 21.08 |
| 197 | API keys with scopes and rotation; outbound signed webhooks | Integrations | BUILT | W+A; setup.keys, setup.hooks; api apikeys/, webhooks/ | Integrate other systems safely | P13 H1, K1 |
| 198 | Developer surface: OpenAPI and developer guide | Integrations | BUILT | A; contract openapi.ts, developer-guide.ts; api routes/channels-developer.ts | Developers integrate from a guide | P13 D1 |
| 199 | Notification service, preferences, quiet hours, templates | Integrations | BUILT | A; contract notifications.ts; api channels/ | Be told where you already are | P13 N1-N3 |
| 200 | WhatsApp approvals; decisions by message | Integrations | BUILT | W+A (mock channel; nothing connected); setup.whatsapp; api whatsapp/ | Sign off from a message | P13 W1; INV 24.14 |
| 201 | Email-in with human review inbox | Integrations | BUILT | W+A; setup.email-in; api inbound/ | Forward an email and it becomes an item | P13 E1 |
| 202 | Data import: file check with row findings | Import | BUILT | W (checks a sample file; does not load or roll back); setup.import | A customer live in days | P17 T1-2 (partly); INV 1.18 (UNCLEAR) |
| 203 | Import commit, rollback by batch, bulk employee import and export | Import | PLANNED | none | Load real data safely | P17 T3; GAP CH-03, AD-06; build.py PLANNED_NEXT |
| 204 | Prior-payroll import with opening balances | Import | PLANNED | none; removed from the sheet after the drop test | Mid-year switch | GAP CH-04; held-until-built |
| 205 | Intranet pages, directory, celebrations | Comms | PLANNED | announcements and Home anniversary exist; pages and directory not | Company news inside the app | P17 N1; GAP SE-02; INV 15.07 |
| 206 | Announcements | Comms | BUILT | W; ops.announcements | Company-wide notices | V4; INV 15.03 |
| 207 | In-app messages between staff (direct threads, votes, read marks) | Comms | BUILT | W; me.messages; messages/ | Less email between staff | V4; INV 15.01 |
| 208 | Ops "Messages" entry in the Time area | Comms | PLANNED | registry status `planned`, not reachable (UNCLEAR: duplicates me.messages) | Alternate entry to messages | apps/web/src/nav/areas/operations.ts (ops.messages) |
| 209 | Team chat: channels, mentions, files, moderation, retention | Comms | PLANNED | none | Group chat inside the product | P17 T6; INV 15.09 |
| 210 | Tasks with comments and checklists; my tasks; team today | Comms | BUILT | W+A; ops.tasks, ops.my-tasks, ops.team-today, ops.attendance; api tasks/ | GM sees what everyone is doing today | P8 T2; V5, V6 |
| 211 | HR help desk, staff requests, request catalogue, waiting on HR | Comms | BUILT | W; people.helpdesk, requests.asks, me.ask, people.staff-requests, people.waiting-hr | Staff raise requests; HR sees the queue | V10, V11; INV 16.01-16.09 |
| 212 | Meeting links from the client's meeting tool (calls.provider) | Comms | BUILT | W; absence/calls.ts, absence/StartCall.tsx | Start a call from an absence in the client's own tool | LEDGER 24bh, 24bb (UNCLEAR: owner lists it as a wish; it is built) |
| 213 | In-app video meetings with lobby and recording | Comms | PLANNED | superseded by 24bh (no in-app video); code on wip-api-plan-14 only | Meet inside the product | P14 MT2-MT5 |
| 214 | Meeting transcript, quote-anchored summary, action items to tasks | Comms | PLANNED | none; AI assistant later as a paid extra | Minutes and tasks without typing | P14 MT6-MT8; LEDGER 24bh; GAP AI-04 |
| 215 | Meeting recording consent, retention, telecom position | Comms | FEASIBILITY | RES meetings-feasibility; telecom position unconfirmed | Safe recording | RES 2025-11-25 meetings-feasibility |
| 216 | Governed AI assistant (read tools, proposals into the approval queue, citations) | AI | PLANNED | none; no model call anywhere | Ask questions of company data | P17 A1-A5; INV 22.01, 22.07; GAP AI-01 |
| 217 | Rule-based Find a screen, paste a request, concierge, policy lookup | AI | BUILT | W; desk/concierge, desk/paste, reports.ask, me.policies | Find the right screen from a few words | INV 1.20, 18.10; IDEA G12 |
| 218 | Connectors to Claude, ChatGPT, MCP server; AI app builder | AI | PLANNED | none | Reach data from AI tools | GAP AI-06, AI-07 |
| 219 | Social media insights (Instagram, X, TikTok, Snapchat) | Insights | PLANNED | none; Plan 15 was never built | Employer-brand numbers beside hiring | P15 I1-I5; INV 18.19 |
| 220 | Website insights (GA4, Search Console, cookieless pixel, UTM) | Insights | PLANNED | none | Tie traffic to applications | P15 I6, I8 |
| 221 | Insight alerts, scheduled insight reports, post publishing | Insights | PLANNED | none | Weekly insight report | P15 I9-I10 |
| 222 | Social platform access paths (LinkedIn, aggregators, X cost, app review) | Insights | FEASIBILITY | RES social-insights-feasibility | Know the approval risk first | RES 2025-11-25 social-insights-feasibility |
| 223 | Website analytics options and privacy points | Insights | FEASIBILITY | RES website-insights-feasibility | Choose a tracking option | RES 2025-11-25 website-insights-feasibility |
| 224 | Remote-work tracking design (consent, no screenshots) | Attendance | FEASIBILITY | RES remote-work-tracking-feasibility; applied in row 70 | Lawful remote hours | RES 2025-11-25 remote-work-tracking-feasibility |
| 225 | IT requests, stock, equipment, IT dashboard | IT | BUILT | W; it.requests, it.stock, it.assets, it.report, reports.it-dashboard | IT sees no pay | LEDGER 24a; INV 17.01-17.08 |
| 226 | Housing and beds, kit and uniform, contractor signals, site passport, case binder | Operations | BUILT | W (sector options); intel.housing, intel.ppe, intel.my-kit, intel.contractors, intel.passport, intel.binder | Field-workforce records | SPEC intel-ops 7, 9, 10; intel-governance 3, 4 |
| 227 | Bus-factor, skills graph, ramp-up, 1-on-1 brief, clash check, role-creep | Intelligence | BUILT | W; intel.bus-factor, intel.skills, intel.ramp, intel.one-on-one, intel.clash, intel.role-creep | Spot single points of failure | SPEC intel-ops 1-6 |
| 228 | Labour-law what-if, org-merge sandbox, law watch, commission hold-back, recurring-charge finder, career lattice, dependants | Intelligence | BUILT | W; intel.whatif, intel.org-merge, intel.law, ip.holdback, ip.recurring, ip.lattice, ip.dependants | Decisions with cited figures | SPEC intel-workforce, intel-governance 7, intel-pay |
| 229 | Regulated exits, decision log, retention prompts | Intelligence | BUILT | W; intel.exit, intel.decisions, intel.retention | Learn from exits and decisions | SPEC intel-people |
| 230 | Desk modules: week, dates with cover, trees, bonus drafts, equity, vendors, safety training, as-of | Intelligence | BUILT | W; apps/web/src/desk/ (week, dates, trees, bonus, equity, vendors, safety, asof, table) | Smaller daily jobs removed | IDEA batch 2 |
| 231 | Ideas 8, 18, 19 of the owner's first list | Intelligence | PLANNED | unnamed in the ledger; nothing to build from (UNCLEAR) | n/a | IDEA G08, G18, G19 |
| 232 | Hiring ROI, recharge splitter, sales quota balancer, duplicate-work radar, meeting cost | Intelligence | PLANNED | need a connector or the ledger | Cost and revenue per head | IDEA H07, H09, J11, K13, I15 |
| 233 | Residence-validity, renewal census, policy-versus-practice, salary radar, desk optimiser, temp dispatch | Intelligence | PLANNED | held by an open legal gate | n/a until the advisor decides | IDEA G03-G05, H10, H13, K11 |
| 234 | Salary and tenancy proof (open finance) | Intelligence | PLANNED | verified letters only | Proof for bank products | IDEA H11 |
| 235 | Building systems, door control, lone-worker alerts | Intelligence | PLANNED | connector | n/a | IDEA K12 |
| 236 | Tenant configuration: sector profiles, rule packs, module flags per client | Setup | BUILT | PKG+W; packages/tenant/; setup.rule-packs | One product configured per client | SPEC tenant-configuration; LEDGER 24m |
| 237 | Rule packs with source and status; rule-change preview | Setup | BUILT | E+W; engine rules/; setup.rule-packs, setup.rule-change | Each rule shows its source | P1 T7; INV 21.11 |
| 238 | Hospitality and logistics seed profiles | Setup | PLANNED | deferred ("not built now") | Sector pack for other industries | LEDGER 24w; held-until-built AD-05 |
| 239 | Data location setting | Security | BUILT | W (a stated choice only); setup.location | State where data should live | INV 21.09 |
| 240 | Live error monitoring and uptime routes | Ops | BUILT | PKG+A; packages/monitor; api /healthz, /readyz | Know when it breaks | docs/ops/monitoring-runbook.md section 1 (sending to a real server not run) |
| 241 | Deploy kit, backups, restore test, key management | Ops | BUILT | A; deploy/ | Run the API in a container | docs/ops/ops-kit-report.md |
| 242 | Pen test, KMS, key rotation, WAF, email verification, TLS in the kit | Ops | PLANNED | listed under "Not done (open)"; owner chose an in-house review (24bd) | Production hardening | docs/ops/security-checklist.md |
| 243 | UAE hosting, SOC 2 or ISO 27001, single sign-on screens | Ops | PLANNED | not built; the bank hosts it (24bd) | Procurement requirements | docs/demo/pending-features.md (stale list); LEDGER 24bd |
| 244 | Multi-tenant isolation, row-level security, per-tenant keys | Platform | BUILT | A; api db/, tenant/, crypto/ | One company never sees another's data | P3 T2; docs/ops/security-checklist.md |
| 245 | Arabic and English with right-to-left layout; Arabic PDFs | Platform | BUILT | W; i18n/, pdf/engine; top-bar Arabic switch | Use the product in Arabic | P4; LEDGER 24bz, 24bw |
| 246 | Native review of the Arabic wording; Arabic leak sweep | Platform | PLANNED | not done; Arabic marked advisor-checked only | Reviewed Arabic | build.py PLANNED_LATER; docs/design/2026-11-30-ui-program.md |
| 247 | Hide amounts switch across screens, PDFs, exports | Platform | BUILT | W; ui/mask.ts | Show the screen without exposing pay | INV 21.13 |
| 248 | Four themes (Paper, Ink, Sunlit, OLED), density control | Design | BUILT | W; theme/tokens.css, theme/ThemeProvider.tsx, prefs/ | Readable in bright rooms and on phones | ui-program workstream 1; IDEA U10, U32 |
| 249 | Command palette that runs actions; undo toasts; Why this number drawer | Design | BUILT | W; shell/CommandPalette.tsx, shell/actions/, components/explain | Do the job from the keyboard; undo anything | LEDGER 24n; IDEA U01, U03, U05 |
| 250 | Copy chart as slide; inline spreadsheet mode; split-screen document check; See what changed on net pay; auto-fix chips | Design | BUILT | W; ui/chartExport.ts, grid/, docread/, netchange/, autofix/ | Fewer steps on daily screens | IDEA U08, U09, U12, U19, U22 |
| 251 | Home shrunk to one screen, KPI sparklines, hero fold, Ask field, role quick actions, phone everyday tiles | Design | PLANNED | UI program in progress on 30 Nov (UNCLEAR: partly landed) | Home that shows decisions first | docs/design/2026-11-29-uae-visual-benchmark.md section 8; ui-program |
| 252 | Event modes, undo drawer, focus tunnel, onion profiles, context pill, empathetic mode, smart empty states | Design | PLANNED | none found by grep | Calmer, shorter flows | IDEA U18, U21, U23, U24, U27, U29, U33 |
| 253 | Competitor feature catalogues (Keka, Bayzat, owner-supplied list) used for the gap table | Research | FEASIBILITY | docs/research competitor notes; GAP table 241 rows | Know what rivals list | RES competitor-features-a/b/b2/b3; keka and bayzat inventories |
| 254 | Salary payment lifecycle, petty cash and card controls | Research | FEASIBILITY | RES payment-lifecycle-petty-cash-erasure; petty cash not built | Honest payment record; petty cash practice | RES 2026-11-29 payment-lifecycle-petty-cash-erasure |
| 255 | WhatsApp message pricing, SAML SSO, TDRA messaging rules | Research | FEASIBILITY | RES channels-feasibility; OIDC SSO built, SAML not | Know cost and approvals first | RES 2026-11-26 channels-feasibility |
| 256 | Primary-source notes: WPS, GPSSA, labour law, PDPL, VAT and e-invoicing, Emiratisation and Nafis, exit and termination | Research | FEASIBILITY | docs/research (WPS primary, gpssa-primary, labour-law-primary, pdpl-primary, vat-einvoicing-primary, emiratisation-nafis-gcc, uae-exit-and-termination); feed rule packs | Rules each carry a source and status | RES files named |
| 257 | UAE spend and AP specialists (cards, bill pay); integrate, do not issue cards | Research | FEASIBILITY | RES uae-spend-ap-specialists | Partner, not issuer | RES 2025-11-25 uae-spend-ap-specialists |

## 3. Owner verdict, points 1 to 24 (27 Nov 2026)

"Not a feature" marks points that state a bar, not a screen.

| Point | Ask | Status | Evidence |
|---|---|---|---|
| 1 | Sign in as a named person; request a role | BUILT | demo/sign-in.ts, shell/RoleMenu.tsx, requests.access |
| 2 | HR Home ordered by urgency | BUILT (Home shrink still in progress) | home/board; people.gov-letters |
| 3 | Staff schedules findable | BUILT | ops.schedules, time.roster |
| 4 | In-app chat instead of email | BUILT for direct threads; group chat PLANNED | me.messages; P17 T6 |
| 5 | GM sees what everyone does today | BUILT | ops.team-today, ops.tasks |
| 6 | Operations beyond HR and payroll | BUILT | ops.* (ten areas, one planned) |
| 7 | Org chart; responsibilities per position | BUILT | people.org, me.org, RoleSheet.tsx |
| 8 | KPIs, guidelines, grades beside names | BUILT | me.kpis, me.guidelines, people.grades |
| 9 | Request maternity and every leave | BUILT | time.requests, setup.leave |
| 10 | Letter signing authority fixed by letter type | BUILT | setup.who-signs |
| 11 | Letters: pick from drop-downs, type nothing | BUILT | requests.asks, setup.request-templates |
| 11b | HR creates and edits templates | BUILT | setup.letters |
| 12 | Competitor study; "very basic" | Not a feature (research done) | docs/research competitor notes; gap table |
| 13 | Many things missing | Not a feature | docs/verification feature-gap-table |
| 14 | Reports clickable | BUILT | reports.all and about 40 report areas |
| 15 | Every report and document as an official PDF | BUILT | pdf/report.ts, pdf/engine |
| 16 | Hiring budget; requests with JD, criteria, timeline | BUILT | people.hiring-budget, people.hiring-requests |
| 17 | Premium bar | Not a feature (UI program of 30 Nov in progress) | docs/design/2026-11-30-ui-program.md |
| 18 | GM dashboard errors clickable with problem and solution | BUILT | item/ |
| 19 | Right item to the right person | BUILT | setup.rules, nav/seats.ts |
| 20 | Every notification opens the root with history | BUILT | item/History.tsx |
| 21 | "And then what": next step, who, by when | BUILT | item/NextSteps.tsx |
| 22 | Purpose; chairman monitors the whole status | BUILT | seats chairman_readonly, reports.owner-brief |
| 23 | HR, payroll and Operations scope | BUILT | ops.* |
| 24 | The stake | Not a feature | n/a |

## 4. Designed or promised but never built

- Plan 14 entirely (in-app video, lobby, recording, transcript, summaries);
  superseded by meeting links (24bh).
- Plan 15 entirely (social and website insights).
- Plan 16: purchase orders and receipts (engine match only), projects and
  client invoicing, budgets with commitments, corporate card port,
  accounting hand-offs (superseded by 24ci).
- Plan 17: team chat, intranet pages, assistant (A1 to A5), import commit
  and rollback.
- Plan 10: 360 reviews, succession readiness, rating scales, recognition
  feed, eNPS, appraisal-to-bonus proposals, mandatory-training compliance.
- Plan 11: verifiable payslip QR, compliance score, evidence locker,
  scheduled exports.
- Plan 12: no route or screen (engine only) for VAT 201, corporate tax,
  e-invoicing.
- Plan 8 deferred: job posts and careers page, CV parsing.
- Plan 9: desktop-agent evidence has no screen. Plan 13: Google and
  Microsoft calendar push adapters.

## 5. Later and owner-wish items

| Item | Status | Trigger or ruling | Source |
|---|---|---|---|
| Native mobile app (Expo, camera dock, push, wallet passes) | PLANNED | "100% later" | LEDGER 24by(3), 24n; GAP MB-01, MB-02 |
| Direct bank payment, one channel per bank | PLANNED | when the bank is known | LEDGER 24by(2), 24bz; GAP BP-01 |
| Named accounting and ERP connectors | PLANNED | when a client names it (accounting is built in) | LEDGER 24by(1), 24ci |
| Attendance device integration | PLANNED | when the client's system is known | LEDGER 24by(4); GAP TA-03 |
| AI meeting assistant (summary, minutes, tasks), extra cost | PLANNED | later, off by default, client approves | LEDGER 24bh |
| Meeting links from the client's tool | BUILT | built (row 212) | LEDGER 24bh |
| Arabic sweep and native review, then un-hide | PLANNED | after UI work | LEDGER 24by(5) |
| Multi-entity payroll; multi-currency | PLANNED | first client with several entities; only if asked | LEDGER 24cc |
| Manar One port list (backup, key loss, nightly audit, migration rehearsal) | PLANNED | later | LEDGER 24as |
| WhatsApp, Teams, Slack action cards; voice; wearables; kiosks and NFC; browser extension; AR scanner; offline field sync; live co-editing | PLANNED | phase 2, after the real backend | LEDGER 24n |
| Earned wage access; flexible benefits; DEWS; other UAE pension schemes | PLANNED | client triggers | GAP LA-04, BN-02, GS-09, UC-03 |
| Saudi payroll and other countries | PLANNED | out of scope (UAE only) | combined-feature-list F34; coverage-3 R45 |

## 6. Unclear status (needs a human decision)

1. Row 71: the desktop agent exists as a package and API but has no web
   screen; marketing moved it to held-until-built.
2. Row 122: purchase orders and three-way match: engine only.
3. Rows 130 to 135: accruals, VAT 201, corporate tax and e-invoicing have
   engine or API code and no screen (layer E or A, NO-SCREEN).
4. Rows 148, 151, 179, 202: rating scales, training depth, evidence locker
   and import are partly present; overlap decides the status.
5. Row 208 (ops.messages) is the only registry `planned` area and
   duplicates me.messages. Row 212 meeting links: the owner lists them as a
   wish but `absence/calls.ts` builds them. Row 231: ideas 8, 18, 19 have no
   title.
6. Row 251: UI program items of 30 Nov (Home shrink, Ask field, tiles) are
   partly landed.
7. Plans 10 to 14 and 17 API code lives only on `wip-api-plan-*`; I could
   not confirm whether any of it was merged by other routes.
