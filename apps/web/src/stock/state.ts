import type { LedgerEvent } from "../ledger/state";
import type { GrantId } from "../nav/seats";
import { mayWork, seatOfState, type Seat } from "./access";
import {
  STOCK_INITIAL,
  type ItemFields,
  type StockSlice,
  type StockState,
} from "./model";
import { itemFieldsOk, planMove, type MoveAction } from "./plan";
import { itemOf, world } from "./world";

export type StockAction =
  | { type: "stk-item-add"; fields: ItemFields; by: string; on: string }
  | { type: "stk-item-edit"; id: string; fields: ItemFields; by: string }
  | MoveAction;

export const STOCK_TYPES = ["stk-item-add", "stk-item-edit", "stk-in",
  "stk-out", "stk-adjust", "stk-void"] as const;

type Host = StockSlice & { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean;
  ledgerLog: readonly LedgerEvent[] };

/**
 * The stock reducer. Every step is checked by plan.ts; a step that
 * fails returns the state untouched (so it writes no audit line). A
 * movement is never deleted: taking one back is a new movement that
 * counters it (stk-void).
 */
export function reduceStock<S extends Host>(s: S, a: StockAction): S {
  const p = s.stock;
  const set = (next: Partial<StockState>): S =>
    ({ ...s, stock: { ...p, ...next } });
  if (!mayWork(seatOfState(s))) return s;
  switch (a.type) {
    case "stk-item-add": {
      const r = itemFieldsOk(p, a.fields, "");
      if (!r.ok) return s;
      return set({ items: [...p.items, { id: `item-${p.next.item}`,
        ...r.fields, by: a.by, on: a.on }],
      next: { ...p.next, item: p.next.item + 1 } });
    }
    case "stk-item-edit": {
      if (itemOf(world(p), a.id) === undefined) return s;
      const r = itemFieldsOk(p, a.fields, a.id);
      return r.ok ? set({ edits: { ...p.edits, [a.id]: r.fields } }) : s;
    }
    default: {
      const r = planMove(p, s.ledgerLog, a);
      if (!r.ok) return s;
      return set({ moves: [...p.moves, { id: `mov-${p.next.move}`,
        ...r.move, by: a.by, on: a.on }],
      next: { ...p.next, move: p.next.move + 1 } });
    }
  }
}

export { STOCK_INITIAL };
export type { StockSlice, StockState };
