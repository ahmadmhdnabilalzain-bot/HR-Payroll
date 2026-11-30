import type { LedgerEvent } from "../ledger/state";
import { clean } from "./clean";
import { isQty, type StockState, type Transfer } from "./model";
import { dateWhy, draw, takeOut, type Drawn, type Why } from "./plan";
import { roundHalfUp } from "./rules";
import { itemOf, placeOf, world, xferOf } from "./world";

export type XferAction =
  | { type: "stk-xfer-send"; itemId: string; qty: number; from: string;
    to: string; date: string; note: string; by: string; on: string }
  | { type: "stk-xfer-receive"; id: string; qty: number; date: string;
    by: string; on: string }
  | { type: "stk-xfer-cancel"; id: string; date: string; note: string;
    by: string; on: string };
export const XFER_TYPES = ["stk-xfer-send", "stk-xfer-receive",
  "stk-xfer-cancel"] as const;

/** A transfer step worked out: the transfer as it will stand and the
 * movements it adds, or why it is refused. */
export type XferPlan = { ok: true; xfer: Transfer; moves: Drawn[] } |
  { ok: false; why: Why };
const no = (why: Why): XferPlan => ({ ok: false, why });
type Log = readonly LedgerEvent[];
type Send = Extract<XferAction, { type: "stk-xfer-send" }>;
type Recv = Extract<XferAction, { type: "stk-xfer-receive" }>;
type Cancel = Extract<XferAction, { type: "stk-xfer-cancel" }>;

/** Send: the stock leaves the source through `takeOut` (so holds and
 * negative stock are refused) and is in transit until received. */
export function planXferSend(s: StockState, log: Log, a: Send):
  XferPlan {
  const w = world(s);
  if (itemOf(w, a.itemId) === undefined) return no("bad-item");
  if (!isQty(a.qty)) return no("bad-qty");
  if (a.from === a.to) return no("same-place");
  if (placeOf(w, a.from) === undefined || placeOf(w, a.to) === undefined) {
    return no("bad-place");
  }
  const late = dateWhy(s, log, a.itemId, a.date, a.on);
  if (late !== null) return no(late);
  const t = takeOut(s, a.itemId, a.from, a.qty, a.on);
  if (!t.ok) return no(t.why);
  const id = `xfer-${s.next.xfer}`;
  const note = clean(a.note, 300);
  const m = draw(a, a.from, { kind: "xout", qty: a.qty, dir: -1,
    value: t.value, xfer: id, ref: id.toUpperCase(), note });
  if (!m.ok) return no("bad-qty");
  return { ok: true, moves: [m.move], xfer: { id, itemId: a.itemId,
    qty: a.qty, from: a.from, to: a.to, date: a.date, value: t.value,
    status: "in-transit", recvQty: 0, recvValue: 0, shortValue: 0,
    closed: "", note, by: a.by, on: a.on } };
}

/** The open transfer a step is about, with the date checked. */
function openOne(s: StockState, log: Log, id: string, date: string,
  today: string): { x: Transfer } | { why: Why } {
  const x = xferOf(world(s), id);
  if (x === undefined) return { why: "xfer-gone" };
  if (x.status !== "in-transit") return { why: "xfer-closed" };
  const late = dateWhy(s, log, x.itemId, date, today);
  if (late !== null) return { why: late };
  return date < x.date ? { why: "before-latest" } : { x };
}

/** Receive: 0 to the sent units arrive. The value is the full value
 * when all arrive, else the share (round half up); the rest is the
 * shortage, the only part that posts. */
export function planXferReceive(s: StockState, log: Log, a: Recv):
  XferPlan {
  const o = openOne(s, log, a.id, a.date, a.on);
  if ("why" in o) return no(o.why);
  const { x } = o;
  if (!Number.isSafeInteger(a.qty) || a.qty < 0) return no("bad-qty");
  if (a.qty > x.qty) return no("recv-over");
  const got = a.qty === x.qty ? x.value : Number(roundHalfUp(
    BigInt(x.value) * BigInt(a.qty), BigInt(x.qty)));
  const moves: Drawn[] = [];
  if (a.qty > 0) {
    const m = draw(x, x.to, { itemId: x.itemId, date: a.date, kind: "xin",
      qty: a.qty, dir: 1, value: got, xfer: x.id,
      ref: x.id.toUpperCase() });
    if (!m.ok) return no("bad-qty");
    moves.push(m.move);
  }
  return { ok: true, moves, xfer: { ...x, status: "received",
    recvQty: a.qty, recvValue: got, shortValue: x.value - got,
    closed: a.date } };
}

/** Cancel: the whole transfer goes back to the source at its full
 * value, as one movement in. */
export function planXferCancel(s: StockState, log: Log, a: Cancel):
  XferPlan {
  const o = openOne(s, log, a.id, a.date, a.on);
  if ("why" in o) return no(o.why);
  const { x } = o;
  const m = draw(x, x.from, { itemId: x.itemId, date: a.date, kind: "xin",
    qty: x.qty, dir: 1, value: x.value, xfer: x.id,
    ref: x.id.toUpperCase(), note: clean(a.note, 300) });
  if (!m.ok) return no("bad-qty");
  return { ok: true, moves: [m.move], xfer: { ...x, status: "cancelled",
    closed: a.date } };
}

/** The next state for a transfer step, or null when it is refused.
 * Every movement added bumps the movement counter. */
export function reduceXfer(p: StockState, log: Log, a: XferAction):
  StockState | null {
  const r = a.type === "stk-xfer-send" ? planXferSend(p, log, a)
    : a.type === "stk-xfer-receive" ? planXferReceive(p, log, a)
      : planXferCancel(p, log, a);
  if (!r.ok) return null;
  const moves = r.moves.map((m, i) => ({ id: `mov-${p.next.move + i}`,
    ...m, by: a.by, on: a.on }));
  const sent = a.type === "stk-xfer-send";
  return { ...p, moves: [...p.moves, ...moves],
    xfers: sent ? [...p.xfers, r.xfer] : p.xfers.map((x) =>
      x.id === r.xfer.id ? r.xfer : x),
    next: { ...p.next, move: p.next.move + moves.length,
      xfer: p.next.xfer + (sent ? 1 : 0) } };
}
