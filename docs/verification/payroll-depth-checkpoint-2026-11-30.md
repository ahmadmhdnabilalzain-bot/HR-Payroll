# Payroll depth: checkpoint (30 Nov 2026)

Branch: claude/build-payroll-depth (merge of builders A, B, C, D).

## DONE
- Item 1, 8 (B): gratuity accrual engine, ledger posting (setting OFF),
  liability report #/gratacc, loan self-request #/loanask. e2e 2/2.
- Items 3, 4 (A): recurring/unit/formula elements, pro-rated
  contribution lines (Not computed until a source settles the base),
  #/payelements. e2e 6/6.
- Items 6, 7 (D): attendance in pay and return from leave, cut-off day
  tested on the real pay-run Review. e2e 6/6.
- Items 2, 5 (C): bulk settlement, resettlement, salary history import,
  SWIFT bank records: WIP (engine and pages built, unit tests pass).
- Merge fixes: labels, setup line, boundaries, tenant words, leak routes.

## REMAINING
1. Builder C: e2e spec, shard registration, desktop + phone runs, ledger
   journals for batches (optional), final doc payroll-depth-c.
2. Regenerate golden files (hr, gm) for new nav entries; check existing
   text unchanged (headline figures).
3. Re-run full unit suite and `pnpm -r typecheck`, `pnpm lines`.
4. Write docs/verification/payroll-depth-2026-11-30.md and the LEDGER
   section ("built" note); recount MASTER-FEATURES summary table.
5. Advisor critique once; fix what it flags; report to controller.
6. Not done by D: main October run detail is not recomputed with the
   cut-off. A: pay run's own next-run view does not read elements yet.

## Exact next step
Resume builder C (worktree /home/user/wt-c, port 4203), then merge.

## Commands
`cd apps/web && npx vitest run tests/unit` ; `pnpm -r typecheck` ;
`pnpm lines` ; `pnpm e2e:shard verify` (fails on base: session-reminder
in two shards, waiting-count spec in none) ; golden:
`pnpm exec playwright test e2e/golden-text.spec.ts --project=desktop`.

## Known failures
Last full unit run: 6 failures, all fixed since and rechecked singly.
Full suite not re-run after the merge fixes or builder A/B/D finals.
