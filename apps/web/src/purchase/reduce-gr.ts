import type { Host } from "./helpers";

export type GrAction = { type: "pur-gr-stub" };
export const GR_TYPES = ["pur-gr-stub"] as const;
export function reduceGr<S extends Host>(s: S, _a: GrAction): S {
  return s;
}
