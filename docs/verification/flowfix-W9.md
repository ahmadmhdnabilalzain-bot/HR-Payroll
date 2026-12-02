STATUS: NOT DONE: item 4 (dead rows on #/me/documents and #/me/payslips) is caused by the shared list template apps/web/src/ui/templates/FilterList.tsx, which this worker may not edit; items 1, 2, 3, 5 and 6 are done.

# Flow fixer W9 (branch claude/flowfix-w9, base claude/design-joined-c)

Preview server: E2E_PORT=4801, this checkout's build. Playwright: `--trace off --workers=1`, foreground. No sub-agents, no send_message, no pull request.

## Rows

| # | Failing test (as briefed) | What the restyle had changed | What was put back (file) | Result now (desktop / phone) |
|---|---|---|---|---|
| 1 | c4-webhooks.spec.ts:51 "add an endpoint: the secret shows once, then only masked" | Not reproduced at this base. The secret is still `<p dir="ltr">` holding the raw `whsec_demo_…` text, the same as the old look (`apps/web/src/setup/access/HookAdd.tsx`). No change made; the signing rule (shown once, then masked) is untouched. | none | pass / pass (whole file: 6 desktop, phone pass) |
| 2 | sweep-people.spec.ts:38 "cover: a manager asks, HR agrees" | The cover status moved into the kit StatusChip, which writes `data-tone="positive"`; the test reads `span[data-tone=ok]`. | `apps/web/src/home/extra/Cover.tsx`: a plain wrapper span carries the page's old tone name (`ok` / `warn` / `plain`); the kit chip keeps its look. Commit 2e3db8fe. | pass / pass (whole sweep-people file, desktop and phone: pass) |
| 3 | blank pages: branch_manager [desk] (`#/desk/landing`) | The branch manager seat is a manager by role, so the first-weeks page opened, but the seat manages no new starter: the page showed only "Nobody new…" and zeros (bare). | `apps/web/src/desk/landing/model.ts`: `mayOpen` refuses the branch_manager grant, so the seat gets the standard "Not available" page, as other desk pages refuse a seat they are not for. Unit tests added in `apps/web/tests/unit/desk-landing.test.ts` (the seat security check). Commit 3124f51e. | pass / not run on phone (the blank-pages test is desktop-only) |
| 4 | no-dead-clicks.spec.ts:319 "the surfaces the owner named": `employee my documents (#/me/documents)`, `employee payslip rows (#/me/payslips)`, `manager payslip rows (#/me/payslips)` | Cause is in the shared template, not in these pages (see below). | none (NOT DONE) | fail / not run (desktop only) |
| 5 | blank pages: employee [me] (stale allow-list entry `#/me/clock`) | The own clock card now has content for every seat that listed it. | `apps/web/e2e/blank-allow.ts`: the one `#/me/clock` entry removed; nothing added. Commit 67627db8. | pass / not run (desktop only) |
| 6 | ops-bb4.spec.ts:24 "Absent: Nimal Perera" | Product rule changed on purpose (commit 8fa3ac1e): Nimal's row now reads "Not recorded", and there is no "Absent: …" text anywhere on the page. | `apps/web/e2e/ops-bb4.spec.ts`: the one expectation now checks the list row that holds Nimal Perera's link and reads "Not recorded" (equally specific; no `getByText` string exists for that row). Commit (ops-bb4) on this branch. | pass / pass (whole file, desktop and phone: pass) |

## Item 4: why it is not fixed here

Diagnosis (checked in the browser with `elementFromPoint`):

- `FilterList` (`apps/web/src/ui/templates/FilterList.tsx`, `Row`, around lines 371-409) draws a row with `rowActions` as `li.actRow`: the `.row` box (which holds the stretched link `a.rowOpen::after`) and a separate `.rowActs` span side by side.
- The stretched link covers only `.row` (`templates.module.css` lines 599-612). The `.rowActs` column sits outside it.
- The walk presses at 15% and 70% of each row. The 15% point is the link (passes). The 70% point lands on the empty `.rowActs` span, which is not a live control (fails). Every row with `rowActions` fails, which is why documents (4 rows) and payslips (12 rows each) fail while lists without row actions pass.
- Both pages have a reason to keep `rowActions`: `open-document.spec.ts` looks for the "Open" link in each document row, and the payslip "Open" button opens the current payslip.

Fix needed (owner of `ui/`, not this worker): put the `.rowActs` column inside the stretched-link box (or give the `li.actRow` the overlay), so a click anywhere on the row reaches the row link or a control. Not verified: this is a proposal from reading the DOM and CSS. After it lands, re-run the three titles above, desktop.

## Checks (real exit codes)

- `pnpm -r typecheck`: exit 0
- `pnpm lines` (repo root): exit 0, "line length ok (max 80)"
- `cd apps/web && npx vitest run tests/unit/desk- tests/unit/home-inbox.test.ts tests/unit/ops-bb4.test.ts`: exit 0, 58 files, 667 tests pass (includes the new seat tests)
- `e2e/sweep-people.spec.ts` + `e2e/ops-bb4.spec.ts`, desktop: exit 0, 17 passed
- `e2e/sweep-people.spec.ts` + `e2e/ops-bb4.spec.ts` + `e2e/c4-webhooks.spec.ts`, phone: exit 0, 23 passed
- `e2e/c4-webhooks.spec.ts`, desktop: exit 0, 6 passed
- `blank pages: branch_manager [desk]`, desktop: exit 0, 1 passed
- `blank pages: employee [me]`, desktop: exit 0, 1 passed
- `no-dead-clicks` three titles, desktop: exit 1, 3 failed (item 4, see above)

Not run: the whole blank-pages file and the whole no-dead-clicks file (each is a shard-sized walk; the brief says not to run whole shards).

## Tests changed

- `apps/web/e2e/blank-allow.ts`: one entry removed (`#/me/clock`).
- `apps/web/e2e/ops-bb4.spec.ts`: one expectation changed (item 6).
- `apps/web/tests/unit/desk-landing.test.ts`: added the seat checks for `mayOpen` (added, nothing weakened).

## Files outside the folders

- `apps/web/src/ui/templates/FilterList.tsx` and `templates.module.css`: the item 4 cause (not edited).

## Preview server

Stopped at the end of the run.
