import type { Action, DemoState } from "../demo/state";
import type { EffectDef } from "../kernel/define";
import {
  NO_STOCK,
  setStockPort,
  stockPort,
  type StockPort,
  type StockStep,
} from "../pos/ports";
import { returnedOf, saleOf, world as posWorld } from "../pos/world";
import { DEFAULT_LOC } from "../stock/model";
import { reduceStock, type StockAction } from "../stock/state";
import { latestDate, positionOf, reservedQty, voidOf,
  world as stockWorld } from "../stock/world";
import type { Adapter } from "./adapter";

/**
 * Point of sale <-> stock. `install` hands the till the real stock port;
 * `uninstall` takes it back (then `stockPort()` is the fallback: no
 * stock check, no movement, and the effect below does nothing).
 *
 * A till sale takes its stocked lines out with stock's own `stk-out`
 * (reason "sale", ref "POS <receipt number>") at stock's average cost.
 * A void or a return puts units back by voiding that movement and, for a
 * part return, taking out only what is still sold: the effect compares
 * what the receipt now needs with what stock holds for it, so it is
 * idempotent. Stock posts the cost of sale itself, per movement; the
 * till posts none. If stock refuses (locked month, no cost, not enough on
 * hand because it moved since) the sale stands and nothing throws, as
 * for an invoice.
 */
const later = (a: string, b: string): string => a > b ? a : b;
const refOf = (number: string): string => `POS ${number}`;

const live = (s: DemoState, code: string, ref: string) => {
  const w = stockWorld(s.stock);
  const it = w.items.find((x) => x.code === code);
  return it === undefined ? [] : w.moves.filter((m) => m.itemId === it.id &&
    m.kind === "out" && m.reason === "sale" && m.ref === ref &&
    voidOf(w, m.id) === undefined);
};

export const realPort: StockPort = {
  id: "stock", present: true,
  available(host, code) {
    const w = stockWorld((host as DemoState).stock);
    const it = w.items.find((x) => x.code === code);
    if (it === undefined) return null;
    return Math.max(0, positionOf(w, it.id, "9999-12-31", DEFAULT_LOC).qty -
      reservedQty(w, it.id, "0000-00-00", DEFAULT_LOC));
  },
  take(host, code, qty, ref, by, on) {
    const w = stockWorld((host as DemoState).stock);
    const it = w.items.find((x) => x.code === code);
    if (it === undefined || qty < 1) return null;
    const day = later(on, latestDate(w, it.id));
    const a: StockAction = { type: "stk-out", itemId: it.id, qty,
      reason: "sale", ref, date: day, by, on: day };
    return a;
  },
  putBack(host, code, ref, by, on, note) {
    const s = host as DemoState;
    const w = stockWorld(s.stock);
    return live(s, code, ref).map((m): StockAction => {
      const day = later(on, latestDate(w, m.itemId));
      return { type: "stk-void", id: m.id, note, date: day, by, on: day };
    });
  },
  taken: (host, code, ref) => live(host as DemoState, code, ref)
    .reduce((n, m) => n + m.qty, 0),
};

/** Stock's reducer as the sale's own step: it may not be refused for the
 * cashier's seat, since stock is moved by the sale, not by the person. */
function apply(s: DemoState, step: StockStep): DemoState {
  try {
    const r = reduceStock({ ...s, role: "gm", readOnly: false },
      step as StockAction);
    return r.stock === s.stock ? s : { ...s, stock: r.stock };
  } catch {
    return s;
  }
}

/** Make stock hold what the receipt now needs: no more, no less. */
function reconcile(prev: DemoState, next: DemoState, a: Action):
  DemoState {
  const act = a as unknown as { saleId?: string; by: string; on: string };
  const w = posWorld(next.pos);
  const sale = act.saleId !== undefined ? saleOf(w, act.saleId)
    : next.pos.sales.length > prev.pos.sales.length
      ? next.pos.sales[next.pos.sales.length - 1] : undefined;
  if (sale === undefined) return next;
  const ref = refOf(sale.number);
  const port = stockPort();
  const want = new Map<string, number>();
  for (const l of sale.lines) {
    if (l.stockCode === "") continue;
    const back = sale.void === null ? l.qty - returnedOf(w, l.id).qty : 0;
    want.set(l.stockCode, (want.get(l.stockCode) ?? 0) + back);
  }
  let s = next;
  const on = sale.date;
  for (const [code, qty] of want) {
    const had = port.taken(s, code, ref);
    if (had === qty) continue;
    // Stock never took this receipt (refused at the sale): a later
    // return or void must not take stock out for it.
    if (a.type !== "pos-sale" && had === 0) continue;
    for (const step of port.putBack(s, code, ref, act.by, on,
      `Till sale ${sale.number} changed`)) s = apply(s, step);
    const step = qty > 0 ? port.take(s, code, qty, ref, act.by, on) : null;
    if (step !== null) s = apply(s, step);
  }
  return s;
}

const effect: EffectDef = {
  id: "pos-stock",
  types: ["pos-sale", "pos-void", "pos-return"],
  run(prev, next, a) {
    if (!stockPort().present || next === prev) return next;
    if (a.type !== "pos-sale" && a.type !== "pos-void" &&
      a.type !== "pos-return") return next;
    try {
      return reconcile(prev, next, a);
    } catch {
      return next;
    }
  },
};

export const adapter: Adapter = {
  id: "pos-stock",
  install() { setStockPort(realPort); },
  uninstall() { setStockPort(NO_STOCK); },
  effects: [effect],
};
