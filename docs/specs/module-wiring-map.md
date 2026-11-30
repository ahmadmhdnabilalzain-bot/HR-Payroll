# Module wiring map (task 27, LEDGER 24dq)

How the optional commercial modules meet. Rule: a module reaches another
only through a PORT declared in its own `ports.ts` with a fallback that
works when the other module is absent; the real adapter lives in
`apps/web/src/wiring/<a>-<b>.adapter.ts` (new files only). The wiring
module (`wiring/module.ts`) finds every `*.adapter.ts` by one glob, calls
`install()` when the registry builds its slices, and registers each
adapter's effects. An effect (kernel `EffectDef`) runs after a slice
reducer in `demo/state.tsx` and may change another module's slice. It is
pure and idempotent. Nothing in ledger, payables, reports or the shell
imports an adapter.

| Pair | Port (owner file) | Real adapter | Effects (action types) | Fallback (port off) |
|---|---|---|---|---|
| crm to sales | `crm/ports.ts` SalesPort | `crm-sales.adapter.ts` (+ -port, -effect, -link) | `crm-quote-convert`: sales customer + invoice DRAFT, ids written back to the quote and CRM account | CRM keeps its own customer and draft |
| purchase to stock | `purchase/ports.ts` StockPort (`provideStock`) | `purchase-stock.adapter.ts` (+ -items, -moves, -reorder, -effects) | `pur-gr-receive`/`pur-gr-undo`: `stk-in` / `stk-void` by receipt ref; stock out/adjust/void: one draft requisition per low item | receipt only, accrual to the line's own account, no requisition |
| manufacturing to stock | `manufacturing/ports.ts` StockPort | `manufacturing-stock.adapter.ts` | read only: free stock of a part's stock item code counts in the material plan | the plan counts the workshop store only |
| manufacturing to purchase | `manufacturing/ports.ts` PurchasePort | `manufacturing-purchase.adapter.ts` | a planned buy becomes a draft requisition (Purchase's own reducer), dispatched by the caller | requests kept in the module (`reqs`) |
| purchase to payables | `purchase/ports.ts` PayablesPort | `purchase-payables.adapter.ts` | `pur-inv-handoff`: refused whole when the supplier is not in Payables | order closes at receipt, no bill |
| stock to sales (and CRM stock advice) | `crm/ports.ts` StockPort | `stock-sales.adapter.ts` (+ -read); advice port in `crm-stock.adapter.ts` | `sal-inv-decide` sign off: `stk-out` (reason sale); `sal-inv-undo`/`void`: void; `sal-void-undo`: re-issue | no advice, no movement |

Postings: only through the hook (`ledger/books.ts`): sales, stock, assets,
manufacturing (`source: "manufacturing"`, series MF) and purchase (`source: "purchase"`, series GR). With stock on, the
purchase receipt journal drops its inventory half (stock's own movement
journal carries it) so inventory is debited once; the clearing journal is
kept. Every journal has a stable id, so a step taken back removes it.

Link back: `crmAccountOf(state, customerId)` and `customerOfCrm`
(`wiring/crm-sales-link.ts`). Free stock for a sales quote line:
`stockForLine` (`wiring/stock-sales-read.ts`); `sales/QuoteForm.tsx` does
not call it yet.

Removal (docs/ops/new-client-fork.md): delete the module folder, the
adapter files that name it, and its line in `ledger/books.ts`. Nothing
else names them.

Manufacturing (`manufacturing`): ports and adapters above; its folder, its
two adapter files and its line in `ledger/books.ts` go together.
