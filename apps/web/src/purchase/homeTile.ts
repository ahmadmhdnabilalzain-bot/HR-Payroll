import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import type { Tile } from "../home/board/tiles";
import { fill } from "../home/board/words";
import { wordsFor } from "../home/board/words-ar";
import { areaHref } from "../home/inbox/model";
import type { Lang } from "../i18n/types";
import { purchaseWaits } from "./decisions";

/**
 * The manager's Home card for Purchasing: requisitions and orders they
 * sign off. A decision (Needs action), counted in the Home total and in
 * the Pay badge from the same provider (purchase/decisions.ts).
 */
export function purchaseHomeTile(d: DemoData, s: DemoState,
  lang: Lang = "en"): Tile {
  const w = wordsFor(lang);
  const waits = purchaseWaits(d, s);
  const count = waits.reqs.length + waits.orders.length +
    waits.due.length + waits.bills.length;
  const req = waits.reqs[0];
  const order = waits.orders[0];
  const orders = waits.orders.length + waits.due.length + waits.bills.length;
  const link = (id: string) => areaHref({ data: d, state: s }, id);
  return { id: "my-purchase", title: w.myPurchase, count,
    unit: w.signOff, status: count > 0 ? "action" : "ok",
    worst: req !== undefined ? fill(w.purchaseWorst, { number: req.number,
      title: req.title }) : order !== undefined
      ? fill(w.orderWorst, { number: order.number }) : w.noPurchase,
    worstHref: null,
    facts: [fill(w.purchaseSplit, { reqs: waits.reqs.length, orders })],
    href: waits.reqs.length > 0 ? link("purchase.requisitions")
      : link("purchase.orders"),
    link: w.openPurchase, due: null };
}
