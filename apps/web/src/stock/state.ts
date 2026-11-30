import type { LedgerEvent } from "../ledger/state";
import type { GrantId } from "../nav/seats";
import { mayWork, seatOfState, type Seat } from "./access";
import {
  STOCK_INITIAL,
  type ItemFields,
  type StockSlice,
  type StockState,
} from "./model";
import { COUNT_TYPES, reduceCount, type CountAction } from "./counts";
import { itemFieldsOk, planMove, type MoveAction } from "./plan";
import { PLACE_TYPES, reducePlace, type PlaceAction } from "./places";
import { purchasePort } from "./ports";
import { REORDER_TYPES, reduceReorder, type ReorderAction }
  from "./reorder";
import { RES_TYPES, reduceRes, type ResAction } from "./reserve";
import { XFER_TYPES, reduceXfer, type XferAction } from "./xfer";
import { itemOf, world } from "./world";

export type StockAction =
  | { type: "stk-item-add"; fields: ItemFields; by: string; on: string }
  | { type: "stk-item-edit"; id: string; fields: ItemFields; by: string }
  | MoveAction | PlaceAction | XferAction | ResAction | CountAction
  | ReorderAction;

export const STOCK_TYPES = ["stk-item-add", "stk-item-edit", "stk-in",
  "stk-out", "stk-adjust", "stk-void", ...PLACE_TYPES, ...XFER_TYPES,
  ...RES_TYPES, ...COUNT_TYPES, ...REORDER_TYPES] as const;

type Host = StockSlice & { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean;
  ledgerLog: readonly LedgerEvent[] };

const isMove = (a: StockAction): a is MoveAction =>
  a.type === "stk-in" || a.type === "stk-out" || a.type === "stk-adjust" ||
  a.type === "stk-void";

/**
 * The stock reducer. Every step is checked by its slice's plan (plan.ts
 * for items and movements, xfer.ts, reserve.ts, counts.ts, places.ts,
 * reorder.ts); a step that fails returns the state untouched (so it
 * writes no audit line). A movement is never deleted: taking one back is
 * a new movement that counters it (stk-void). Every unit that leaves a
 * place leaves through `takeOut` in plan.ts, which holds the
 * reservation rule, so no slice can walk round it.
 */
export function reduceStock<S extends Host>(s: S, a: StockAction): S {
  const p = s.stock;
  const set = (next: StockState | null): S => next === null ? s
    : { ...s, stock: next };
  if (!mayWork(seatOfState(s))) return s;
  switch (a.type) {
    case "stk-item-add": {
      const r = itemFieldsOk(p, a.fields, "");
      if (!r.ok) return s;
      return set({ ...p, items: [...p.items, { id: `item-${p.next.item}`,
        ...r.fields, by: a.by, on: a.on }],
      next: { ...p.next, item: p.next.item + 1 } });
    }
    case "stk-item-edit": {
      if (itemOf(world(p), a.id) === undefined) return s;
      const r = itemFieldsOk(p, a.fields, a.id);
      return r.ok ? set({ ...p, edits: { ...p.edits, [a.id]: r.fields } })
        : s;
    }
    default:
  }
  if (isMove(a)) {
    const inc = a.type === "stk-in" && a.po !== undefined
      ? purchasePort().incoming(s) : [];
    const r = planMove(p, s.ledgerLog, a, inc);
    if (!r.ok) return s;
    const used = a.type === "stk-out" && a.resId !== undefined;
    return set({ ...p, moves: [...p.moves, { id: `mov-${p.next.move}`,
      ...r.move, by: a.by, on: a.on }],
    res: !used ? p.res : p.res.map((x) => x.id === a.resId
      ? { ...x, status: "used", closed: a.date } : x),
    next: { ...p.next, move: p.next.move + 1 } });
  }
  switch (a.type) {
    case "stk-place-add": case "stk-place-edit":
      return set(reducePlace(p, a));
    case "stk-xfer-send": case "stk-xfer-receive": case "stk-xfer-cancel":
      return set(reduceXfer(p, s.ledgerLog, a));
    case "stk-res-add": case "stk-res-release":
      return set(reduceRes(p, a));
    case "stk-count-start": case "stk-count-line": case "stk-count-close":
    case "stk-count-cancel":
      return set(reduceCount(p, s.ledgerLog, a));
    case "stk-req-raise": case "stk-req-close":
      return set(reduceReorder(p, a));
  }
  return s;
}

export { STOCK_INITIAL };
export type { StockSlice, StockState };
