import type { Action, DemoState } from "../demo/state";
import type { EffectDef } from "../kernel/define";
import { SEEDED_IDS } from "../sales/seed";
import { SALES_TYPES } from "../sales/state";
import { world as salesWorld } from "../sales/world";
import { STOCK_TYPES, reduceStock, type StockAction }
  from "../stock/state";
import { bestPlace, latestDate, world as stockWorld }
  from "../stock/world";
import type { Adapter } from "./adapter";
import { EMPTY_HOST, liveOuts, needsOf, stockForLine, type Host }
  from "./stock-sales-read";

export { cannotIssueStock, freeStock, stockForLine }
  from "./stock-sales-read";

/**
 * Stock <-> sales (task 27). Two things:
 *
 * 1. The state CRM's stock advice reads (the CRM stock adapter). Its port
 *    gets no state, so this adapter keeps `lastState`, refreshed by the
 *    effect below after every stock
 *    and sales action. This is the one impure bit. It feeds advice on a
 *    CRM quote line only: never a posting, never a reducer's result.
 *    Before any action it falls back to the seed (empty slices).
 * 2. When a sales invoice becomes real (sign-off, or a voided one
 *    restored) stock issues the lines naming a stock item (the item
 *    code as a token in the description, else the exact item name) with
 *    stk-out, reason "sale", ref = the invoice number, at stock's own
 *    average cost. Taking the invoice back (undo, void) voids those
 *    movements. Idempotent by ref. Stock's own plan may refuse (not
 *    enough on hand, locked month, seat): the invoice stands, nothing
 *    throws, and `cannotIssueStock` lists it. Cost of sale is stock's
 *    own journal (Dr 5510, Cr 1320, `auto:stock:mov:<id>`), separate
 *    from the sales journal `auto:sales:inv:<id>`.
 */
let lastState: Host | null = null;
let installed = false;

const REACT = ["sal-inv-decide", "sal-inv-undo", "sal-inv-void",
  "sal-cn-decide", "sal-void-undo"];

const later = (a: string, b: string): string => a > b ? a : b;

function doStock(s: DemoState, a: StockAction): DemoState {
  try { return reduceStock(s, a); } catch { return s; }
}

function react(prev: DemoState, next: DemoState, a: Action): DemoState {
  const act = a as unknown as { id: string; by: string; on?: string;
    date?: string };
  if (SEEDED_IDS.has(act.id)) return next;
  const inv = salesWorld(next.sales).invoices.find((i) => i.id === act.id);
  const was = salesWorld(prev.sales).invoices.find((i) => i.id === act.id);
  const number = inv?.number || was?.number || "";
  if (inv === undefined || number === "") return next;
  const items = stockWorld(next.stock).items;
  const real = inv.state === "issued" && inv.void === null;
  const need = real ? needsOf(items, inv.lines) : new Map<string, number>();
  let s = next;
  for (const m of liveOuts(s, number)) {
    if (need.get(m.itemId) === m.qty) continue;
    const day = later(act.date ?? act.on ?? "",
      latestDate(stockWorld(s.stock), m.itemId));
    s = doStock(s, { type: "stk-void", id: m.id, by: act.by, on: day,
      date: day, note: `Invoice ${number} taken back` });
  }
  for (const [itemId, qty] of need) {
    if (liveOuts(s, number).some((m) => m.itemId === itemId)) continue;
    const day = later(act.on ?? inv.signedOn ?? inv.date,
      latestDate(stockWorld(s.stock), itemId));
    const at = bestPlace(stockWorld(s.stock), itemId, qty, day);
    s = doStock(s, { type: "stk-out", itemId, qty, reason: "sale",
      ref: number, date: day, by: act.by, on: day,
      ...(at === null ? {} : { locId: at }) });
  }
  return s;
}

const effect: EffectDef = {
  id: "stock-sales",
  types: [...STOCK_TYPES, ...SALES_TYPES],
  run(prev, next, a) {
    if (!installed) return next;
    let s = next;
    try {
      if (REACT.includes(a.type)) s = react(prev, next, a);
    } catch { s = next; }
    lastState = s;
    return s;
  },
};

/** The last state an effect saw (advice only; see the note above). */
export const lastSeen = (): Host => lastState ?? EMPTY_HOST;

export const adapter: Adapter = {
  id: "stock-sales",
  install() { installed = true; },
  uninstall() {
    installed = false;
    lastState = null;
  },
  effects: [effect],
};
