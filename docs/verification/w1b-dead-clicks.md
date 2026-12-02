# W1b dead clicks: result

Branch `claude/w1b-dead-clicks`, from `claude/integration-s2` (04efb9f3).
Last code commit `8fb09ed6`. Known list: `c7f056cc`
(docs/verification/w1b-dead-clicks.md, first version).

## Known elements

| # | Element | Status | Fix / evidence | Commit |
|---|---------|--------|----------------|--------|
| 1 | `#/intel/emirati-records` "Waiting for a second person" | Not reproduced. The "Change" buttons open the editor (checked by hand). Walk clean. | none | - |
| 2 | `#/pos` "Discounts waiting" (0) | Dead on base (probe: press changed nothing). Now a button that shows "No one has asked for a discount above their limit." as a toast when none wait; scrolls to the list when some do. | fix | 3d5d2f45, 0aebb257 |
| 3 | `#/ledger/expense-map` CLM rows | Not reproduced: probe on GM 0 dead; quarter walks clean. | none | - |
| 4 | `#/people/emp-001` "Role record" | Not reproduced: the text is not on the page for HR. Its "Role description" button opens the org-chart sheet. Walk clean. | none | - |
| 5 | `#/otherpay` link to `#/pay-run/commission` | Already guarded: the link is shown only when the module is on, the same flag as the wall. Probe on HR 0 dead. | none on this base | - |
| 6 | a second Home element | Not identified. Home walk (desktop) passes 7/7. | none | - |
| 7 | `#/people/verify/intake` scan-0412 (CARRIED) | Dead row (no record, no link). Row now has "File it", which opens the take-in sheet. CARRIED entry removed. | fix | bae30fd9 |
| 8 | `#/me/hr-requests` Air ticket / Letter rows (CARRIED) | Air ticket row linked to the list it was on (no change). Items with no page now link to the request list; on that list they show a Details button that opens the facts. CARRIED entry removed. | fix | 4c525121, 8fb09ed6 |

Test for each fix: `apps/web/e2e/no-dead-w1b.spec.ts` (3 tests, passing;
the POS test fails on the old tile). The walk (`no-dead-clicks`) also
caught two regressions I introduced on the way (POS tile as plain text;
air ticket row with no control) and both were fixed before the final walk.

## Walks (commit 8fb09ed6, served build of this checkout)

- nodead-clicks, desktop, by quarter: Q1 366 passed, Q2 365 passed,
  Q3 365 passed, Q4 365 passed; 0 failed. Phone project skipped by the
  laptop guard, as in earlier quarters.
- nodead-home: 7 passed, 7 skipped (phone). Pass.
- nodead-dashboards: 8 passed, 8 skipped (phone). Pass.
- nodead-bell: first run 6 passed, 1 failed (employee: a sheet kept the
  pointer and the test hit its 3 min limit). Rerun: 7 passed, 7 skipped.
  Passed alone in 11 s. Treated as a flake under load; not fixed.

## Gates

- `pnpm lines`: pass (max 80).
- `pnpm -r typecheck`: FAILS, 11 errors, all in two unit test files I did
  not touch: `tests/unit/books-recurring.test.ts` (2) and
  `tests/unit/entities-scope.test.ts` (9). The same 11 errors occur on the
  base commit 04efb9f3 (checked in a clean worktree). Left open.
- Unit suite `apps/web` `vitest run tests/unit`: 593 files passed,
  7188 tests passed, 1 skipped, 0 failed.
- `leak-bank-hidden`: 18 passed.
- Golden (`golden-text`, hr and gm): FAILS on both. Not regenerated (no
  golden edits made). Lines added in the run, as reported:
  - hr and gm: `File it` (my change, intake page; two lines).
  - hr: a list of recurring-journal lines ("Runs so far: 0", "Each run:",
    "Next due: ...", "Monthly. Last day...", etc.), kWh figures in
    "10188 kWh Why this figure" style lines, and "Bank account charges
    accrual", "Depreciation on computer equipment", "End".
  Lines removed: "No recurring journal yet." and the six "... Why this
  figure" rows that now carry a kWh unit.
  These recurring-journal and energy lines are not from this branch's
  changes, but I did not run golden on the base to prove it. Needs the
  controller's regeneration with figure proof.
- Headline figures: none of the changes touch money or the figures in
  the handover list.

## Left open

- The typecheck errors above (pre-existing on base).
- Golden regeneration (see above).
- Items 1, 3, 4, 5, 6 could not be reproduced on this base; if the
  controller still sees them, they need a named route and role.
- The nodead-bell employee flake.
- New strings: "File it" (en only; the verify words file is English-only
  on this base) and the Details sheet uses existing keys only.
