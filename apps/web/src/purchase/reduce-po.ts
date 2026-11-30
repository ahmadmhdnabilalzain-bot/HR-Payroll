import type { Host } from "./helpers";

export type PoAction = { type: "pur-po-stub" };
export const PO_TYPES = ["pur-po-stub"] as const;
export function reducePo<S extends Host>(s: S, _a: PoAction): S {
  return s;
}
