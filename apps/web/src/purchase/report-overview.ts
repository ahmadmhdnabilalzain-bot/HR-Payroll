import { rollAll } from "./derive";
import { isOverdue } from "./commit-rows";
import type { RepCtx } from "./report-ctx";
import type { Waiting } from "./work";

/**
 * The Overview's tiles, from the rows only: what waits for this person,
 * goods still to come in, bills still to match, the open commitment
 * and the deliveries past their promised date.
 */
export interface OverviewFigures {
  reqsWaiting: number;
  ordersWaiting: number;
  /** Orders in force not fully received. */
  toReceive: number;
  /** Orders with goods received and not yet billed. */
  toMatch: number;
  /** Net ordered and not billed, orders in force, in fils. */
  openTotal: number;
  overdue: number;
}

export function overviewFigures(c: RepCtx, w: Waiting): OverviewFigures {
  const all = rollAll(c.p, c.pay);
  const live = all.filter((x) => x.roll.live);
  return {
    reqsWaiting: w.reqs.length,
    ordersWaiting: w.orders.length,
    toReceive: live.filter((x) => x.roll.receiving !== "received").length,
    toMatch: all.filter((x) => x.order.state !== "cancelled" &&
      x.roll.accrued > 0).length,
    openTotal: live.reduce((a, x) => a + x.roll.openNet, 0),
    overdue: live.filter((x) => isOverdue(x.order, x.roll, c.today))
      .length,
  };
}
