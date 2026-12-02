STATUS: DONE

Dead-click fixer D6. Branch `claude/deadfix-d6`, base `origin/claude/design-joined-c`
(ddb57da3). Sections: stock, purchase, parttime, warnings. Walk checked on
desktop only, seats HR and GM (the only seat groups that fail on these pages).

## Dead boxes

| # | Page | Box | Which | Why | Opens now |
|---|------|-----|-------|-----|-----------|
| 1 | #/stock/low | Reorder request card, "req-1, 19 October 2026: PEN-BL 12 Box Kept in Stock" (one per request, all seats) | 1 | Names an item that has its own page. When the seat cannot close the request, or it is already closed, the card had no control, so the walk flagged it. | The item page for the request's first line, built with `hrefOf("stock", "items", id)` as the item rows above it. Commit d3661549. |
| 2 | #/purchase/settings | Sign-off sample result, "Type an amount to see who would sign it off." (and the routing result once an amount is typed) | 3 | Explanation and result only; nothing in it has a page. | Nothing (`informational`, so `data-static`). Commit 2226d819. |
| 3 | #/parttime/probation | Probation log section, "Probations recorded here / Nothing here / None recorded" | 3 | Empty-state note. | Nothing, but only while no probation is recorded: `informational={pt.probations.length === 0}`. With rows the section keeps its void buttons and is walked as before. Commit df3d81cc. |
| 4 | #/warnings | "Suggested by the attendance rules" section, "All rules are off..." / "No suggestion now..." | 3 | Note only, shown when there are no suggestions. | Nothing, only while `suggestions.length === 0`. With suggestions the rows keep their links and are walked as before. Commit 6c077e26. |

Choice 1 was the preferred fix (a real destination exists). Choices 2 to 4
were information only. No box was marked information where a destination
exists. The request card in row 1 holds a Close button when it is open and
the seat may close it. It stays a plain card, not `container`, because its
line now links to the item.

Note on row 1: a request can name several items. The line links to the first
requested item only. The text is unchanged. A per-item link would need the
line split, which changes how the wording is built.

## Files changed

- apps/web/src/stock/Low.tsx (reorder request list: block body, link on the line)
- apps/web/src/purchase/SettingsPage.tsx (one prop)
- apps/web/src/parttime/ProbationPage.tsx (one prop)
- apps/web/src/warnings/List.tsx (one prop)

Not touched: the spec, its lists, any test, any golden file, apps/web/src/ui,
shell, nav, demo, theme, i18n. No text, figure, guard or refusal changed.

## Checks (real exit codes, run in the foreground)

| Check | Command | Exit | Result |
|-------|---------|------|--------|
| 1 | `pnpm -r typecheck` | 0 | all packages done |
| 2 | `pnpm lines` | 0 | line length ok (max 80) |
| 3a | `cd apps/web && pnpm exec vitest run tests/unit/stock-*.test.ts tests/unit/stock-*.test.tsx tests/unit/wiring-stock-sales.test.ts tests/unit/stock-purchase-wiring.test.ts` | 0 | 14 files, 174 tests passed |
| 3b | `pnpm exec vitest run tests/unit/purchase-*.test.ts tests/unit/purchase-*.test.tsx tests/unit/wiring-purchase-stock.test.ts tests/unit/wiring-purchase-payables.test.ts` | 0 | 19 files, 289 tests passed |
| 3c | `pnpm exec vitest run tests/unit/parttime*.test.ts tests/unit/parttime*.test.tsx tests/unit/warnings*.test.ts tests/unit/warnings*.test.tsx` | 0 | 7 files, 105 tests passed |
| 4 | server: `E2E_PORT=4190 node scripts/e2e-shard.mjs serve` | 0 at the end | built from 6c077e26 (this branch's HEAD, checked via the build stamp); stopped afterwards |

Walk, desktop, 1 worker, `--trace off`, `E2E_BASE_URL=http://localhost:4190`:

HR seat group (`-g 'hr: nothing that looks pressable is dead \[(stock|purchase|parttime\+payables|talent-verify)'`), exit 1, 12 passed, 4 failed:
- PASS: `hr`, `najma, hr`, `mirsal, hr`, `elnilein, hr` x [stock], [purchase], [parttime+payables+payelements] (12 tests)
- FAIL: the four `... [talent-verify+taxreturns+tempstaff+uxpeople+warnings+wfh-agent]` tests. The only dead item left is `#/uxpeople | tile | Hidden now`, which is not in D6's sections. `#/warnings` no longer appears for any HR seat.

GM seat group (`-g 'gm: nothing that looks pressable is dead \[(stock|purchase|notify-email\+otherpay|talent-verify)'`), exit 1, 12 passed, 4 failed:
- PASS: `gm`, `najma, gm`, `mirsal, gm`, `elnilein, gm` x [stock], [purchase], [notify-email+otherpay+partleave+parttime] (12 tests)
- FAIL: the four `... [talent-verify+taxreturns+tempstaff+uxpeople+warnings+wfh-agent]` tests. Same single item: `#/uxpeople`, not D6's.

So every failure on D6's pages is fixed. The four talent-group titles still
fail until the `uxpeople` page is fixed by its owner. Not run: the other seat
groups (manager, employee, it), since none of the ten reports lists a D6
page for them.

## Outside D6

- `#/uxpeople` ("Hidden now", the empty state): empty-state box with no
  control. Its fix belongs to the owner of that section. Remaining failures
  of the talent-verify group come from this alone.
