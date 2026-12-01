Status: NOT READY: (1) pay-run dead-click walk fails 8 of 48 on the final
head: kit StatTile cards on pay-run check and gate what-if are read as
tiles; needs the foundation flat non-interactive StatTile variant, not yet
on claude/visual-v2-foundation. (2) ui-conformance HR checklist: 4 new
flat-shadow findings vs base (pay-run recon Summary; payelements Use these
elements; payelements contributions Show the contribution lines; people
KN avatar span); the HR checklist fails. (3) Full unit suite passed on the
head before the last two merges and the figure-panel commit; not re-run on
the final head. (4) Golden hr and gm exit 1 by design: added Work and Z
lines (rail label, company monogram) remain; removed is 0 on the final head.
(5) Phone pay shard: 4 failures that also fail on base (not a regression).

# Visual v2 roll-out: Pay (branch claude/v2-pay)

Status: PARTIAL. Composition work is committed. Several gates FAIL or did
not run to completion. Read "Open failures" before using this branch.

## Pages

Routes (nav/areas/pay.ts, pay-variable.ts, intel-pay.ts, sandbox.ts, and
the pay run steps): pay-run review, fix, approve, pay, check,
run-corrections; pay areas runs, off-cycle, gm, corrections, revisions,
expenses, fines, deductions, loans, settlements, groups, elements, more,
gate, bonus, commission, recon; sandbox (more/sandbox); intel pay wps
(File check), liability, recurring, holdback.

### Restyled (composition only, committed)
- Pay run review, pay and approve steps, fix step, sign-off, check flow,
  corrections, release status, row IBAN entry, change notes.
- Payroll gate, pay-structure sandbox, recon.
- Intel pay: liability, recurring, holdback, File check, hub items.
- Payslips and past runs, deductions, pay elements, bonus and commission
  rows and meters, loans and settlements statements, fines details, GM
  list, notice form.
- Pay cards use the kit `flat` variant (hairline, no shadow).

### Not restyled
- Main list and record shells of Loans, Settlements, Revisions,
  Corrections, Expenses, Fines, Ledger, PastRuns headers, Prior, Rules,
  Exit, and the record tabs. They use the shared FilterList, RecordTabs,
  SettingsPage and PageHead templates, which are now the job of the
  separate templates branch (claude/v2-templates).
- Roll.tsx: a thin Money wrapper, no change needed.
- Off-cycle items: no employee id, so no Avatar.
- ApproveStep's ruled chain timeline: left as is.
- Intel ExceptionPage, PayablesLink, LoadStep, Rules, ReturnedLines,
  TwoColumn: token and card CSS only, not reviewed visually.

## Open failures (verified on this branch)

1. Dead-click probe (e2e/no-dead-clicks.spec.ts), desktop, hr and gm:
   - intel-pay: the Settings "Changes" section is a kit Card whose inner
     empty-state box is the hit point at 20% width. The same test PASSES
     on the base build (a228b51). Regression from this branch, not yet
     fixed.
   - pay-run: hr and gm failed (detail not diagnosed).
   - payelements+payhist+paypolicy+photo-privacy+pos: hr failed (not
     diagnosed).
2. ui-conformance flat-shadow rule (scripts/ui-conformance-probe.mjs):
   the flat variant fixed most new findings. 18 findings remain that are
   not on the base list. They are kit `StatTile` elements (box-shadow
   from --elev-1) on intel-pay holdback, liability, recurring, wps, the
   pay-run check, what-if and recon, and payelements. The kit cannot be
   edited here; they need a `flat` StatTile or a className override.
   The HR checklist test also failed on the base build (1 failed), so
   part of the ui-conformance failure is pre-existing.
3. Golden text (e2e/golden-text.spec.ts, hr and gm), against the committed
   golden files (not edited):
   - Added, also on base: "Work" and "Z" (rail group label, company
     monogram from the foundation branch).
   - Removed, NOT on base (7 lines, hr and gm):
     - "Ayesha Siddiqui Loan repayments started"
     - "James Whitfield Left on 15 October, paid to that day"
     - "Kavya Iyer Joined on 5 October, paid from that day; A sick day in
       probation is unpaid"
     - "Maria Santos 3 days of unpaid leave"
     - "Omar Farouk New basic salary; Back pay for September"
     - "Vikram Rao 2 hours 30 minutes of overtime, at night"
     - "Not prepared HR has not prepared them yet."
   - Not yet located in the source. The words still appear on screen in
     split lines (probe of the pay run review), so this looks like a line
     structure change, not reworded text. Needs the controller's review.
4. Phone shard pay: 4 failures (deduction-basis, entities-fx,
   report-builder BI feed, server-parity). The same 4 fail on the base
   build (a228b51), so they are pre-existing.

## Gates (exact counts)

- `pnpm lines`: PASS (line length ok, max 80).
- `pnpm -r typecheck` (web): PASS (`tsc --noEmit` clean on the last
  commit).
- Full web unit suite: PASS on the commit before the flat-variant change:
  Test Files 592 passed (592); Tests 7171 passed, 1 skipped (7172); exit 0.
  The skip was already on a228b51. NOT re-run after the flat-variant
  change.
- ui-conformance shard: 2 passed, 3 failed, 5 skipped (desktop; the 3
  failures are the D template checklist for hr, branch_manager and
  employee; the base build also fails the hr checklist).
- e2e pay shard, desktop: 80 passed, 1 skipped, 0 failed (before the
  flat-variant change).
- e2e pay shard, phone: 60 passed, 4 failed, 17 skipped (the 4 failures
  are pre-existing, see above).
- leak-bank-hidden shard: 14 passed (before the flat-variant change).
- nodead-clicks shard: TIMED OUT at 75 min. 424 passed, 6 failed, 2,492
  did not run. The 6 failures are the Pay-area dead clicks above.
- golden hr and gm: FAIL. Added and removed lines listed above. Golden
  files not edited.

## Screenshots
- Before (untouched build a228b51): docs/design/visual-v2/shots/v2-pay/
  before-*.jpg, 58 files, each under 110 KB (shoot-pay.mjs).
- After: docs/design/visual-v2/shots/v2-pay/after-*.jpg, 58 files, each
  under 300 KB. Taken before the flat-variant change; the review screen
  was checked and shows clipped figure tiles (see below).
- Visual defect, OPEN: the review screen's "What this month pays" tiles
  clip their change line ("AED 14,719.06 less than S..."). A change-note
  wrap rule did not fix it; the clipping container is not yet identified.

## Branch
- claude/v2-pay, based on claude/visual-v2-foundation (a228b51). Commits
  are WIP snapshots pushed as work progressed; the latest commit is the
  line-length fix after the flat-variant change.
