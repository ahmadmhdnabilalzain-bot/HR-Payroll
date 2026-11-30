import { enabled } from "../tenant/modules";
import type { DemoState } from "../demo/state";
import { reducePayables, type BillInput } from "../payables/state";

/**
 * THE ONLY FILE THAT REACHES OTHER MODULES (contract rule 3). Two
 * ports, each with a default that works when the other module is off.
 * Every port has a test for "other module on" and "other module off".
 *
 * PAYABLES (a hard need, `requires: ["payables"]`; the fallback exists
 * so the rule is testable and the module never breaks): on, a matched
 * bill is handed to Payables as a DRAFT bill (its own screens, its own
 * sign-off, its own payment: nothing is copied). Off, `available` is
 * false: the order closes at receipt, no bill is matched or handed.
 *
 * STOCK (the stock module is built elsewhere and not merged): on, a
 * receipt of an item line also yields stock movement intents and the
 * accrual goes to the stock account; off, receipt only, no movement,
 * the accrual goes to the line's expense account. The stock module
 * reads `stockIntents` (stock-intents.ts) and calls `provideStock` at
 * merge.
 */
export interface PayablesPort {
  available: boolean;
  /** Save a draft bill in Payables; the new bill's id, or null if
   * Payables refused it (the state is then unchanged). */
  saveBill<S extends DemoState>(s: S, bill: BillInput, by: string,
    on: string): { state: S; billId: string | null };
}

export const NO_PAYABLES: PayablesPort = {
  available: false,
  saveBill: (state) => ({ state, billId: null }),
};

export const REAL_PAYABLES: PayablesPort = {
  available: true,
  saveBill(s, bill, by, on) {
    const next = reducePayables(s, { type: "pay-bill-save", bill, by, on });
    const made = next.payables.bills.length > s.payables.bills.length;
    return { state: next, billId: made ?
      `bill-${s.payables.next.bill}` : null };
  },
};

export function payablesPort(): PayablesPort {
  return enabled("payables") ? REAL_PAYABLES : NO_PAYABLES;
}

/** What the stock module gives Purchase when it is on. */
export interface StockPort {
  on: boolean;
  /** The ledger account stock is held in (inventory). */
  account: string;
  /** Is this a stock item? A line with a known item moves stock. */
  hasItem(itemId: string): boolean;
}

export const NO_STOCK: StockPort = { on: false, account: "",
  hasItem: () => false };

let provided: StockPort | null = null;

/** The stock module calls this when it loads (controller wires it). */
export function provideStock(p: StockPort | null): void {
  provided = p;
}

/** The port for a given provider and switch (the default reads both). */
export const stockPortWith = (p: StockPort | null, on: boolean)
  : StockPort => p !== null && on && p.on ? p : NO_STOCK;

export function stockPort(): StockPort {
  return stockPortWith(provided, provided !== null && enabled("stock"));
}

/** The account a received order line accrues to: the stock account
 * when stock is on and the line is a known item, else its own. */
export const accrualAccount = (l: { account: string;
  itemId: string | null }, stock: StockPort): string =>
  stock.on && l.itemId !== null && stock.hasItem(l.itemId)
    ? stock.account : l.account;
