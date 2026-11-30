import { isValidIsoDate } from "@payroll/engine";
import { clean } from "./clean";
import { isQty, type Reservation, type StockState } from "./model";
import type { Why } from "./plan";
import { itemOf, placeOf, positionOf, reservedQty, world } from "./world";

export type ResAction =
  | { type: "stk-res-add"; itemId: string; locId: string; qty: number;
    ref: string; until: string; date: string; by: string; on: string }
  | { type: "stk-res-release"; id: string; date: string; by: string;
    on: string };
export const RES_TYPES = ["stk-res-add", "stk-res-release"] as const;

export type ResPlan = { ok: true; res: Reservation } |
  { ok: false; why: Why };
const no = (why: Why): ResPlan => ({ ok: false, why });

/** Units free to hold at a place today: on hand less live holds. */
export function freeAt(s: StockState, itemId: string, locId: string,
  today: string): number {
  const w = world(s);
  return positionOf(w, itemId, "9999-12-31", locId).qty -
    reservedQty(w, itemId, today, locId);
}

/**
 * Work out a hold (or its release) and refuse it with a code when it
 * cannot stand. The reducer and the form both ask it, so a button is
 * never offered for a step that fails. A hold may not be larger than
 * the FREE stock at its place today.
 */
export function planRes(s: StockState, a: ResAction): ResPlan {
  const w = world(s);
  if (!isValidIsoDate(a.date)) return no("bad-date");
  if (a.date > a.on) return no("future");
  if (a.type === "stk-res-release") {
    const r = w.res.find((x) => x.id === a.id);
    if (r === undefined || r.status !== "held") return no("res-gone");
    if (a.date < r.date) return no("bad-date");
    return { ok: true, res: { ...r, status: "released",
      closed: a.date } };
  }
  if (itemOf(w, a.itemId) === undefined) return no("bad-item");
  if (placeOf(w, a.locId) === undefined) return no("bad-place");
  if (!isQty(a.qty)) return no("bad-qty");
  const ref = clean(a.ref, 120);
  if (ref === "") return no("need-ref");
  if (a.until !== "" && (!isValidIsoDate(a.until) || a.until < a.on)) {
    return no("bad-until");
  }
  if (a.qty > freeAt(s, a.itemId, a.locId, a.on)) return no("reserved");
  return { ok: true, res: { id: `res-${s.next.res}`, itemId: a.itemId,
    locId: a.locId, qty: a.qty, ref, date: a.date, until: a.until,
    status: "held", closed: "", by: a.by, on: a.on } };
}

/** The next state, or null when the step is refused. Nothing is ever
 * deleted: a release keeps the hold in the list, marked released. */
export function reduceRes(p: StockState, a: ResAction):
  StockState | null {
  const r = planRes(p, a);
  if (!r.ok) return null;
  if (a.type === "stk-res-add") {
    return { ...p, res: [...p.res, r.res],
      next: { ...p.next, res: p.next.res + 1 } };
  }
  return { ...p, res: p.res.map((x) => x.id === r.res.id ? r.res : x) };
}
