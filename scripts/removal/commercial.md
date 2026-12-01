# Removal kit: the commercial groups (sales, inventory, procurement)

Groups: `sales` (crm + sales: customers, quotes, invoices, receipts,
aging; needs finance), `inventory` (stock; needs finance, see below),
`procurement` (purchase; needs finance). Fixed assets and budgets are
not groups of their own: they sit in the `finance` group (contract
section 5) because they read the ledger.
Run on a COPY: `node scripts/remove-module.mjs sales,inventory --root
<copy>`. The paths are the REAL code of integration wave 8 (the first
files were written before the code existed).

## What each group removes
- sales: web folders crm and sales, their e2e specs, leak-route files,
  unit tests (`crm*`, `sales-*`), tests/helpers/crm-*; API folder crm,
  routes/crm.ts and migration 951_crm.sql; contract crm, crm-api,
  crm-templates, errors-crm, examples-crm, registry-crm, routes-crm;
  engine crm and its `./crm` export; their tests; the wiring adapters
  crm-sales*, crm-stock and stock-sales*; three desk ideas that read
  sales directly (desk/quota, desk/hiroi, desk/cashflow, a known
  exception in module-boundary.test.ts), with their tests and specs.
- inventory: web folder stock, its two e2e specs, leak-route file and
  unit tests (`stock-*`); the wiring adapters crm-stock, purchase-stock*
  and stock-sales*. Stock is web only: no API, contract or engine code.
- procurement: web folder purchase and its tests (`purchase*`); API
  routes/purchase.ts and its tests; contract purchase, examples,
  registry, routes; engine purchase; spec, leak-route file; the wiring
  adapters purchase-payables and purchase-stock*.
- finance (added): web folders assets and budgets, their specs,
  leak-route files and unit tests (`assets-*`, `budgets-*`).

## Edits (data) that cut every caller
- Posting hook: `ledger/books.ts` imports `sales/postings`,
  `stock/postings`, `assets/postings` and `purchase/postings` (plus
  `purchase/ports` for the stock half of goods received not billed).
  Each group strips its import, its list entry and, for purchase, the
  `withoutStockHalf` helper. The hook keeps working with any subset:
  `booksPostings` is then the list of the modules that are left.
- `shell/records.ts` (palette records of sales), the nav group "sales",
  the two sales seats and every area id in `nav/seats.ts`, the CRM
  texts in i18n errors, the web `api/contract.ts` re-exports, the
  Setup home lines, API `app.ts` / `expense-app.ts` mounts, contract
  and engine barrels, API test helpers (flow, seed rows, leak test),
  the MCP report catalogue rows, the blank-page allow-list and the
  seat-matrix count.
- Registries are per module now (`kernel.expect.ts`, `state.reviewed.ts`
  in the folder, `e2e/shards.d/<group>.json`): they go with the folder
  or by one delete. What is still central is cut by strips: the inbox
  note and task id lists of kernel-registry.test.ts, the two wiring
  entries of module-state.test.ts, `shards.d/intel.json` (desk specs),
  `shards.d/books.json` (assets, budgets), the blank-page allow-list,
  the golden text sections of the removed routes, the MCP report
  catalogue rows, the seat-matrix count and the boundary exceptions.

## Ports and soft links (verified)
Removing one commercial module leaves the others compiling and their
unit tests passing: the posting hook lists what is there, the wiring
module finds its adapters by one glob (`*.adapter.ts`) and the
adapters of a removed module go with it, and every port keeps its
fallback (`purchase/ports.ts`, `crm/ports.ts`, `stock/ports.ts`).

## inventory needs finance (differs from the first plan)
The first plan said inventory needs none. The real stock folder reads
the ledger (`useLedger`, `ledger/state`, `ledger/derive`), so a copy
with Finance removed and stock kept does not compile. The group says
`needs: ["finance"]`: removing Finance removes stock. Making it stand
alone is a master refactor (a port for the ledger reads in stock).

## After the kit runs
1. `cd apps/web && LEAK_ROUTES_WRITE=1 npx vitest run \
   tests/unit/leak-routes.test.ts` rewrites e2e/leak-routes.d and .t
   (generated lists; the two sales seats leave every file).
2. Golden text (e2e/golden/*.golden.txt) holds the purchase pages and
   the menu words of the removed modules: regenerate in a browser
   (`GOLDEN_WRITE=1 ... golden-text.spec.ts`). Not run here.
3. The e2e specs of other modules were not run against a copy.

## Wave 9 and verification (1 Dec 2026, re-run on HEAD 07bbeb399)
Strict single runs of `sales`, `inventory` and `procurement`, and the
sets `all-optional` and `hr-payroll-only`: lines, typecheck, shard
verify and the finance check pass; the unit suite and the script tests
fail only on the master baseline (ui-conformance x2; pg list,
tenant-words, ci-coverage). Not run: Playwright, goldens, PostgreSQL
api tests, package unit tests.
- New modules and where they go. Each module keeps working without the
  others through its own ports, so only the adapter between two modules
  goes with the group that removes the other side:
  - point of sale (`pos`): stays with sales, inventory and procurement
    removed. It posts through the ledger hook, so the Finance group
    deletes it. `pos-stock.adapter.ts` goes with inventory
    (`pos-boundary.test.ts` loses its adapter lines).
  - contracts: stays. `contracts-crm` goes with sales,
    `contracts-purchase` with procurement, `contracts-suppliers` with
    Finance; `contracts-docs` stays. The ports test keeps three
    adapters and no deal picker when sales goes.
  - helpdesk: stays. `crm-helpdesk.adapter.ts` goes with sales, with
    its line in the reviewed module-state list.
- Seats: `seats.ts` now also holds the two service seats, so the sales
  edits cut only `sales_manager` and `sales_rep` and re-wrap the list.
- The posting hook edit for stock keeps a newline so the line stays
  within 80 characters when sales stays.
- Master refactors, no behaviour change: the boundary tests of
  contracts and helpdesk scan only folders that exist.
- HEAD 07bbeb399 added demo opening journals (7 sales, 6 supplier, 1
  stock, 4 assets, 1 purchase): the posting hook edits cut each opening,
  the VAT return reads sales through a stub row type when Sales goes,
  and the ledger page links are blanked. Master refactor: the opening
  count in three tests comes from `tests/unit/ledger-only.ts`
  (`OPENING_JOURNALS`, by modules present). Budget variance tests and
  the VAT box figures are cut or re-valued without Sales.
