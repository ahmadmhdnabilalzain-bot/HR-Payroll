import type { Fils } from "./model";

/**
 * Point of sale's two ports (contract rules 1 and 3). Stock never
 * imports pos, and pos never imports stock: the adapter
 * wiring/pos-stock.adapter.ts calls `setStockPort` when it installs.
 * While none is set, the fallback below stands in and the till works
 * whole: a sale goes through, nothing is taken from stock, and no cost
 * of sale is posted (stock posts that itself, per movement).
 *
 * What a port carries is plain data. `host` is the whole demo state,
 * handed to the other side, which knows its own slice.
 */

/** A stock action, as the other side builds it (opaque to pos). */
export type StockStep = unknown;

export interface StockPort {
  /** "none" for the fallback, else the module's name. */
  id: string;
  present: boolean;
  /** Units free to sell of a stock item code; null when the code is not
   * a stock item (or there is no stock). */
  available(host: unknown, code: string): number | null;
  /** The step that takes `qty` units out for a sale; null when it
   * cannot be built. */
  take(host: unknown, code: string, qty: number, ref: string, by: string,
    on: string): StockStep | null;
  /** The steps that put back what `take` took for `ref` and `code`
   * (live movements only): empty when there is nothing to put back. */
  putBack(host: unknown, code: string, ref: string, by: string,
    on: string, note: string): StockStep[];
  /** Units of `code` now taken out for `ref` (live movements). */
  taken(host: unknown, code: string, ref: string): number;
}

/** The fallback: no stock link. */
export const NO_STOCK: StockPort = { id: "none", present: false,
  available: () => null, take: () => null, putBack: () => [],
  taken: () => 0 };

let stock: StockPort = NO_STOCK;

/** The stock port in use. */
export const stockPort = (): StockPort => stock;

/** The adapter calls this on install. `NO_STOCK` takes it back out. */
export function setStockPort(p: StockPort): void {
  stock = p;
}

/**
 * The card terminal. THIS IS A DEMO: no network, no card data, no real
 * credential. It answers by a fixed rule so a walk and a test can ask
 * for either outcome: an amount whose fils part is 13 is declined by the
 * demo terminal; anything else is accepted by the demo terminal. A
 * reference like DEMO-0001 is all that is ever kept.
 */
export interface CardTerminalPort {
  id: string;
  /** Always "Demo terminal" on screen. */
  label: string;
  charge(amount: Fils): { outcome: "accepted" | "declined" };
  refund(amount: Fils): { outcome: "accepted" | "declined" };
}

export const DEMO_TERMINAL: CardTerminalPort = {
  id: "demo", label: "Demo terminal",
  charge: (amount) => ({ outcome: amount % 100 === 13 ? "declined"
    : "accepted" }),
  refund: () => ({ outcome: "accepted" }),
};

let terminal: CardTerminalPort = DEMO_TERMINAL;

export const cardTerminal = (): CardTerminalPort => terminal;

/** Tests swap the terminal; `DEMO_TERMINAL` puts it back. */
export function setCardTerminal(p: CardTerminalPort): void {
  terminal = p;
}

/** "DEMO-0007": the only trace of a card payment that is kept. */
export const demoRef = (n: number): string =>
  `DEMO-${String(n).padStart(4, "0")}`;
