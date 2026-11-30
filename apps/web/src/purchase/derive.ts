import {
  accruedNotBilled,
  lineAmounts,
  matchWithTolerance,
  orderTotals,
  purchaseNet,
  vatRatesOn,
  type Amounts,
  type GrniLineIn,
  type LineIn,
  type MatchLineIn,
  type MatchOut,
} from "@payroll/engine";
import type { World } from "../payables/model";
import type {
  Invoice,
  Milli,
  Order,
  OrderLine,
  PoTaxCode,
  PurchaseState,
  Receipt,
} from "./model";

/**
 * What an order has become, derived from the rows (never stored): the
 * quantity received, the quantity billed, the value open, and the
 * three-way match of a bill. Taking any step back changes these at
 * once. `pay` is Payables' world, or null when Payables is off (the
 * port's fallback): with no Payables nothing is ever billed here and
 * an order closes at receipt (ports.ts).
 */

/** VAT rate in basis points for a decided tax code on a date. */
export function vatBpOf(code: PoTaxCode, date: string): number {
  if (code !== "SR") return 0;
  try {
    return Number(vatRatesOn(date).standardBps);
  } catch {
    return 0;
  }
}

export const lineIn = (l: OrderLine, date: string): LineIn => ({
  id: l.id, qtyMilli: l.qtyMilli, unitFils: l.unitFils,
  vatBp: vatBpOf(l.taxCode, date) });

export const lineNet = (l: OrderLine): number =>
  purchaseNet(l.qtyMilli, l.unitFils);

/** Net, VAT and gross of an order, at the rate on the order's date. */
export const orderAmounts = (o: Order): Amounts =>
  orderTotals(o.lines.map((l) => lineIn(l, o.on)));

export const lineAmountsOf = (o: Order, l: OrderLine): Amounts =>
  lineAmounts(lineIn(l, o.on));

/** Receipts of one order, oldest first. */
export const receiptsOf = (p: PurchaseState, orderId: string): Receipt[] =>
  p.receipts.filter((r) => r.orderId === orderId);

/** Received quantity per order line, all receipts. */
export function receivedBy(p: PurchaseState, orderId: string)
  : Record<string, Milli> {
  const out: Record<string, Milli> = {};
  for (const r of receiptsOf(p, orderId)) {
    for (const l of r.lines) {
      out[l.orderLineId] = (out[l.orderLineId] ?? 0) + l.qtyMilli;
    }
  }
  return out;
}

/** A handed-off bill counts as billed unless Payables declined it. */
export function clears(i: Invoice, pay: World | null): boolean {
  if (i.state !== "handed-off") return false;
  if (pay === null || i.billId === null) return true;
  const b = pay.bills.find((x) => x.id === i.billId);
  return b !== undefined && b.state !== "declined";
}

/** The bills of one order that count as billed. */
export const clearedOf = (p: PurchaseState, orderId: string,
  pay: World | null): Invoice[] =>
  p.invoices.filter((i) => i.orderId === orderId && clears(i, pay));

/** Billed quantity per order line (bills that count). */
export function billedBy(p: PurchaseState, orderId: string,
  pay: World | null): Record<string, Milli> {
  const out: Record<string, Milli> = {};
  for (const i of clearedOf(p, orderId, pay)) {
    for (const l of i.lines) {
      out[l.orderLineId] = (out[l.orderLineId] ?? 0) + l.qtyMilli;
    }
  }
  return out;
}

export type Receiving = "not-received" | "partly-received" | "received";
export type Billing = "not-billed" | "partly-billed" | "billed";

export interface Roll {
  amounts: Amounts;
  received: Record<string, Milli>;
  billed: Record<string, Milli>;
  receiving: Receiving;
  billing: Billing;
  /** Net value received, at order price. */
  receivedNet: number;
  /** Net value billed, at order price (what the order is cleared by). */
  billedNet: number;
  /** Net value received and not yet billed (the accrual). */
  accrued: number;
  /** Net value ordered and not yet billed: the commitment. */
  openNet: number;
  /** In force: signed off or sent, and not closed or cancelled. */
  live: boolean;
}

const LIVE = new Set<Order["state"]>(["signed-off", "sent"]);

export function rollOf(p: PurchaseState, o: Order, pay: World | null): Roll {
  const received = receivedBy(p, o.id);
  const billed = billedBy(p, o.id, pay);
  const ordered = o.lines.reduce((a, l) => a + l.qtyMilli, 0);
  const got = o.lines.reduce((a, l) => a + Math.min(l.qtyMilli,
    received[l.id] ?? 0), 0);
  const bill = o.lines.reduce((a, l) => a + Math.min(l.qtyMilli,
    billed[l.id] ?? 0), 0);
  const grni: GrniLineIn[] = o.lines.map((l) => ({ orderUnit: l.unitFils,
    receivedMilli: received[l.id] ?? 0, billedMilli: billed[l.id] ?? 0 }));
  const net = (get: (l: OrderLine) => number): number =>
    o.lines.reduce((a, l) => a + purchaseNet(get(l), l.unitFils), 0);
  return { amounts: orderAmounts(o), received, billed,
    receiving: got === 0 ? "not-received" : got >= ordered ? "received"
      : "partly-received",
    billing: bill === 0 ? "not-billed" : bill >= ordered ? "billed"
      : "partly-billed",
    receivedNet: net((l) => received[l.id] ?? 0),
    billedNet: net((l) => Math.min(l.qtyMilli, billed[l.id] ?? 0)),
    accrued: accruedNotBilled(grni),
    openNet: net((l) => Math.max(0, l.qtyMilli - (billed[l.id] ?? 0))),
    live: LIVE.has(o.state) };
}

/** Match inputs of a bill: the order's lines against receipts so far. */
export function matchInputs(p: PurchaseState, i: Invoice,
  pay: World | null): MatchLineIn[] {
  const o = p.orders.find((x) => x.id === i.orderId);
  if (o === undefined) return [];
  const received = receivedBy(p, o.id);
  const before: Record<string, Milli> = {};
  for (const x of clearedOf(p, o.id, pay)) {
    if (x.id === i.id) continue;
    for (const l of x.lines) {
      before[l.orderLineId] = (before[l.orderLineId] ?? 0) + l.qtyMilli;
    }
  }
  const out: MatchLineIn[] = [];
  for (const l of i.lines) {
    const ol = o.lines.find((x) => x.id === l.orderLineId);
    if (ol === undefined) continue;
    out.push({ orderLineId: l.orderLineId, orderUnit: ol.unitFils,
      receivedMilli: received[l.orderLineId] ?? 0,
      billedBeforeMilli: before[l.orderLineId] ?? 0,
      billedMilli: l.qtyMilli, billedUnit: l.unitFils });
  }
  return out;
}

/** The three-way match of a bill, at the company's tolerances. */
export const matchOf = (p: PurchaseState, i: Invoice,
  pay: World | null): MatchOut =>
  matchWithTolerance(matchInputs(p, i, pay), p.settings.tolerances);

/** The roll-ups of every order, newest first (commitments, reports). */
export const rollAll = (p: PurchaseState, pay: World | null):
  { order: Order; roll: Roll }[] =>
  [...p.orders].reverse().map((order) => ({ order,
    roll: rollOf(p, order, pay) }));
