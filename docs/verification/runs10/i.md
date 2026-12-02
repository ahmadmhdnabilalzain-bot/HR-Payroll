STATUS: COMPLETE

Runner: i
Branch fetched: claude/design-joined-c (not integration-final)
Commit tested: 5950dd1f6 (Staff Home: hairline dividers; golden text regenerated for the new design), checked out detached
Setup: `pnpm install --frozen-lockfile` (succeeded; pnpm 10.28.0)
Shards run in order, each once, detached with nohup and polled to completion. No retries were needed. No WebKit tests were in these shards.

## leak-bank-finance (limit 30 min, run 1 of 2)

- Command: `node scripts/e2e-shard.mjs leak-bank-finance` from apps/web
- Exit code: 0
- Counts: passed 2, failed 0, skipped 0, did not run 0
- Duration: 38 s (playwright run 36.9 s)
- Failed tests: none

## ledger (limit 20 min, run 2 of 2)

- Command: `node scripts/e2e-shard.mjs ledger` from apps/web
- Exit code: 0
- Counts: passed 33, failed 0, skipped 5, did not run 0 (38 tests in total)
- Duration: 133 s (playwright run 2.2 min)
- Failed tests: none
- Skipped (set by `test.skip` in the specs, phone project only, not a browser gap):
  - phone › e2e/demo-books.spec.ts:32 › the books before and after sign-off: opening, ties, VAT, budget (desktop walk)
  - phone › e2e/demo-books.spec.ts:155 › no finance page of the walk is blank, and IT is kept out (desktop walk)
  - phone › e2e/demo-claims.spec.ts:21 › claims to the ledger: posted, waiting, declined, three accounts
  - phone › e2e/ledger-export.spec.ts:28 › export the posted journals, the summary layout ties too, Hide amounts stops the file
  - phone › e2e/tax-returns.spec.ts:126 › Hide amounts masks every figure

## Summary

Both shards passed with exit 0 and no failing tests. Total: 35 passed, 0 failed, 5 skipped, 0 did not run.
