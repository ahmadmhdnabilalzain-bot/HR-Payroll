import type { EffectDef } from "../kernel/define";
import { provideStock, stockPort } from
  "../purchase/ports";
import { NO_PURCHASE, setPurchasePort } from "../stock/ports";
import type { Adapter } from "./adapter";
import { forgetItems, noteItems, realStockPort } from
  "./purchase-stock-items";
import { realPurchasePort } from "./purchase-stock-port";
import { receiptsEffect, replenishEffect } from "./purchase-stock-effects";

/**
 * Purchase <-> Stock (task 27). `install` hands Purchase the real stock
 * port; `uninstall` takes it back (then `stockPort()` is NO_STOCK: no
 * intent, accrual to the line's own account, and every effect below
 * does nothing, because this file is the only one that knows both).
 *
 * ITEM SET. Purchase asks `hasItem(id)` with no state. The answer is
 * the seeded item ids plus a module-level set of ids last seen in the
 * stock slice. The set is refreshed by the effects below on every
 * purchase receipt step and every stock step (and `stk-item-add`), and
 * it only ever grows within a run. Trade-off: an item added by some
 * route that raised none of those actions is unknown until the next
 * one, and a state replaced wholesale (another run in the same page)
 * keeps ids it no longer holds. The cost is small: only `hasItem`
 * reads it, only requisition and order lines are checked against it,
 * and `uninstall` clears it. No reducer reads anything else that moves.
 */
const itemsEffect: EffectDef = {
  id: "purchase-stock:items",
  types: ["stk-item-add"],
  run(_prev, next) {
    if (stockPort().on) noteItems(next);
    return next;
  },
};

export const adapter: Adapter = {
  id: "purchase-stock",
  install() {
    provideStock(realStockPort);
    setPurchasePort(realPurchasePort);
  },
  uninstall() {
    provideStock(null);
    setPurchasePort(NO_PURCHASE);
    forgetItems();
  },
  // Order matters: on a receipt take-back the stock is voided first,
  // then the replenishment step sees the lower level.
  effects: [itemsEffect, receiptsEffect, replenishEffect],
};
