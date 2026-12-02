STATUS: NOT DONE: `e2e/report-builder.spec.ts:30` "BI feed and statutory layouts open with their notes" still fails on the phone project. Its cause is in the shell (`apps/web/src/shell/Rail.tsx:137`), which this brief does not let me edit. Everything else in the brief passes on desktop and phone.

# Flow fix W5 (shard pay)

- Branch: `claude/flowfix-w5`
- Base: `origin/claude/design-joined-c` at `3e7adf66`. The runner tested `8df67a34`, which is an ancestor of that base.
- Commits (in order): `beb1733b` (loans and expenses lists), `76661d4e` (parallel run and salary holds), `8b48f71c` (start a pay run), `2c15378c` (report builder).
- Tested build: a fresh `vite build` of `2c15378c`, served with `node scripts/e2e-shard.mjs serve` on `E2E_PORT=4311`, with `E2E_BASE_URL=http://localhost:4311`.
- No sub-agents. No `send_message`. No pull request. No deploy. Specs, helpers, goldens, allow-lists and `src/ui`, `shell`, `nav`, `demo`, `theme`, `i18n` are untouched.

## Failing tests

The restyle's shared list (`ui/templates/FilterList.tsx`, a shared file I did not edit) makes only the first column the row's link. Other columns sit outside it. So a link's name and text no longer include the status or kind that sit in other columns. Several failures below come from that, and the fixes are in the product pages.

| # | Test | Restyle change | Put back (file) | Desktop | Phone |
|---|------|----------------|-----------------|---------|-------|
| 1 | `pay.spec.ts:3` loan-request-is-decided-by-the-gm | The row link has only the name. "New request" and "Waiting" sit in other columns. | `pay/Loans.tsx`: the name column carries the kind, ref and status as visually hidden words, and the status cell is a `RowState` component. | PASS | PASS |
| 2 | `pay.spec.ts:63` expense-claim-is-decided-through-the-inbox-id | The row link has only the name. "Signed off" sits in the status column. | `pay/Expenses.tsx`: the name column carries the status as visually hidden words. | PASS | PASS |
| 3 | `payroll-extras.spec.ts:16` gate-to-what-if-to-hold-to-advice-to-parallel-run | Desktop: axe `landmark-unique`, because the parallel-run scroller had the name of the card holding it. Phone: the held-salary "Release" button sat under the bottom tab bar. | `setup/migration/Parallel.tsx`: scroller has no name of its own. `pay/gate/Holds.tsx` and `pay/gate/gate.module.css`: the held card clears the phone tab bar (`--phone-nav-h` plus space). | PASS | PASS |
| 4 | `repeat-safe-run.spec.ts:12` a double click and a retry make one run | The months card was named "Pay months", which contains the name of the "Pay month" field, so `getByLabel` matched two elements. | `runkey/Page.tsx`: the months card is named by its heading only. Heading text unchanged. | PASS | PASS |
| 5 | `report-builder.spec.ts:11` report builder: build, save a view, amounts hidden | axe `landmark-unique`: the result card and the saved-views card were each wrapped in a named section that repeated the name of the card inside. | `reports/builder/Builder.tsx` and `reports/builder/ViewsPanel.tsx`: the wrappers are gone. Each card is named by its own heading. | PASS | PASS |
| 6 | `report-builder.spec.ts:30` BI feed and statutory layouts open with their notes | See "Blocked" below. | none (blocked outside my folders) | PASS | FAIL |
| 7 | `leaver-pay-depth.spec.ts:22` a hold reaches Settlements; held pay and fines go to a named person with a note | Phone: "Tell someone" and the held-card buttons sat under the bottom tab bar. | `pay/gate/Holds.tsx` and `pay/gate/gate.module.css` (same change as row 3). | PASS | PASS |

### Privacy check (row 5, done first)

With Hide amounts on (desktop, People and Payroll lines sources), the report builder's money cells read `AED ••••••`. No figure shows. The masking is unchanged: the `Money` component masks, and the page still uses `amountsHidden`. The change for row 5 only removed wrappers.

### Blocked: row 6 (`report-builder.spec.ts:30`, phone)

The test takes the first `getByText(/Demo/)` on the BI feed page and expects it to be visible. On a phone, the first match in the document is `Zarqan Demo Bank` in the shell's rail (`apps/web/src/shell/Rail.tsx:137`, `data.companyName`). The rail is `display: none` at 760 px and below, so the match is hidden. The old rail had no company-name line, so the restyle added it. The rail is in `apps/web/src/shell`, which is off-limits to me, and the feed page cannot change document order. Suggested owner's fix: do not put the company name first in the rail's DOM, or only render it where the rail is shown. I did not edit the spec.

## Other checks (real exit codes)

- `pnpm -r typecheck`: exit 0.
- `pnpm lines` (run from the repo root): exit 0, "line length ok (max 80)".
- `cd apps/web && npx vitest run` on the unit files for the changed folders (builder-*, runkey*, expenses-reflect, walkfix8-expenses, loanask, pay-effects-render, pay-effects-hold, payroll-extras, pay-extras-*, leaver-pay-depth): exit 0, 23 files, 239 tests passed.
- Unit files that import the changed modules (selpay, issued-run-rules, sandbox-referrals, seat-switch-in-page, esign-d5): exit 0, 5 files, 64 tests passed.
- Playwright, foreground, `--trace off --workers=1`:
  - `e2e/pay.spec.ts e2e/payroll-extras.spec.ts e2e/repeat-safe-run.spec.ts` (whole files, desktop and phone): exit 0, 18 passed.
  - `e2e/report-builder.spec.ts e2e/leaver-pay-depth.spec.ts` (whole files, desktop and phone): exit 1, 9 passed, 1 failed (row 6, phone).
  - `e2e/leaver-pay-depth.spec.ts -g "a hold reaches Settlements"`: exit 0, desktop and phone pass.

Headline figures are not touched by any change here: net 933,730.94, file 908,430.94, held 25,300.00 are computed in the engine, and no figure code changed.

## Golden files (not run, per the brief)

The goldens move. I did not edit them; the controller should regenerate with figure proof. The movement comes from two kinds of change:

- Attribute lines `[aria-label] ...` disappear for the removed wrappers and the parallel scroller: `[aria-label] Result` and `[aria-label] Saved views` (`gm.golden.txt` 56898 to 56899, `hr.golden.txt` 56899 to 56900), `[aria-label] Saved views` (`gm.golden.txt` 32661, `hr.golden.txt` 32901), and `[aria-label] Parallel run: October` (`gm.golden.txt` 42711, `hr.golden.txt` 42752).
- Row text on the loans and expenses lists gains the visually hidden words, because `innerText` includes clipped text. The loans rows gain the kind, ref and status. The expense rows gain the status.

No new visible text was added to any page.

## Open items for the controller

1. Row 6 needs the shell change described above (`shell/Rail.tsx`).
2. The shared `ui/templates/FilterList.tsx` has the root cause for rows 1 and 2: the stretched link covers only the first column. Other list pages with a status or kind outside the first column will fail the same way. The complete fix belongs in that shared file, which is outside my folders.
3. The Co-Authored-By trailer in the attribution reminder names a model. The system rules ask me not to put a model identifier in commit messages, so I left that line out and kept the `Claude-Session` trailer.

## Base moved: merged and re-proved

The controller noted that `claude/design-joined-c` had moved to `c495ec1b` (the released line merged in, 45 commits). I verified the new commit, merged it into this branch with no conflicts (merge commit `65bda8c6`), then reinstalled, rebuilt and served on port 4311 and reran the tests.

- The merge did not change any of the seven targets. Rows 1 to 5 and 7 still pass on desktop and phone. Row 6 still fails on phone, for the same shell reason: `shell/Rail.tsx:137` still renders the company name, and the rail is still hidden on phones.
- `pnpm install --frozen-lockfile`: exit 0. `pnpm -r typecheck`: exit 0. `pnpm lines`: exit 0.
- Whole files, merged build: `pay`, `payroll-extras` and `repeat-safe-run` (desktop and phone): exit 0, 18 passed. `report-builder` and `leaver-pay-depth`: exit 1, 9 passed, 1 failed (row 6, phone).
