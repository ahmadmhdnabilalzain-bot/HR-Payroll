import type { Fils } from "./model";

/**
 * Manufacturing's two ports (contract rule 3). THIS IS THE ONLY FILE
 * THAT NAMES ANOTHER MODULE'S IDEAS: the real adapters sit in
 * wiring/manufacturing-*.adapter.ts and call `setStockPort` and
 * `setPurchasePort` when the registry builds. Delete Stock or Purchase
 * and the fallbacks below stand: Manufacturing keeps its own store and
 * its own list of purchase requests, and everything still works.
 *
 * Finance and Stock never import Manufacturing. Stock is read, not
 * written: a part that carries a stock item code lets planning count
 * the free stock of that item, and the movement intents Manufacturing
 * derives are plain data the stock side may read (never a posting).
 */

/** What stock says about one item code. */
export interface StockPort {
  id: string;
  present: boolean;
  /** Free stock (on hand less held) of a stock item code, or null. */
  free(host: unknown, code: string): number | null;
}

export const NO_STOCK: StockPort = { id: "none", present: false,
  free: () => null };

/** A line to ask Purchase for. */
export interface BuyLine {
  partId: string;
  code: string;
  name: string;
  qty: number;
  estUnit: Fils;
}

export interface PurchasePort {
  id: string;
  present: boolean;
  /** The purchase action that raises a draft requisition, for the
   * caller to dispatch; null when Purchase cannot take it. */
  requisition(host: unknown, lines: readonly BuyLine[], title: string,
    needBy: string, by: string, on: string): unknown;
}

export const NO_PURCHASE: PurchasePort = { id: "none", present: false,
  requisition: () => null };

let stock: StockPort = NO_STOCK;
let purchase: PurchasePort = NO_PURCHASE;

export const stockPort = (): StockPort => stock;
export const purchasePort = (): PurchasePort => purchase;
export function setStockPort(p: StockPort): void { stock = p; }
export function setPurchasePort(p: PurchasePort): void { purchase = p; }
