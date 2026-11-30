import { isValidIsoDate } from "@payroll/engine";
import type { PoRef, StockState, World } from "./model";
import { isQty } from "./model";
import { purchasePort, type IncomingLine } from "./ports";
import { receivedAgainst } from "./receipts";
import { freeQty, itemOf, lowRows, reorderQty, reservedQty, world,
  type ValueRow } from "./world";

export type ReorderAction =
  | { type: "stk-req-raise"; lines: { itemId: string; qty: number }[];
    via: "stock" | "purchase"; date: string; by: string; on: string }
  | { type: "stk-req-close"; id: string; by: string; on: string };
export const REORDER_TYPES = ["stk-req-raise", "stk-req-close"] as const;

/** The whole demo state as far as this slice cares: it is passed as it
 * is to the purchase port, which reads its own slice of it. */
export interface Host { readonly stock: StockState }

/** An open order line with the units still to come (what purchase shows
 * as ordered, less what stock has booked against it, never below 0). */
export type Remaining = IncomingLine;

const refOf = (l: IncomingLine): PoRef => ({ id: l.poId, line: l.lineId,
  no: l.poNumber });

/** Open purchase order lines with their remaining units (> 0). */
export function incomingLines(host: Host, w: World): Remaining[] {
  return purchasePort().incoming(host).map((l): Remaining => ({ ...l,
    qty: Math.max(0, l.qty - receivedAgainst(w, refOf(l))) }))
    .filter((l) => l.qty > 0);
}

/** Units coming in, by item code. */
export function incomingMap(host: Host, w: World): Map<string, number> {
  const m = new Map<string, number>();
  for (const l of incomingLines(host, w)) {
    m.set(l.itemCode, (m.get(l.itemCode) ?? 0) + l.qty);
  }
  return m;
}

/** Units in open reorder requests, by item id. */
export function requestedQty(w: World, itemId: string): number {
  return w.reqs.filter((r) => r.status === "open").reduce((n, r) =>
    n + r.lines.filter((x) => x.itemId === itemId)
      .reduce((k, x) => k + x.qty, 0), 0);
}

export interface LowRow {
  row: ValueRow;
  /** Units held for someone (live holds), everywhere. */
  held: number;
  /** On hand less live holds, everywhere. */
  free: number;
  incoming: number;
  requested: number;
  suggest: number;
}

/** What is low (free stock plus incoming at or below the level), with
 * the figures the order is worked out from. Empty in the untouched demo. */
export function lowList(host: Host, w: World, asOf: string): LowRow[] {
  const inc = incomingMap(host, w);
  return lowRows(w, asOf, inc).map((row) => {
    const free = freeQty(w, row.item.id, asOf);
    const incoming = inc.get(row.item.code) ?? 0;
    return { row, held: reservedQty(w, row.item.id, asOf), free, incoming,
      requested: requestedQty(w, row.item.id),
      suggest: reorderQty(row, free, incoming) };
  });
}

type Raise = Extract<ReorderAction, { type: "stk-req-raise" }>;

/** True when a raise is sound: lines, items on file, whole units, a real
 * day not after today. */
export function raiseOk(p: StockState, a: Raise): boolean {
  const w = world(p);
  return a.lines.length > 0 && a.lines.every((l) =>
    itemOf(w, l.itemId) !== undefined && isQty(l.qty)) &&
    new Set(a.lines.map((l) => l.itemId)).size === a.lines.length &&
    (a.via === "stock" || a.via === "purchase") &&
    isValidIsoDate(a.date) && a.date <= a.on;
}

/** The reorder steps: raise a request, close one. A refused step is
 * null (the state stays as it was). */
export function reduceReorder(p: StockState, a: ReorderAction):
  StockState | null {
  if (a.type === "stk-req-raise") {
    if (!raiseOk(p, a)) return null;
    return { ...p, reqs: [...p.reqs, { id: `req-${p.next.req}`,
      date: a.date, lines: a.lines.map((l) => ({ itemId: l.itemId,
        qty: l.qty })), via: a.via, status: "open", by: a.by, on: a.on }],
    next: { ...p.next, req: p.next.req + 1 } };
  }
  const r = p.reqs.find((x) => x.id === a.id);
  if (r === undefined || r.status !== "open") return null;
  return { ...p, reqs: p.reqs.map((x) => x.id === a.id
    ? { ...x, status: "closed" } : x) };
}
