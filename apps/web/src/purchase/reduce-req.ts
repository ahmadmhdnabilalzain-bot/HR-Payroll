import type { Host } from "./helpers";

export type ReqAction = { type: "pur-req-stub" };
export const REQ_TYPES = ["pur-req-stub"] as const;
export function reduceReq<S extends Host>(s: S, _a: ReqAction): S {
  return s;
}
