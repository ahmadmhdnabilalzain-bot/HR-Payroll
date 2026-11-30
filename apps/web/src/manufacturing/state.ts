import { mayWork, seatOfState } from "./access";
import { MASTER_TYPES, reduceMaster, type MasterAction } from
  "./reduce-master";
import { ORDER_TYPES, reduceOrder, type OrderAction } from
  "./reduce-order";
import { PLAN_TYPES, reducePlan, type PlanAction } from "./reduce-plan";
import { SHOP_TYPES, reduceShop, type ShopAction } from "./reduce-shop";
import type { Host } from "./rules";

export type MfgAction = MasterAction | OrderAction | ShopAction |
  PlanAction;

export const MFG_TYPES = [...MASTER_TYPES, ...ORDER_TYPES, ...SHOP_TYPES,
  ...PLAN_TYPES] as const;

const is = (types: readonly string[], t: string): boolean =>
  types.includes(t);

/**
 * The manufacturing reducer. The seat is checked once, here; every
 * step is then checked by the slice that owns it, and a step that
 * fails returns the state untouched (so it writes no audit line). An
 * event is never edited: taking one back removes it, and its journal
 * with it (the books derive from these lists).
 */
export function reduceMfg<S extends Host>(s: S, a: MfgAction): S {
  if (!mayWork(seatOfState(s))) return s;
  if (is(MASTER_TYPES, a.type)) return reduceMaster(s, a as MasterAction);
  if (is(ORDER_TYPES, a.type)) return reduceOrder(s, a as OrderAction);
  if (is(SHOP_TYPES, a.type)) return reduceShop(s, a as ShopAction);
  if (is(PLAN_TYPES, a.type)) return reducePlan(s, a as PlanAction);
  return s;
}
