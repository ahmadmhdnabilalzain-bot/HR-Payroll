# Removal kit: the Payroll group (payroll.json)

Run on a COPY: `node scripts/remove-module.mjs payroll --root <copy>`.
`needs: ["hr"]`: removing HR removes Payroll. Payroll does not need
Finance: the ledger keeps its trial balance, bills, books and journals.

## What it removes
- Folders: pay (gate, more, sandbox, variable, commission, elements),
  payrun, payfx, otherpay, commissions, intel/pay, leaveadv, exitdocs,
  netchange, regulated-roles, and the payroll modules midmonth, dedbasis,
  selpay, runkey, attpay, loanask, bulkexit, bankchan, settle-difc,
  payhist, gratacc; plus the pay-only files in demo, demo/data, nav/areas,
  home, people, me, absence, setup, reports, grid, item, schedule.
- Their per-module files (shards.d, leak-routes.d, e2e and unit specs).
- Edits (data) in every core file that reached into those folders; dead
  "pay-run" links go Home. Recon, pension, benchmarks, peopleterms,
  airticket, exppolicy, taxreturns, residency, hirecost, parttime stay:
  Finance or HR (recon keeps its model, state and audit; its pages
  lived under the pay run and go).

## Master refactors the kit relies on (behaviour neutral)
Patch `prep2.patch` (scratchpad) on top of the first one:
1. Every non-payroll importer of `payrun/flow/{view,model,state,chain}`
   uses `signoff/helpers` or `signoff/chain` (72 files); crm-boundary
   test names `signoff`.
2. `signoff/ChainList.tsx` + `chain.module.css` (taxreturns).
3. `lib/dayWho.ts` (dayMonth, whoIs: recon pure parts).
4. `ui/payform.module.css` (was otherpay.module.css) and
   `ui/AmountInput.tsx` (taxreturns forms).

## After the kit runs (one command)
`cd apps/web && LEAK_ROUTES_WRITE=1 npx vitest run \
  tests/unit/leak-routes.test.ts` rewrites e2e/leak-routes.d.

## Plain limits
- BACKEND STAYS: packages/wps, api payroll, engine payroll parts,
  contract and demo-data payroll sets are the shared data kernel
  (DemoData.payslip, runPeople, payCalendar feed people and home).
  Accepted. api/mock/handlers-payroll.ts too.
- E2E: payroll-only specs are deleted and leave their shards (shards.d).
  Other specs and the goldens were not run on the copy.
- Without payroll the ledger posts no pay journals (supplier, books and
  hook journals stay). Cut tests: ledger-render payroll cases, home-inbox
  link cases, schedule pay cases, undo cases for IBAN and salary holds.
- The "explain net pay" and "run pay" palette actions stay registered.
