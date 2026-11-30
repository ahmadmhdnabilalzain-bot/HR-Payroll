import type { LedgerEvent } from "../ledger/state";
import type { StockState } from "./model";

export type XferAction =
  | { type: "stk-xfer-send"; itemId: string; qty: number; from: string;
    to: string; date: string; note: string; by: string; on: string }
  | { type: "stk-xfer-receive"; id: string; qty: number; date: string;
    by: string; on: string }
  | { type: "stk-xfer-cancel"; id: string; date: string; note: string;
    by: string; on: string };
export const XFER_TYPES = ["stk-xfer-send", "stk-xfer-receive",
  "stk-xfer-cancel"] as const;

/** STUB: the locations slice fills this in. */
export function reduceXfer(_p: StockState, _log: readonly LedgerEvent[],
  _a: XferAction): StockState | null {
  return null;
}
