import type { Host } from "./helpers";
import { PURCHASE_INITIAL, type PurchaseSlice, type PurchaseState } from
  "./model";
import { reduceGr, GR_TYPES, type GrAction } from "./reduce-gr";
import { reducePo, PO_TYPES, type PoAction } from "./reduce-po";
import { reduceReq, REQ_TYPES, type ReqAction } from "./reduce-req";
import { mayView, seatOfState } from "./access";

/**
 * The purchase slice's reducer: it checks the seat and hands each
 * action to the area that owns it (requisitions and quotes, orders and
 * settings, receipts and bills). Action types are prefixed `pur-req-`,
 * `pur-rfq-`, `pur-po-`, `pur-set-`, `pur-gr-`, `pur-inv-`.
 */
export type PurchaseAction = ReqAction | PoAction | GrAction;

export const PURCHASE_TYPES = [...REQ_TYPES, ...PO_TYPES, ...GR_TYPES] as
  const;

const is = (types: readonly string[], t: string): boolean =>
  types.includes(t);

export function reducePurchase<S extends Host>(s: S, a: PurchaseAction): S {
  if (!mayView(seatOfState(s))) return s;
  if (is(REQ_TYPES, a.type)) return reduceReq(s, a as ReqAction);
  if (is(PO_TYPES, a.type)) return reducePo(s, a as PoAction);
  if (is(GR_TYPES, a.type)) return reduceGr(s, a as GrAction);
  return s;
}

export { PURCHASE_INITIAL };
export type { PurchaseSlice, PurchaseState };
