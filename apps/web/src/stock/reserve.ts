import type { StockState } from "./model";

export type ResAction =
  | { type: "stk-res-add"; itemId: string; locId: string; qty: number;
    ref: string; until: string; date: string; by: string; on: string }
  | { type: "stk-res-release"; id: string; date: string; by: string;
    on: string };
export const RES_TYPES = ["stk-res-add", "stk-res-release"] as const;

/** STUB: the reservations slice fills this in. */
export function reduceRes(_p: StockState, _a: ResAction):
  StockState | null {
  return null;
}
