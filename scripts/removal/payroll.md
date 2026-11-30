# Removal kit: the Payroll group (payroll.json)

Run on a COPY: `node scripts/remove-module.mjs payroll --root <copy>`.
`needs: ["hr"]`: removing HR removes Payroll. Payroll does not need
Finance: the ledger keeps its trial balance, bills and journals.

## What it removes
- Folders: pay (incl. gate, more, sandbox, variable, commission),
  payrun, payfx, otherpay, commissions, intel/pay, leaveadv, exitdocs,
  recon, netchange, regulated-roles, and the pay-only files in demo,
  demo/data, nav/areas, home, people, me, absence, setup, reports, grid.
- Edits (data): every core file that reached into those folders
  (demo/state, audit-actions, audit-gaps, approvals, figures, ledger
  sources, home, people profile, reports hub, nav core, shell actions,
  tests that list files or areas). Dead "pay-run" links go to Home.

## After the kit runs (one command)
`cd apps/web && LEAK_ROUTES_WRITE=1 npx vitest run \
  tests/unit/leak-routes.test.ts` rewrites e2e/leak-routes.d for the
copy (the file lists are generated; the kit only removes the code).

## Master refactors (already in master, behaviour neutral)
`signoff/` (chain, meOf, seat, clock helpers), `ui/Status.tsx`,
`demo/makerChecker.ts`: Finance and HR no longer import payroll code.

## State (copy of branch claude/build-modularity)
- `pnpm -r typecheck`, `pnpm lines`, `pnpm lines:test`: pass.
- apps/web unit tests: 212 of 212 files pass (55 pruned by the kit,
  a few payroll-only cases cut). Ledger trial balance tests pass.
  Registry snapshot tests read `PAYROLL_GONE` (tests/helpers/files.ts).
- `pnpm e2e:shard verify`: only the HEAD session-reminder problems.

## Plain limits
- BACKEND STAYS: packages/wps, api payroll, engine payroll parts,
  contract and demo-data payroll sets are the shared data kernel
  (DemoData.payslip, runPeople, payCalendar feed people and home).
  Accepted: they are not deleted. api/mock/handlers-payroll.ts too.
- E2E: payroll-only specs are deleted and leave their shards. Other
  specs and the goldens (e2e/golden) were not run against the copy;
  those that walk Home, the pay run or payslips need a rerun.
- Without payroll the ledger posts supplier journals only; four
  ledger-render cases and three home-inbox link cases were cut.
- Dead pay-run links go Home; the "explain net pay" and "run pay"
  palette actions stay registered but open nothing.
