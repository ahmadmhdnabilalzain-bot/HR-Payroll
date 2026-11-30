import type { Fils } from "./model";

/**
 * Stock's side of the purchase port (contract rules 1 and 3). Stock
 * never imports purchase: purchase, when it is built into a copy,
 * calls `setPurchasePort` once at load with its own implementation.
 * While none is set, the default below stands in and stock works whole:
 * no incoming lines, no order to receive against, and a reorder request
 * kept by stock itself (reqs in the stock state).
 *
 * What the port carries is plain data, so nothing here reads purchase's
 * state shape: `host` is the whole demo state, handed straight to the
 * purchase side, which knows its own slice.
 */

/** One open purchase order line, as purchase reports it. `qty` is what
 * purchase still shows as ordered; stock subtracts what stock itself
 * has booked against the line (receivedAgainst in receipts.ts), so
 * purchase need not hear of a receipt for the figures to agree. */
export interface IncomingLine {
  poId: string;
  poNumber: string;
  lineId: string;
  /** The stock item's code the line orders. */
  itemCode: string;
  supplier: string;
  qty: number;
  /** Day expected ("" when not given). */
  expected: string;
  unitCost: Fils;
}

/** A line to ask for in a requisition. */
export interface ReqLine { itemId: string; code: string; name: string;
  qty: number }

export interface PurchasePort {
  /** "none" for the fallback, else the module's name. */
  id: string;
  present: boolean;
  /** Where goods are received (a hash link), when purchase receives
   * and moves the stock itself: stock then records no receipt of its
   * own, and a second one would count the goods twice. */
  receiveHref?: string;
  /** Open order lines. */
  incoming(host: unknown): readonly IncomingLine[];
  /** The purchase action that raises a requisition for these lines, to
   * dispatch with the stock one; null when purchase cannot take it. */
  requisition(host: unknown, lines: readonly ReqLine[], by: string,
    on: string): unknown;
}

/** The fallback: purchase is absent. */
export const NO_PURCHASE: PurchasePort = { id: "none", present: false,
  incoming: () => [], requisition: () => null };

let current: PurchasePort = NO_PURCHASE;

/** The port in use. */
export const purchasePort = (): PurchasePort => current;

/** Purchase calls this once when it loads. Pass `NO_PURCHASE` to take
 * it back out (tests do). */
export function setPurchasePort(p: PurchasePort): void {
  current = p;
}
