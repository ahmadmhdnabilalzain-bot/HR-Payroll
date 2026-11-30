# Payment over the bank's own channel (30 Nov 2026)

Demo channel only; the label stays. Nothing real is contacted.

## Built
- Engine port: optional `results(reference, sent)`; `matchResult` by
  reference, account and amount in fils (matched, rejected with code,
  missing, unexpected; duplicate / amount / account notes).
- Layout registry with 3 clearly fictional layouts (A fixed width,
  B comma, C pipe); WPS SIF untouched.
- Web module `apps/web/src/bankchan/`: page under Pay (hr, gm) with
  Salary file, Supplier batches and File layouts tabs; per-employee
  status table with explain drawer; audit entry per send and read.
- Pay step: the Demo channel send takes a layout; the bank's result
  lines are matched to the file.

## Tests
- Engine `payment-match.test.ts`; web `bankchan-rules.test.ts`,
  `bankchan-render.test.tsx`; registry tests; E2E
  `e2e/bank-channel.spec.ts` (payables shard) passes on desktop and
  phone (one phone test skipped: top-bar only).

## Remains
- Host-to-host transport refuses with NOT_CONNECTED until a real one
  exists. No cancel, no credentials.
