# Purchase module (task 17): design and build notes

Binding: docs/specs/2026-11-30-commercial-modules-contract.md and the
SHARED HEADER of docs/BUILD-BRIEFS.md. This file is the working design
for the five build areas. Read `apps/web/src/purchase/model.ts`,
`derive.ts`, `access.ts`, `ports.ts`, `helpers.ts`, `usePur.ts`,
`Bits.tsx`, `words.ts`, `state.ts`, `PurchaseView.tsx` first: they are
the fixed skeleton. Do not change their exports; if you need a change,
add to your own files, or tell the integrator in your final report.

## Shape
- Slice `purchase` in DemoState (`s.purchase: PurchaseState`, model.ts).
  Default OFF (`sectors: []` in module.ts); tests turn it on with
  `setTenantConfig` (apps/web/src/tenant/tenant.ts) naming
  `modules.purchase.enabled = true` and `modules.payables`.
- Money: whole fils (safe integer). Quantity: whole thousandths ("milli").
  Maths only through `@payroll/engine` purchase functions
  (packages/engine/src/purchase): `purchaseNet`, `lineAmounts`,
  `orderTotals`, `signOffRoute`, `compareQuotes`, `matchWithTolerance`,
  `accruedNotBilled`, `supplierPerformance`.
- Reducers: one file per area (`reduce-req.ts`, `reduce-po.ts`,
  `reduce-gr.ts`), each exporting `XAction`, `X_TYPES`, `reduceX`.
  Action type prefixes: `pur-req-*` and `pur-rfq-*` (area 2), `pur-po-*`
  and `pur-set-*` (area 3), `pur-gr-*` and `pur-inv-*` (area 4). Every
  action carries `by` (person id) and, where it stamps a date, `on` (ISO
  date from the demo clock: `pur.today`; never Date.now / new Date).
  The reducers are pure, validate everything (clean text with
  helpers.clean, safe integers, ids that exist, seat via access.ts),
  return `s` unchanged on any refusal, and never trust the UI.
  Counters come from `p.next` (made in the reducer, StrictMode safe).
- Nobody signs off their own request (maker !== signer) and each route
  step is signed by a seat holding that role (`signRole(seat)`).
- Taking a step back: every decision has an undo by the same person
  while nothing later depends on it (audit line for the undo too).
- Payables is reused, never copied: suppliers come from
  `pur.pay.suppliers` (Payables' master; "Add supplier" links to
  `#/payables/suppliers/new`), the bill goes through `ports.ts`.
- Seats (access.ts): purchasing officer (HR / GM in the demo), department
  head (manager), finance officer (finance grant listing purchase ids).
- Match: three-way, at `p.settings.tolerances` (basis points + fils).
  `derive.matchOf`. A bill that does not match may be handed over only
  by a finance seat with a reason (`exceptionReason`), and is flagged.
- GRNI accrual (area 4 `postings.ts`): on receipt Dr the line's account
  (or the stock account when stock is on and the line is an item), Cr
  2020; when the handed-over bill is BOOKED in Payables, the accrual it
  covers is reversed (Dr 2020, Cr the same accounts) and Payables' own
  bill journal carries the expense. Journal ids `auto:purchase:grn:<id>`
  and `auto:purchase:clear:<invoiceId>`, `ruleId` `purchase-grni` /
  `purchase-grni-clear`. Cumulative rounding (telescoping) so a fully
  received and billed line leaves exactly zero in 2020.

## Language and rules (every file)
Lines at most 80 characters (`pnpm lines`); type tokens only
12/13/15/17/22/28/56 px; ink/paper/grey only; 44 px tap targets; motion
fail-open (ui/safeAnimate.ts for any `.animate(`); British spelling;
Arabic parity (same `{placeholders}`); never the word "approved" (sign
off / book / decline); never the English word "bank" on screen or in
web source (the tenant words ratchet counts it: say "payment account",
"statement"); no compliance, certification or regulator claim; no
prices; fictional data; no `Date.now()` / `new Date()`; Money only via
`<Amt/>` / `<Money/>`, amount fields via `AmountInput` (masked while
amounts are hidden); IT sees no amounts. An audit line for every action
(names and numbers, never an amount). An explain drawer
(`components/explain/Explain.tsx`) for any derived figure. No dead
clicks: every row opens something (RowLink/useRowLink patterns, see
payables Bills.tsx). Each screen: heading, empty state, error state.
Do not edit shared files outside your list. Do not run more than one
heavy process (tsc/vitest) at a time; run only your own tests.
Commit nothing (the integrator commits); do not push.
