import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { meOf } from "../payrun/flow/view";
import { centreHeads, waitingFor } from "./work";

/**
 * What the viewer signs or matches in Purchasing: the requisitions,
 * orders, deliveries and bills asked of them. The Purchasing rail count
 * (purchase/areas.ts) and the manager's Home card (purchase/homeTile.ts)
 * both read this one function.
 */
export function purchaseWaits(d: DemoData, s: DemoState) {
  return waitingFor(s, meOf(d, s), d.payCalendar().asOf, centreHeads(d));
}

/** The Purchasing count: all the waits above, once each. */
export function purchaseToSign(d: DemoData, s: DemoState): number {
  const w = purchaseWaits(d, s);
  return w.reqs.length + w.orders.length + w.due.length + w.bills.length;
}
