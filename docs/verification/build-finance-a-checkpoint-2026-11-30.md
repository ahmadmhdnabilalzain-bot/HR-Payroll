# build-finance-a checkpoint (30 Nov 2026)

Branch: claude/build-finance-a (from claude/affectionate-carson-0qoxdu).

## DONE
- Foundation commit 8df87a4: chart accounts 1230, 1235, 1310, 1320, 4010,
  5510, 5520 (web ledger/accounts.ts and API accounts.json; 1310, 4010 and
  2310 now open in both modes); ledger hook ledger/books.ts with
  BooksPosting, series SI, IM, FA; drift test updated; ledger tests pass.
- Four module folders written by parallel agents, then stopped mid-work at
  the checkpoint, so UNREVIEWED and UNTESTED as a whole: apps/web/src/
  sales (44 files), stock (29), assets (33), budgets (32), with unit tests
  for stock, assets and budgets (rules, reflect, render) and e2e specs for
  assets, stock, budgets. Sales has no tests or e2e spec yet.

## REMAINING
1. Sales: finish (it was at shell/records.ts palette wiring), then unit
   tests (rules, reducer, reflect, render, audit) and e2e/sales.spec.ts.
2. Check each module is complete against its brief (see the scratchpad
   BRIEF idea: module.ts, areas, words en/ar, audit, notes/tasks, PDFs,
   explain drawers, seeds post nothing).
3. Registration: tests/unit/kernel-registry.test.ts ADDED lists (areas,
   sections, reducers, stateKeys, slices count, notes, tasks) and
   tests/unit/module-state.test.ts REVIEWED, for all four modules.
4. nav/seats.ts finance grants if needed; e2e shards (apps/web/scripts/
   e2e-shards.mjs), leak-routes.d/*.json, blank-allow entries.
5. `pnpm lines`, `pnpm -r typecheck`, `cd apps/web && npx vitest run
   tests/unit`; fix failures; headline figures unchanged.
6. e2e per spec alone, desktop and phone, preview on a non-4173 port,
   `--workers=1 --trace off`; regenerate goldens only if needed, on purpose.
7. LEDGER.md built note (new section 24di), docs/verification/
   build-finance-a-2026-11-30.md, advisor critique, report to controller.

## Next exact step
Run `cd apps/web && npx tsc --noEmit -p .` and fix errors, then finish
sales tests (item 1).

## Commands
- `pnpm lines`; `pnpm -r typecheck`
- `cd apps/web && npx vitest run tests/unit/{stock,assets,budgets}-*.test.ts*`
- `pnpm e2e:shard verify`

## Known failing / decisions
- Test status not yet run on the combined tree. Stock, assets and budgets
  modules post only through ledger/books.ts; budgets post nothing. Seeds
  post nothing so headline figures stay put (not yet verified).
