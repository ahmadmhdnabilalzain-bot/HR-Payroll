# Payroll depth: final verification (30 Nov 2026)

Branch `claude/build-payroll-depth` (builders A, B, C, D merged).
Demo only; fictional data; headline figures unchanged.

## What was built

| Item | Built | Routes | Detail note |
|---|---|---|---|
| 1 Gratuity accrual and liability report | yes | `#/gratacc` | payroll-depth-b |
| 2 Bulk final settlement, resettlement run | yes | `#/bulkexit`, `#/bulkexit/resettle` | payroll-depth-c |
| 3 Recurring, unit and formula elements | yes | `#/payelements` | payroll-depth-a |
| 4 Pro-rated social-security lines | yes | `#/payelements/contributions` | payroll-depth-a |
| 5 Salary history import, SWIFT on banks | yes | `#/payhist`, `#/payhist/banks` | payroll-depth-c |
| 6 Early-leaving policy, return from leave | yes | `#/attpay`, `#/resume` | payroll-depth-d |
| 7 Attendance in pay, cut-off day | yes | `#/attpay` | payroll-depth-d |
| 8 Loan self-request | yes | `#/loanask` | payroll-depth-b |

Defaults keep the demo story: gratuity posting, attendance pay and
elements are off or flag-only until a company sets them.

## Checks (last run on the merged tree)

- `pnpm lines`: ok (max 80). `pnpm -r typecheck`: ok.
- `cd apps/web && npx vitest run tests/unit`: 279 files, 3041 passed,
  1 skipped.
- E2E on desktop and phone (preview port 4203): `bulk-settle` 3 of 3;
  pay-elements, payroll-depth-b, attendance-pay passed at their
  builders' final commits.
- Golden text (hr, gm): regenerated. Every old line is still present
  (only new routes added and one reorder in payables); headline figures
  unchanged.
- `pnpm e2e:shard verify`: fails only on the known base problem
  (session-reminder listed in two shards), not on payroll specs.

## What remains (honest)

- No ledger journals for bulk batches or resettlement runs.
- Finance seat cannot open the bulkexit and payhist pages.
- The main October run detail is not recomputed with the cut-off day.
- Pay-element next-run view in the pay run does not read elements yet.
- The reducer does not cap a payment at exit to the balance (the
  screen does).
