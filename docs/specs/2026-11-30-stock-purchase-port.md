# Stock and purchase: the port contract

Status: contract for the build-purchase session. Stock is built and
tested without purchase; this note is what purchase must implement so the
two meet. No prices are in this note; all data is fictional.

## Direction of imports

- Purchase imports `apps/web/src/stock/ports.ts` only (types
  `IncomingLine`, `ReqLine`, `PurchasePort`, and `setPurchasePort`).
  It may also read `receivedAgainst` from `stock/receipts.ts`.
- Stock never imports purchase. While no port is set, `NO_PURCHASE`
  stands in (`present: false`, no lines, `requisition` returns null).

## Registering

Purchase's `module.ts` calls, once at load:

```ts
setPurchasePort({ id: "purchase", present: true, incoming, requisition });
```

`host` in both functions is the whole demo state (`DemoState`), passed
as `unknown`; purchase reads its own slice from it.

## `incoming(host): IncomingLine[]`

One entry per OPEN purchase order line (ordered, not cancelled, and not
fully received as purchase sees it). Fields:

- `poId`, `lineId`: stable ids; stock keys a receipt on the pair.
- `poNumber`: the number people read ("PO-0001"), kept on the movement.
- `itemCode`: the stock item's `code` the line orders (the join key;
  a line for a code stock does not know is shown but cannot be received).
- `supplier`: the supplier's name, for display.
- `qty`: units ORDERED on the line, whole numbers. Do not subtract
  what stock received: stock subtracts it itself.
- `expected`: ISO day, or "".
- `unitCost`: the line's cost per unit in fils (integer), the default on
  the receive form.

## `requisition(host, lines, by, on): unknown`

Returns the purchase action (a normal demo `Action`) that raises a
requisition for `lines` (`itemId`, `code`, `name`, `qty`), or null when
purchase cannot take it. Stock dispatches that action together with its
own `stk-req-raise` (via "purchase"); on null it keeps the request
itself (via "stock").

## Receipts

Goods are received in Stock (`#/stock/receipts/<po>/<line>`) with a
`stk-in` movement, `source: "purchase"`, and `po: { id, line, no }`.
Stock refuses it unless the line is in `incoming(host)` for that item
code (`po-unknown`) or the units exceed ordered less received
(`po-over`). The units still to come are computed, never stored:
`incoming.qty - receivedAgainst(world, po)`. A receipt taken back with
`stk-void` frees the units again. Purchase reads receipts from the
movements that carry `po` (through `receivedAgainst`, or its own
StockPort), so it needs no message from stock.

## Posting

A receipt posts like any stock in: Dr 1320 Inventory, Cr 2020 Accrued
expenses, journal `auto:stock:mov:<movement id>`. Purchase's supplier bill
then matches the accrual (clears 2020). Stock never posts a payable.

## When a side is absent

- Purchase absent: no incoming units, the Receipts page says purchase
  orders are not part of this copy and points to Stock in on Movements; a
  reorder request is kept by stock alone; a `stk-in` with `po` is refused.
- Stock absent: purchase works on its own; nothing here is needed.
