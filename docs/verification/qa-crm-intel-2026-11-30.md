# QA walk: intelligence desk (agent 4), 30 Nov 2026

Walked with Playwright as HR, GM, manager, employee and IT at 1440x900 and
390x844 (all 45 intel routes, up to 30 buttons per route, Hide amounts on
for HR and employee), plus HR at 820x1180 and 1024x768 (overflow and
targets). The desk is more than 13 screens: governance (7), workforce (4
plus settings), pay (8 plus settings), operations (10 plus settings),
people (11 plus settings).

| route | role | viewport | what | status |
|---|---|---|---|---|
| intel/decisions | HR, GM | all | "Record the review" did nothing when the lesson was empty, and logged an audit line anyway | fixed, efe1a483 |
| intel/esg | HR, GM | all | "Save the factor" gave no sign it saved | fixed, efe1a483 |
| intel/ops-settings | HR | all | "Add date" silent when a field was empty | fixed, efe1a483 |
| intel/exit | HR, GM | 390 | page scrolled sideways (grid column widened by a table) | fixed, efe1a483 |
| intel/room | HR, GM | 390 | page scrolled sideways (link form) | fixed, efe1a483 |
| fraud, pay recurring | HR, GM | all | card-title links 19px high | fixed, efe1a483 |
| room, culture-settings | HR, GM | all | checkbox rows under 44px | fixed, efe1a483 |
| step-up, slider | HR, GM | all | radio rows 13px | fixed, efe1a483 |
| role-creep, contractors, ops-settings | HR | all | Decline, Remove, Clear buttons 32px | fixed (this commit) |
| equity, whatif, emiratisation drawers | HR, GM | 1440 | wording "this repo's research notes", "LEDGER 24h" on screen | fixed, efe1a483 |
| fraud, governance-settings, step-up, pay liability, role-creep | all | all | the word "approved"/"approve" (demo-data strings, one task title) | NOT fixed: the golden text pins the exact strings; needs the controller to change goldens |
| every intel page with tabs | all | all | group tab strip chips are 32px | belongs to nav/shell (GroupTabs) |
| quiet buttons, "Home" back link (35px), inline links | all | all | shared design size 32px / short back link | belongs to ui/shell |
| walls | manager, employee, IT | all | "This page is for HR" also shown on pages for HR and GM | belongs to nav/shell |
| ppe, housing | all | all | "not on for your company": by design off for a bank | by design |

False positives checked: "Download PDF" (a download, no page change),
already-selected chips ("All", "By department"), preset buttons that set a
draft already equal to the default.

## Money and IT
No amount showed with Hide amounts on (HR, employee, all intel routes and
the figure drawers). IT opens only Roll-call and the concern form; every
pay or people page is a wall. No console errors, page errors or failed
requests in any run (apart from one caused by my own rebuild mid-run).

## Figure drawers
Only three modules have drawers: what-if (8 figures), Emirati share and
pay equity (4 gaps). They tie to their source screen (14 of 30, 46.7%
against 45.0%; gaps match the table) and mask money. Pay, governance and
operations strips have no drawer: a feature gap, not built here.
Drawer text is English only (not in the Arabic catalogue): not fixed.

## Added scope: tablet, validation, states
- 820x1180 and 1024x768: no horizontal scroll on any intel route.
- Forms keep typed input after a failed submit: yes (all use controlled
  state; submit buttons are disabled until valid, or now say why).
- Empty, success and error states: every route shows content or a stated
  empty line; success shows a toast; the route boundary shows the error
  page. No loading state seen stuck.

## Counts
found 16 (incl. 3 not ours), fixed 11, not fixed 1 (golden-pinned),
belongs elsewhere 3, by design 1. Checks: pnpm lines, typecheck and
all 557 unit files pass.
