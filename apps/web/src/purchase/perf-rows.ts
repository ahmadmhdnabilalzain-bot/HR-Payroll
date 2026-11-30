import {
  purchaseNet, supplierPerformance, type DeliveryIn, type Performance,
  type PriceIn,
} from "@payroll/engine";
import { clearedOf, receiptsOf } from "./derive";
import type { Order, PurchaseState } from "./model";
import type { RepCtx } from "./report-ctx";

/**
 * Supplier performance: per supplier of Payables' master with at least
 * one order, how its deliveries kept the promised date and how its
 * bills compare with the order price. Plain counts and differences:
 * not a rating of the goods, not a statement about the supplier.
 */
export interface DeliveryRow {
  order: Order;
  promised: string;
  /** The date the order was complete, else the latest receipt; null
   * when nothing has arrived (counted only once the date has passed). */
  received: string | null;
  complete: boolean;
  /** Late on the demo clock (arrived after, or not arrived by, the
   * promised date). */
  late: boolean;
}

export interface PriceRow {
  order: Order;
  invoice: string;
  line: string;
  orderUnit: number;
  billedUnit: number;
  billedMilli: number;
  /** Net as billed less net at order price, in fils. */
  diff: number;
  /** Net as billed, in fils. */
  billed: number;
}

export interface PerfRow {
  supplierId: string;
  name: string;
  orders: Order[];
  open: Order[];
  deliveries: DeliveryRow[];
  prices: PriceRow[];
  perf: Performance;
  /** Net as billed, bills that count, in fils. */
  spend: number;
}

export type PerfSort = "name" | "onTime" | "variance";

const COUNTED = new Set<Order["state"]>(["signed-off", "sent", "closed"]);
const LIVE = new Set<Order["state"]>(["signed-off", "sent"]);

/** When the order's goods were all in (or the latest receipt so far). */
export function arrivedOn(p: PurchaseState, o: Order)
  : { on: string | null; complete: boolean } {
  const rs = [...receiptsOf(p, o.id)].sort((a, b) =>
    a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const got: Record<string, number> = {};
  for (const r of rs) {
    for (const l of r.lines) {
      got[l.orderLineId] = (got[l.orderLineId] ?? 0) + l.qtyMilli;
    }
    if (o.lines.every((l) => (got[l.id] ?? 0) >= l.qtyMilli)) {
      return { on: r.date, complete: true };
    }
  }
  return { on: rs.length === 0 ? null : rs[rs.length - 1]!.date,
    complete: false };
}

export function deliveriesOf(c: RepCtx, orders: readonly Order[])
  : DeliveryRow[] {
  const out: DeliveryRow[] = [];
  for (const o of orders) {
    if (!COUNTED.has(o.state)) continue;
    const a = arrivedOn(c.p, o);
    const promised = o.terms.deliveryDate;
    if (a.on === null && !(LIVE.has(o.state) && promised < c.today)) {
      continue;
    }
    out.push({ order: o, promised, received: a.on, complete: a.complete,
      late: a.on === null ? true : a.on > promised });
  }
  return out;
}

export function pricesOf(c: RepCtx, orders: readonly Order[]): PriceRow[] {
  const out: PriceRow[] = [];
  for (const o of orders) {
    for (const i of clearedOf(c.p, o.id, c.pay)) {
      for (const l of i.lines) {
        const ol = o.lines.find((x) => x.id === l.orderLineId);
        if (ol === undefined) continue;
        const billed = purchaseNet(l.qtyMilli, l.unitFils);
        out.push({ order: o, invoice: i.number, line: ol.description,
          orderUnit: ol.unitFils, billedUnit: l.unitFils,
          billedMilli: l.qtyMilli, billed,
          diff: billed - purchaseNet(l.qtyMilli, ol.unitFils) });
      }
    }
  }
  return out;
}

export const deliveryIn = (c: RepCtx, d: DeliveryRow): DeliveryIn =>
  ({ promised: d.promised, received: d.received, asOf: c.today });

export const priceIn = (x: PriceRow): PriceIn => ({ orderUnit: x.orderUnit,
  billedUnit: x.billedUnit, billedMilli: x.billedMilli });

/** One row per supplier with an order (drafts and cancelled orders
 * aside), sorted. */
export function perfRows(c: RepCtx, sort: PerfSort = "name"): PerfRow[] {
  const sups = c.pay?.suppliers ?? [];
  const known = new Set(sups.map((x) => x.id));
  const ids = [...new Set(c.p.orders.map((o) => o.supplierId))];
  const rows: PerfRow[] = [];
  for (const id of ids) {
    const orders = c.p.orders.filter((o) => o.supplierId === id &&
      o.state !== "draft" && o.state !== "cancelled");
    if (orders.length === 0) continue;
    const deliveries = deliveriesOf(c, orders);
    const prices = pricesOf(c, orders);
    rows.push({ supplierId: id,
      name: known.has(id) ? c.supplier(id) : id, orders,
      open: orders.filter((o) => LIVE.has(o.state)), deliveries, prices,
      perf: supplierPerformance(deliveries.map((d) => deliveryIn(c, d)),
        prices.map(priceIn)),
      spend: prices.reduce((a, x) => a + x.billed, 0) });
  }
  return sortPerf(rows, sort);
}

const last = (n: number | null): number =>
  n === null ? Number.NEGATIVE_INFINITY : n;

export function sortPerf(rows: PerfRow[], sort: PerfSort): PerfRow[] {
  const byName = (a: PerfRow, b: PerfRow): number =>
    a.name.localeCompare(b.name) || a.supplierId.localeCompare(b.supplierId);
  return [...rows].sort((a, b) => {
    if (sort === "onTime") {
      return last(b.perf.onTimeBp) - last(a.perf.onTimeBp) || byName(a, b);
    }
    if (sort === "variance") {
      return last(b.perf.priceVarianceBp) - last(a.perf.priceVarianceBp) ||
        byName(a, b);
    }
    return byName(a, b);
  });
}
