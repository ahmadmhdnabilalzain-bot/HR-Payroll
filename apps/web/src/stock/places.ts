import type { PlaceFields, StockState } from "./model";

export type PlaceAction =
  | { type: "stk-place-add"; fields: PlaceFields; by: string; on: string }
  | { type: "stk-place-edit"; id: string; fields: PlaceFields; by: string };
export const PLACE_TYPES = ["stk-place-add", "stk-place-edit"] as const;

/** STUB: the locations slice fills this in. */
export function reducePlace(_p: StockState, _a: PlaceAction):
  StockState | null {
  return null;
}
