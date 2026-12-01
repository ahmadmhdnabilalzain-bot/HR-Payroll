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
- Wave 8: setup/wps-route and the pay.gm, pay corrections and pay notice
  screens (inside pay); desk policygap loses its advance, loan and chain
  comparisons; labourrules reads no run. Payroll e2e specs leave shards.d.
- Their per-module files (shards.d, leak-routes.d, e2e and unit specs).
- Edits (data) in every core file that reached into those folders; dead
  "pay-run" links go Home. Recon, pension, benchmarks, peopleterms,
  airticket, exppolicy, taxreturns, residency, hirecost, parttime stay:
  Finance or HR (recon keeps its model, state and audit; its pages
  lived under the pay run and go).

## Master refactor: APPLY THIS PATCH FIRST
`payroll.json` is valid for HEAD 97716df1 AFTER `prep3.patch` (scratchpad;
behaviour neutral, proved: lines, typecheck and unit tests equal the
baseline). Without it the kit leaves 65 type errors (Finance and HR
modules still import payrun/flow, pay/derive, otherpay css).
1. Non-payroll importers of `payrun/flow/{view,model,state,chain}` use
   `signoff/helpers` or `signoff/chain` (76 files); crm-boundary test
   names `signoff`.
2. `signoff/ChainList.tsx` + `chain.module.css` (taxreturns).
3. `lib/dayWho.ts` (dayMonth, whoIs) for the recon pure parts.
4. `ui/payform.module.css` (was otherpay.module.css), `ui/AmountInput.tsx`
   (AmountInput, tryAmt, filsOfInput) for taxreturns and talentx.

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

## Wave 9 and verification (1 Dec 2026, re-run on HEAD 07bbeb399)
Strict single run of `payroll` and the sets `all-optional` and
`finance-only`: lines, typecheck, shard verify and the trial balance
tests pass; the unit suite and the script tests fail only on the
master baseline (ui-conformance x2; pg list, tenant-words,
ci-coverage). Not run: Playwright, goldens, PostgreSQL api tests,
package unit tests.
- Fixed here: the people screen now passes the month to `Payslip` (the
  past-payslip page was merged into it), so the `People.tsx` edit and
  strip follow that text; the hard-coded slice total (119) is gone, the
  registry test computes it; the `demo-settlement` and `payslips-list`
  specs leave with their shard entries.
- Master refactors, no behaviour change: contracts, helpdesk and the
  till read `meOf` from `signoff/helpers`, not the pay run view.
