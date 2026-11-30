import type { StockState } from "./model";

export type ReorderAction =
  | { type: "stk-req-raise"; lines: { itemId: string; qty: number }[];
    via: "stock" | "purchase"; date: string; by: string; on: string }
  | { type: "stk-req-close"; id: string; by: string; on: string };
export const REORDER_TYPES = ["stk-req-raise", "stk-req-close"] as const;

/** STUB: the reorder slice fills this in. */
export function reduceReorder(_p: StockState, _a: ReorderAction):
  StockState | null {
  return null;
}
