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

## Master refactors the kit relies on (behaviour neutral)
Three small moves, so Finance and HR no longer import payroll code:
1. `signoff/chain.ts` + `signoff/helpers.ts` (meOf, seatOfSession,
   isFils, clean, stampNow, demo clock). payrun/flow re-exports them.
   hirepol, ledger, payables, gexport import the new path.
2. `ui/Status.tsx` (+ status.module.css): Status and Tone left
   pay/parts; ledger, gexport and labour use it; Outside from shell.
3. `demo/makerChecker.ts`: useMakerChecker left pay/parts; reports and
   grid use it. Patch: scratchpad `prep.patch` (git apply).

## State at hand-over (copy of branch claude/build-modularity)
- apps/web `tsc` clean; `pnpm -r typecheck` clean for every package.
- `pnpm lines` clean. Unit tests: 199 of 213 files pass. Ledger trial
  balance (ledger-props, ledger-supplier, ledger-words) passes.
- Fails (snapshot tests that list payroll ids): kernel-registry (10),
  leak-routes (5), seat-matrix (5), ledger-render (4, they expect the
  payroll journal PR-0001), audit-coverage (3), home-inbox (3),
  route-guard, palette-actions, panel-waiting (2 each), esign-d5,
  module-state, phone-round, registry-agree, setup-home (1 each).
  Fix: strip those ids from fixtures/lists (kernel-registry ADDED and
  fixtures/today-set.json, e2e/leak-routes.d, nav/seats.ts grants).

## Not done
- e2e: specs, shards (e2e-shards.mjs), goldens, leak-routes.d,
  blank-allow still name payroll pages; `pnpm e2e:shard verify` fails.
- packages: wps, engine payroll parts, contract, api payroll, demo-data
  payroll sets stay. demo-data and engine are the shared data kernel
  (DemoData.payslip, runPeople, payCalendar feed people and home).
  apps/web/src/api/mock/handlers-payroll.ts is also still there.
- 55 test files were pruned by the kit (their imports are gone).
