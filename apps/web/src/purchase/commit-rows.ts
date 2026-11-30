import { purchaseNet } from "@payroll/engine";
import { rollAll, type Roll } from "./derive";
import type { Order, Requisition } from "./model";
import type { RepCtx } from "./report-ctx";

/**
 * Commitments and open orders: one row per order in force (signed off
 * or sent, not closed or cancelled), what it has become (received,
 * billed, still open, received and not billed), the promised date and
 * whether it is overdue on the demo clock. Totals, group totals, and
 * the signed-off requisitions no order was raised from yet.
 */
export interface CommitRow {
  order: Order;
  roll: Roll;
  supplier: string;
  centre: string;
  ordered: number;
  received: number;
  billed: number;
  open: number;
  accrued: number;
  due: string;
  overdue: boolean;
}

export type Figure = "ordered" | "received" | "billed" | "open" |
  "accrued";
export const FIGURES: readonly Figure[] = ["ordered", "received", "billed",
  "open", "accrued"];

export interface Sums {
  ordered: number;
  received: number;
  billed: number;
  open: number;
  accrued: number;
}

export interface CommitFilter {
  /** A supplier id, "" for all. */
  supplier: string;
  /** A cost centre id, "" for all. */
  centre: string;
  overdue: boolean;
}

export const ALL: CommitFilter = { supplier: "", centre: "", overdue: false };

export type GroupBy = "supplier" | "centre";

export interface Group extends Sums {
  key: string;
  label: string;
  rows: CommitRow[];
}

export interface WaitingReq {
  req: Requisition;
  centre: string;
  /** The requisition's estimate, net, in fils. */
  estimate: number;
}

/** Is the order late on the demo clock: promised before today and not
 * all received. */
export const isOverdue = (o: Order, r: Roll, today: string): boolean =>
  o.terms.deliveryDate !== "" && o.terms.deliveryDate < today &&
  r.receiving !== "received";

/** Every order in force, newest first, before any filter. */
export function commitAll(c: RepCtx): CommitRow[] {
  return rollAll(c.p, c.pay).filter((x) => x.roll.live).map(({ order,
    roll }) => ({ order, roll, supplier: c.supplier(order.supplierId),
    centre: c.centre(order.costCentre), ordered: roll.amounts.net,
    received: roll.receivedNet, billed: roll.billedNet,
    open: roll.openNet, accrued: roll.accrued,
    due: order.terms.deliveryDate,
    overdue: isOverdue(order, roll, c.today) }));
}

export const filterRows = (rows: readonly CommitRow[], f: CommitFilter)
  : CommitRow[] => rows.filter((r) =>
  (f.supplier === "" || r.order.supplierId === f.supplier) &&
  (f.centre === "" || r.order.costCentre === f.centre) &&
  (!f.overdue || r.overdue));

export function sumOf(rows: readonly CommitRow[]): Sums {
  const s: Sums = { ordered: 0, received: 0, billed: 0, open: 0,
    accrued: 0 };
  for (const r of rows) for (const k of FIGURES) s[k] += r[k];
  return s;
}

/** Totals per supplier or per cost centre, by name. */
export function groupRows(rows: readonly CommitRow[], by: GroupBy)
  : Group[] {
  const at = new Map<string, CommitRow[]>();
  for (const r of rows) {
    const key = by === "supplier" ? r.order.supplierId : r.order.costCentre;
    at.set(key, [...(at.get(key) ?? []), r]);
  }
  return [...at.entries()].map(([key, rs]) => ({ key, rows: rs,
    label: by === "supplier" ? rs[0]!.supplier : rs[0]!.centre,
    ...sumOf(rs) })).sort((a, b) => a.label.localeCompare(b.label) ||
    a.key.localeCompare(b.key));
}

/** Signed-off requisitions no live or past order came from yet (an
 * order straight from it, or from a quote raised from it). */
export function signedNoOrder(c: RepCtx): WaitingReq[] {
  const fromRfq = (rfqId: string | null): string | null =>
    c.p.rfqs.find((x) => x.id === rfqId)?.reqId ?? null;
  const used = new Set(c.p.orders.filter((o) => o.state !== "cancelled")
    .flatMap((o) => [o.reqId, fromRfq(o.rfqId)])
    .filter((x): x is string => x !== null));
  return c.p.requisitions.filter((r) => r.state === "signed-off" &&
    !used.has(r.id)).map((req) => ({ req, centre: c.centre(req.costCentre),
    estimate: req.lines.reduce((a, l) =>
      a + purchaseNet(l.qtyMilli, l.estUnitFils), 0) }));
}

/** Suppliers and cost centres the rows hold, for the filters. */
export function choices(rows: readonly CommitRow[]): {
  suppliers: { id: string; name: string }[];
  centres: { id: string; name: string }[] } {
  const uniq = (xs: { id: string; name: string }[]) =>
    [...new Map(xs.map((x) => [x.id, x])).values()]
      .sort((a, b) => a.name.localeCompare(b.name));
  return {
    suppliers: uniq(rows.map((r) => ({ id: r.order.supplierId,
      name: r.supplier }))),
    centres: uniq(rows.map((r) => ({ id: r.order.costCentre,
      name: r.centre }))),
  };
}
