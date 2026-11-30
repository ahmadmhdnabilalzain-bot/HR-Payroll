import type { Roll } from "./derive";
import type { Order, OrderState } from "./model";

/**
 * The state an order is shown in. With Payables off (the port's
 * fallback) nothing is billed here, so an order in force whose every
 * line is received reads as closed at receipt: a label worked out from
 * the receipts, never stored, so taking a receipt back reopens it.
 */
export function shownState(o: Order, roll: Roll, payablesOn: boolean)
  : OrderState | "closedAtReceipt" {
  return !payablesOn && roll.live && roll.receiving === "received"
    ? "closedAtReceipt" : o.state;
}
