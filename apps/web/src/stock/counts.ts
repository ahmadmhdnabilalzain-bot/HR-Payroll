import type { LedgerEvent } from "../ledger/state";
import type { StockState } from "./model";

export type CountAction =
  | { type: "stk-count-start"; locId: string; itemIds: string[];
    date: string; note: string; by: string; on: string }
  | { type: "stk-count-line"; id: string; itemId: string;
    counted: number; by: string; on: string }
  | { type: "stk-count-close"; id: string; date: string; by: string;
    on: string }
  | { type: "stk-count-cancel"; id: string; date: string; by: string;
    on: string };
export const COUNT_TYPES = ["stk-count-start", "stk-count-line",
  "stk-count-close", "stk-count-cancel"] as const;

/** STUB: the counts slice fills this in. */
export function reduceCount(_p: StockState, _log: readonly LedgerEvent[],
  _a: CountAction): StockState | null {
  return null;
}
