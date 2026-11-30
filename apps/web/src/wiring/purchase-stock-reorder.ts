import type { DemoState } from "../demo/state";
import type { Order, Requisition } from "../purchase/model";
import { reducePurchase } from "../purchase/state";
import type { Item } from "../stock/model";
import { avgCost } from "../stock/rules";
import { itemOf, positionOf, reorderQty, world } from "../stock/world";

/**
 * Replenishment (adapter effect b): a movement that leaves an item at
 * or below its reorder level raises ONE draft purchase requisition for
 * the shortfall (the quantity stock's own Low page proposes: twice the
 * level less what is on hand). The marker `Low stock: <item code>` is
 * the requisition's note. While a requisition with that marker is
 * open (not declined, and not ended by a closed order) no second one
 * is raised for the item. Only items a movement of this step touched
 * are looked at, so an item already low before the module was wired
 * does not suddenly raise a requisition. The purchase reducer may
 * refuse (a seat that may not raise): then nothing is raised.
 */
export const markerOf = (code: string): string => `Low stock: ${code}`;

const ended = (os: readonly Order[], r: Requisition): boolean =>
  r.state === "declined" || os.some((o) => o.reqId === r.id &&
    o.state === "closed");

/** Is a requisition for this item still open? */
export const openFor = (s: DemoState, code: string): boolean =>
  s.purchase.requisitions.some((r) => r.note === markerOf(code) &&
    !ended(s.purchase.orders, r));

const COST_CENTRE = "CC-110";
const EXPENSE = "6110";

function raise(s: DemoState, item: Item, day: string, by: string)
  : DemoState {
  const w = world(s.stock);
  const pos = positionOf(w, item.id);
  const row = { item, qty: pos.qty, avg: avgCost(pos), value: pos.value };
  return reducePurchase(s, { type: "pur-req-save", by, on: day, req: {
    id: "", title: `Reorder ${item.code}: ${item.name}`.slice(0, 200),
    costCentre: COST_CENTRE, neededBy: day, note: markerOf(item.code),
    lines: [{ description: `${item.name} (${item.code})`,
      qtyMilli: reorderQty(row) * 1000, estUnitFils: row.avg,
      account: EXPENSE, itemId: item.id }] } });
}

/** The items a step touched by taking stock away, with the movement. */
function touched(prev: DemoState, next: DemoState) {
  return next.stock.moves.slice(prev.stock.moves.length)
    .filter((m) => m.kind !== "in");
}

export function raiseReorders(prev: DemoState, next: DemoState)
  : DemoState {
  let s = next;
  const done = new Set<string>();
  for (const m of touched(prev, next)) {
    if (done.has(m.itemId)) continue;
    done.add(m.itemId);
    const item = itemOf(world(s.stock), m.itemId);
    if (item === undefined || item.reorder <= 0) continue;
    if (positionOf(world(s.stock), item.id).qty > item.reorder) continue;
    if (openFor(s, item.code)) continue;
    s = raise(s, item, m.date, m.by);
  }
  return s;
}
