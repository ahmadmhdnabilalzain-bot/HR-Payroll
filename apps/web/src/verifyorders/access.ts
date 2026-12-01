import type { Role } from "../demo/state";
import type { Fold, Order } from "./model";

/**
 * Who sees the orders: HR only. The General manager, hiring managers,
 * interviewers, employees and IT get no list, no order, no result and no
 * status word. The screens and every step check this too.
 */
export const canSee = (role: Role): boolean => role === "hr";

/** The orders a role may see: all of them for HR, none for anyone else. */
export function ordersFor(role: Role, fold: Fold): Order[] {
  return canSee(role) ? fold.orders : [];
}
