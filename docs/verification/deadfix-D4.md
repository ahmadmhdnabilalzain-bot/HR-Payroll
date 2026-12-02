STATUS: DONE

# Dead-click fixer D4: desk, crm, bulkexit

Branch: claude/deadfix-d4 (base origin/claude/design-joined-c, ddb57da3)
Source of failures: docs/verification/runs5/g1..g10.md on claude/run5-g1..g10
Spec: apps/web/e2e/no-dead-clicks.spec.ts (not changed)

## Dead boxes

Rule key: 1 = opens the page or list it counts (href / wrapped link);
2 = holds controls (container); 3 = information only (informational).

| # | Page | Box | Rule | Why | What it does now |
|---|------|-----|------|-----|------------------|
| 1 | #/bulkexit/resettle | "Left without full pay" card (Owed) | 3 | Empty state only ("Nobody has a balance due."). No page behind it. | `informational` while empty. With balances it holds the person links and the run button, as before. |
| 2 | #/bulkexit/resettle | "Runs" card | 3 | Empty state only ("No resettlement run has been made."). | `informational` while empty. With runs, each run id links to its run page (unchanged). |
| 3 | #/bulkexit/resettle | "Payments recorded at exit" card | 3 | Empty state only ("No payment at exit has been recorded"). | `informational` while empty. With payments, each name links to the person (unchanged). |
| 4 | #/crm/nudges | "Follow-up tasks made by the rule" panel | 3 | Empty state ("Nothing here"). | Panel `informational` while there are no tasks. With tasks, each task links to its record (unchanged). |
| 5 | #/crm/nudges | "Demo channel messages" panel | 3 (empty) / 1 (rows) | Empty state while the channel has no messages. Rows name a quote. | `informational` while empty. Each message line now links to its quote, `#/crm/quotes/<id>`, the same address the queue rows use. |
| 6 | #/crm/templates | "Records waiting for a stage" panel | 3 | Empty state ("Nothing here"). | Panel `informational` while no record is orphaned. With records, each row links to its opportunity (unchanged). |
| 7 | #/desk/safety | "Trainings 4" stat tile | 3 | A count of the trainings listed on this same page, with no page of its own. The tile was marked `informational={false}` with no control inside, so the walk expected one. | Override removed: the flat tile is informational by default. |
| 8 | #/desk/safety | "You have confirmed 0 of 4" stat tile | 3 | Same as 7: a figure over the list below it. | Override removed (as 7). |
| 9 | #/desk/remit | "My instructions" card | 3 | Empty state ("No instruction saved"). | `informational` while there are no instructions. With instructions, each card keeps its End and Why controls (unchanged). |
| 10 | #/desk/remit | "Use across the company" card | 3 | Two flat figures (people, instructions) and a note. No page behind them. | Card `informational`. |
| 11 | #/desk/space | "Desks needed by weekday" table | 3 | Figures by day; the days have no page. | Card `informational`. |
| 12 | #/desk/space | "Proposal" card (no saving) | 3 | Empty state ("No saving to propose"). | Card `informational` while the company saving is 0 or less. With a saving, the proposal table and Book button show (unchanged). |

Same-pattern cards, not in the failure list, marked the same way so they do
not depend on text length: #/desk/space "Teams" and "Zones" tables (figures
with no page, no controls).

Shared change: `Panel` in apps/web/src/crm/bits.tsx takes an optional
`informational` prop and passes it to the kit Card. Its default is unchanged.

Owned folders touched only: src/bulkexit, src/crm, src/desk/safety,
src/desk/remit, src/desk/space. Nothing in ui, shell, nav, demo, theme or i18n
needed changing; the causes were in these pages.

## Visible change

- Demo channel message lines on #/crm/nudges are now links (they open the
  quote). The text is unchanged; the link is styled by the existing `.link`
  class, so the lines look different from before.
- No wording, figure, guard, refusal or switch changed. Golden text files were
  not touched.

## Checks (exit codes)

| Check | Command | Exit |
|-------|---------|------|
| Typecheck | `pnpm -r typecheck` | 0 |
| Line length | `pnpm lines` | 0 |
| Unit batch 1 (bulkexit, crm renders, crm setup/fifth/removal/boundary) | `npx vitest run` on 10 files | 0 (10 files, 158 tests passed) |
| Unit batch 2 (desk render remit/safety/space, desk remit/safety/space/kernel, crm-state, module-state, module-boundary) | `npx vitest run` on 10 files | 0 (10 files, 132 tests passed) |

## Walk (no-dead-clicks, desktop, workers=1, trace off, port 4291)

All runs with `pnpm exec playwright test --trace off --project=desktop --workers=1`.

Every "nothing that looks pressable is dead" failure from the run5 reports
on desk, crm or bulkexit now passes (exit 0):

| Seat group | Title group | Result |
|------------|-------------|--------|
| hr | [budgets+bulkexit+calsync+compoff], [crm] | 2 passed |
| gm | [budgets+bulkexit+calsync+compoff], [crm] | 2 passed |
| manager | [desk] | 1 passed |
| employee | [desk] | 1 passed |
| najma, hr | [budgets+bulkexit+calsync+commissions], [crm] | 2 passed |
| najma, gm | [budgets+bulkexit+calsync+commissions], [crm] | 2 passed |
| najma, manager | [desk] | 1 passed |
| najma, employee | [desk] | 1 passed |
| najma, it | [desk] | 1 passed |
| mirsal, hr | [budgets+bulkexit+calsync+compoff], [crm], [desk] | 3 passed |
| mirsal, gm | [budgets+bulkexit+calsync+compoff], [crm] | 2 passed |
| mirsal, manager | [desk] | 1 passed |
| mirsal, employee | [desk] | 1 passed |
| mirsal, it | [desk] | 1 passed |
| elnilein, hr | [budgets+bulkexit+calsync+compoff], [crm] | 2 passed |
| elnilein, gm | [budgets+bulkexit+calsync+compoff], [crm] | 2 passed |
| elnilein, manager | [desk] | 1 passed |
| elnilein, employee | [desk] | 1 passed |
| elnilein, it | [desk] | 1 passed |

Wider sweep on my pages, same spec:

- Every crm and desk "nothing that looks pressable" title, all seats: 28 passed, exit 0.
- Link walks ("every link on the role's pages opens a page" and "a sample of row links opens something") for the crm, desk and bulkexit title groups, all seats: 72 passed, exit 0 (three runs, split by seat because one run hit the 9-minute limit).

Preview server on port 4291 started with `node scripts/e2e-shard.mjs serve` and
stopped afterwards with `node scripts/e2e-shard.mjs stop` (exit 0). Port 4173
was not used.

Not run: the phone project (the brief asked for desktop only).

## Not changed, for the controller

- Other empty panels on the same CRM pages that the failure list does not name
  (for example the Nudges queue empty note and the rule panel for seats that
  cannot manage the rule) were not changed. They pass the walk today. If they
  fail after a data change, the same `informational` fix applies.
- The Trainings and "confirmed" tiles on #/desk/safety are marked information
  because the list they count is on the same page. If the owner wants them to
  link to a separate list, that needs a new page address; it was not invented here.
