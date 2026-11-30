# Manufacturing (gap 1), 30 Nov 2026

Branch claude/build-manufacturing, from claude/integration-wave8. Master
repo: everything ON (LEDGER 24dm). No pull request, no deployment, no
Render access. Demo company: a small fictional joinery, "Dunes Workshop
(demo)", carried inside the module because Zarqan Demo Bank is not a
manufacturer. Every figure is made up.

## What was built (apps/web/src/manufacturing)
- **Parts** (bought, sub-assembly, finished) with unit, standard cost,
  lead days, lot size, safety stock, supplier (text) and an optional stock
  item code. Workshop store quantities are the module's own (opening,
  receipts, issues).
- **Bills of materials**: multi-level, versioned (draft, active, retired;
  one active per part), alternatives by group, scrap allowance in basis
  points, where-used, multi-level explosion with bought-part totals, a
  cycle check on save (math/bom.ts).
- **Routings and work centres**: steps with setup and run minutes per
  unit, in-house at a centre or **subcontracted** to a named supplier with
  a fee per unit; centres carry minutes per day and standard labour and
  overhead rates (integer fils per hour).
- **Production orders**: draft, released, in progress, done (and
  cancelled). Release freezes the bill, the routing, the standard cost per
  unit and the chosen alternatives, and **reserves material**. Issue and
  return of components (stock held for other orders cannot be taken),
  finish steps in sequence, send to and back from a supplier, receive
  finished goods, **scrap and rework**, close with the standard against
  actual variance split into material usage, conversion and subcontract,
  reopen, take back any recorded step.
- **Costing**: material at standard, labour and overhead absorbed on
  actual minutes at the centre's standard rates, subcontract fee actual.
  WIP is relieved at the standard of GOOD units only, so scrap and slow
  work show as variance (math/costing.ts; the parts sum to the total).
- **Material plan (MRP)**: net requirements by day from demand, free stock
  (less safety), open purchases and open orders, lot size and lead time,
  low-level codes, alternatives at their primary. Suggests production
  orders (made into drafts) and purchase requests (through the purchase
  port, else kept in the module). Late flag when the release day passed.
- **Capacity and schedule**: load per work centre per day (basis points),
  overload, and a simple finite schedule (earliest due first, Monday to
  Friday) with late flags.
- **OEE tile** on the overview: availability x performance x quality per
  centre from shift logs, with an explain drawer.
- Explain drawers for every figure, an audit line for every action, seat
  access (HR and General manager; IT, managers, employees and the
  read-only board see a heading and one line), Arabic parity.

## Books (ledger/books.ts hook, one journal per event)
| Event | Journal |
|---|---|
| Material issued | Dr 1330 WIP, Cr 1320 Inventory (bought part) or 1340 Finished goods (made part) |
| Operation or rework | Dr 1330, Cr 5540 Production costs absorbed |
| Subcontract fee | Dr 1330, Cr 2020 Accrued expenses |
| Good units received | Dr 1340 Finished goods, Cr 1330 |
| Order closed | Dr 5530 Production variances, Cr 1330 (reverse when cheaper) |
New chart accounts 1330, 1340, 5530, 5540 are in the demo chart and in
packages/api/src/ledger/templates/accounts.json (the drift test passes).
Journal series MF. Seeded history posts nothing; a rebuild never doubles a
journal; taking a step back removes its journal. WIP of a closed order is
nil (tested).

## Ports and one-way dependency
`manufacturing/ports.ts` holds the two ports with fallbacks. The real
adapters are `wiring/manufacturing-stock.adapter.ts` (reads the free
stock of a part's stock item code, never writes) and
`wiring/manufacturing-purchase.adapter.ts` (builds a draft requisition
through Purchase's own reducer). Delete Stock or Purchase and the
fallbacks stand. Only `ledger/books.ts` (the posting hook) and `wiring/`
name Manufacturing; a unit test fails the build on any other import, and
on any Manufacturing import of stock, purchase, sales, crm or payables.

## Shared files touched (minimal)
ledger/accounts.ts and the API chart JSON (4 accounts), ledger/derive.ts
(source key and series MF), ledger/words.ts (one source word),
ledger/books.ts (one line), nav/groups.ts (one group), and the two
registry tests' ADDED lists (kernel-registry, module-state).

## Decisions taken (no controller to ask; conservative default each)
1. **Own store, not stock's.** Manufacturing keeps its own part balances.
   Stock's "used" movement posts Dr cost of goods sold, which is wrong for
   a production issue, and stock's postings are not mine to edit. So stock
   is read only (free stock of a mapped item counts in the plan) and
   nothing is written to it. Intents for a later stock-side wiring are not
   built.
2. **Whole-unit quantities** (as Stock). A bill line is an integer; scrap
   allowance is basis points on top, rounded up per order.
3. **Standard per unit at the part's lot size**: the routing's setup is
   spread over the lot, so a smaller order shows setup as conversion
   variance.
4. **No ERP clone** was present (/home/user/erp): the maths was written
   from scratch, not ported.
5. **Access**: HR and General manager only, no new grants in nav/seats.ts
   (a shared registry). A finance seat can be added by listing the eight
   `mfg.*` areas there.
6. **Nav**: a new "Manufacturing" group in the pay section (one line in
   nav/groups.ts), counts only its own open planned orders.
7. **Purchase line account** 6110 (the one stock reorders use: Purchase's own list has no materials account) for planned material requests; Purchase
   and Payables own the rest.
8. **A seeded order and the opening quantities are history** (`seed`): no
   journal, so the default story's trial balance and all headline figures
   are untouched.
9. The advisor tool was not available in this session; the independent
   review was run with a fresh reviewer agent instead.

## Not built (honest)
Lot tracking and serials, engineering change control, shop-floor barcode
capture, machine maintenance, tool life, work-in-progress ageing, byproducts
and co-products, planning of capacity inside MRP (capacity is a separate
view), multi-currency, stock movements written into the stock module.

## Tests and proof (head commit is in the report)
- Unit: mfg-math-* (74), mfg-core (23), mfg-master-render (16),
  mfg-ops-render (31); registry, module-state, chart drift, panel labels,
  leak-routes lists regenerated for the new routes.
- e2e: `e2e/manufacturing.spec.ts` in its own shard `manufacturing`
  (desktop and phone pass): every page heading, release of MO-0002,
  a part added, the plan run, and "Waiting for a decision" still 4.
- Golden text regenerated (hr, gm). The committed files were already
  behind the integration branch (they still said "7 to check"; the story
  is 2 stop pay and 6 to check), and the new routes and the
  Manufacturing group add wording. Figure proof: none of net 933,730.94,
  gross 938,680.94, file 908,430.94 / 25,300.00 held, leaver 191,702.27
  or the hiring totals is among the removed lines; Waiting for a decision
  stays 4.
- Independent review (fresh reviewer agent; no advisor tool in this
  session): 10 findings, all fixed (undo of issues and returns, double
  planning of buys, draft-order components in MRP, BOM activate cycle
  check, routing lock while orders are live, part kind freeze, rework
  undo link, close date) with regression tests.
- Known failing before this work, not touched: crm-removal (a stray
  api test file) and ui-conformance (stale audit JSON); group-tabs times
  out under load but passes alone.

## Filled demo (owner order, 30 Nov 2026)
Merged origin/claude/integration-wave8 first (registries are per-module
files: `kernel.expect.ts`, `state.reviewed.ts`, `e2e/shards.d/`). The demo
now opens filled: 12 parts (3 finished products, 2 sub-assemblies), 5
bills (3 levels, alternatives), 3 work centres, 8 orders in every state
(draft, released, in progress with the leg-set step out at the supplier,
done with a standard-against-actual variance), held material, a partial
issue, scrap and rework, an MRP run on the demo day with suggestions,
capacity load and a schedule, and ten working days of OEE shifts. All
history is dated on or before 2026-10-27 and posts nothing; an order with
history (MO-0001, 4, 5, 7) and every later step on it also posts nothing.
Known limit: opening workshop stock was never debited in the books (it is
from before the books window, as in Stock), so issuing it on a live order
credits 1320 or 1340 below the opening; the Stock tie page may then differ
until an opening balance is booked.
