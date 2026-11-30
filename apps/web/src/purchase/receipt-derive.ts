import type { World } from "../payables/model";
import { billedBy, clearedOf, receivedBy } from "./derive";
import type { Milli, Order, PurchaseState, Receipt } from "./model";

/**
 * What a goods receipt may do, derived from the rows (never stored).
 * An order CLOSES on its own when every line is fully received and
 * fully billed, or, with Payables off (`pay` null, the port's
 * fallback), as soon as every line is fully received: there is no
 * bill to wait for. A person may also close or cancel an order by hand
 * (area 3 stores that state); both count as closed here.
 */
const OPEN = new Set<Order["state"]>(["signed-off", "sent"]);

/** Every line has `got[line] >= ordered`. */
const covers = (o: Order, got: Record<string, Milli>): boolean =>
  o.lines.every((l) => (got[l.id] ?? 0) >= l.qtyMilli);

/** Has the order closed on its own (derived; for every area)? */
export function autoClosed(p: PurchaseState, o: Order,
  pay: World | null): boolean {
  if (o.lines.length === 0) return false;
  if (!covers(o, receivedBy(p, o.id))) return false;
  return pay === null || covers(o, billedBy(p, o.id, pay));
}

/** Signed off or sent, not closed by hand, not closed on its own. */
export const mayReceiveOn = (p: PurchaseState, o: Order,
  pay: World | null): boolean => OPEN.has(o.state) &&
  !autoClosed(p, o, pay);

/** Signed off or sent: a bill may be entered against it. */
export const mayBillOn = (o: Order): boolean => OPEN.has(o.state);

/** The most that may be received on a line: ordered plus the margin. */
export function receiveCap(orderedMilli: Milli, overBp: number): Milli {
  const bp = Number.isSafeInteger(overBp) && overBp > 0 ? overBp : 0;
  return Number(BigInt(orderedMilli) * BigInt(10_000 + bp) / 10_000n);
}

/** Received per order line on the receipts before this one. */
export function receivedBefore(p: PurchaseState, r: Receipt)
  : Record<string, Milli> {
  const out: Record<string, Milli> = {};
  for (const x of p.receipts) {
    if (x.id === r.id) break;
    if (x.orderId !== r.orderId) continue;
    for (const l of x.lines) {
      out[l.orderLineId] = (out[l.orderLineId] ?? 0) + l.qtyMilli;
    }
  }
  return out;
}

/** Received but not yet billed, per line (the default to bill). */
export function toBill(p: PurchaseState, o: Order, pay: World | null)
  : Record<string, Milli> {
  const got = receivedBy(p, o.id);
  const billed = billedBy(p, o.id, pay);
  const out: Record<string, Milli> = {};
  for (const l of o.lines) {
    out[l.id] = Math.max(0, (got[l.id] ?? 0) - (billed[l.id] ?? 0));
  }
  return out;
}

/** Why the maker may not take a receipt back, or null when they may. */
export type UndoStop = "not-yours" | "closed" | "billed";

export function undoStop(p: PurchaseState, r: Receipt, by: string,
  pay: World | null): UndoStop | null {
  if (r.by !== by) return "not-yours";
  const o = p.orders.find((x) => x.id === r.orderId);
  if (o === undefined || !OPEN.has(o.state)) return "closed";
  const without = { ...p, receipts: p.receipts.filter((x) =>
    x.id !== r.id) };
  const got = receivedBy(without, o.id);
  const billed: Record<string, Milli> = {};
  for (const i of clearedOf(p, o.id, pay)) {
    for (const l of i.lines) {
      billed[l.orderLineId] = (billed[l.orderLineId] ?? 0) + l.qtyMilli;
    }
  }
  const over = Object.entries(billed).some(([id, q]) =>
    q > (got[id] ?? 0));
  return over ? "billed" : null;
}
