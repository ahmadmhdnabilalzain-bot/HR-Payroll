import type { DemoState } from "../demo/state";
import { stockIntents, type StockIntent } from
  "../purchase/stock-intents";
import type { Movement } from "../stock/model";
import { reduceStock } from "../stock/state";
import { latestDate, voidOf, world } from "../stock/world";

/**
 * Goods receipt to stock movements (adapter effect a).
 *
 * One `stk-in` per stock intent (stock-intents.ts), source "supplier",
 * `ref` = the intent id (`gr:<receipt>:<orderLine>`), cost = the order
 * line's price in fils, date = the receipt date. The ref is the key:
 * an intent with a live movement is never moved again, and a live
 * movement whose intent is gone (receipt taken back) is voided with
 * `stk-void`. Running the step twice changes nothing.
 *
 * REFUSALS. Stock refuses a move for its own reasons (closed period,
 * a date before the item's latest movement, a bad cost, a stock seat
 * missing, a quantity that is not whole units, a void that would leave
 * a negative count). Decision: the receipt and its stock move stand
 * or fall TOGETHER, so books and valuation never disagree. If the move
 * of the receipt being recorded, or the void of the receipt being
 * taken back, is refused, the whole step is refused (state unchanged,
 * like any other refusal). Older receipts that have no move (the stock
 * module was added later) are not blocked; `attention` lists them.
 */
export type MoveResult = { ok: true; state: DemoState } | { ok: false };

const receiptOf = (ref: string): string => ref.split(":")[1] ?? "";

/** Movements this adapter made and that still stand, by ref. */
function liveMoves(s: DemoState): Map<string, Movement> {
  const w = world(s.stock);
  const out = new Map<string, Movement>();
  for (const m of w.moves) {
    if (m.kind === "in" && m.reason === "supplier" &&
      m.ref.startsWith("gr:") && voidOf(w, m.id) === undefined) {
      out.set(m.ref, m);
    }
  }
  return out;
}

function moveIn(s: DemoState, i: StockIntent): DemoState | null {
  const p = s.purchase;
  const r = p.receipts.find((x) => x.id === receiptOf(i.id));
  const o = p.orders.find((x) => x.number === i.orderNumber);
  const ol = o?.lines.find((x) => i.id.endsWith(`:${x.id}`));
  if (r === undefined || ol === undefined || i.qtyMilli % 1000 !== 0) {
    return null;
  }
  const t = reduceStock(s, { type: "stk-in", itemId: i.itemId,
    qty: i.qtyMilli / 1000, unitCost: ol.unitFils, source: "supplier",
    ref: i.id, date: i.date, by: r.by, on: r.on });
  return t === s ? null : t;
}

function moveOut(s: DemoState, m: Movement): DemoState | null {
  const day = latestDate(world(s.stock), m.itemId);
  const t = reduceStock(s, { type: "stk-void", id: m.id,
    note: "Goods receipt taken back", date: day, by: m.by, on: day });
  return t === s ? null : t;
}

/** Bring the stock in line with the receipts of `next`. */
export function moveReceipts(prev: DemoState, next: DemoState): MoveResult {
  const had = new Set(prev.purchase.receipts.map((r) => r.id));
  const has = new Set(next.purchase.receipts.map((r) => r.id));
  const fresh = (id: string): boolean => has.has(id) && !had.has(id);
  const gone = (id: string): boolean => had.has(id) && !has.has(id);
  const want = new Map(stockIntents(next).map((i) => [i.id, i]));
  let s = next;
  for (const [ref, m] of liveMoves(s)) {
    if (want.has(ref)) continue;
    const t = moveOut(s, m);
    if (t !== null) s = t;
    else if (gone(receiptOf(ref))) return { ok: false };
  }
  const live = liveMoves(s);
  for (const i of want.values()) {
    if (live.has(i.id)) continue;
    const t = moveIn(s, i);
    if (t !== null) s = t;
    else if (fresh(receiptOf(i.id))) return { ok: false };
  }
  return { ok: true, state: s };
}

/** The "needs attention" list, derived: receipts the stock has not
 * taken, and stock movements whose receipt is gone. Both empty when
 * the two modules agree. */
export function attention(s: DemoState): { unmoved: StockIntent[];
  orphans: Movement[] } {
  const live = liveMoves(s);
  const want = new Map(stockIntents(s).map((i) => [i.id, i]));
  return { unmoved: [...want.values()].filter((i) => !live.has(i.id)),
    orphans: [...live.values()].filter((m) => !want.has(m.ref)) };
}
