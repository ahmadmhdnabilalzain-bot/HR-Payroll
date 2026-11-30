import type { ViewProps } from "../kernel/ui";
import { Page } from "./Bits";
import { MatchForm, MatchList, MatchPage } from "./Bills";
import { Overview } from "./Overview";
import { OrderForm, OrderList, OrderPage } from "./Orders";
import { ReceiptForm, ReceiptList, ReceiptPage } from "./Receipts";
import { ReqForm, ReqList, ReqPage } from "./Requisitions";
import { Commitments, Performance } from "./Reports";
import { RfqForm, RfqList, RfqPage } from "./Rfqs";
import { SettingsPage } from "./SettingsPage";
import { usePur } from "./usePur";
import bt from "../ui/button.module.css";
import s from "../payables/payables.module.css";

/**
 * `#/purchase/...`: the one view of the module; it guards the seat.
 *   requisitions[/new | /<id>]      rfq[/new[/from/<reqId>] | /<id>]
 *   orders[/new[/from/<rfqId>] | /<id> | /<id>/edit]
 *   receipts[/new/<orderId> | /<id>]  bills[/new/<orderId> | /<id>]
 *   commitments  performance  settings
 */
export function PurchaseView(p: ViewProps) {
  const pur = usePur();
  const [a, b, c, d] = p.rest;
  if (!pur.allowed) {
    return <Page title={pur.say("na.title")}>
      <p className={s.muted}>{pur.say("na.body")}</p>
      <p><a className={`${bt.btn} ${bt.quiet}`} href="#/home">
        {pur.say("na.home")}</a></p></Page>;
  }
  if (a === "requisitions") {
    if (b === "new") return <ReqForm pur={pur} id="" />;
    if (b === undefined) return <ReqList pur={pur} />;
    return c === "edit" ? <ReqForm pur={pur} id={b} />
      : <ReqPage pur={pur} id={b} />;
  }
  if (a === "rfq") {
    if (b === "new") return <RfqForm pur={pur}
      {...(c === "from" && d !== undefined ? { fromReq: d } : {})} />;
    return b === undefined ? <RfqList pur={pur} />
      : <RfqPage pur={pur} id={b} />;
  }
  if (a === "orders") {
    if (b === "new") return <OrderForm pur={pur} id=""
      {...(c === "from" && d !== undefined ? { from: d } : {})} />;
    if (b === undefined) return <OrderList pur={pur} />;
    return c === "edit" ? <OrderForm pur={pur} id={b} />
      : <OrderPage pur={pur} id={b} />;
  }
  if (a === "receipts") {
    if (b === "new" && c !== undefined) return <ReceiptForm pur={pur}
      orderId={c} />;
    return b === undefined ? <ReceiptList pur={pur} />
      : <ReceiptPage pur={pur} id={b} />;
  }
  if (a === "bills") {
    if (b === "new" && c !== undefined) return <MatchForm pur={pur}
      orderId={c} />;
    return b === undefined ? <MatchList pur={pur} />
      : <MatchPage pur={pur} id={b} />;
  }
  if (a === "commitments") return <Commitments pur={pur} />;
  if (a === "performance") return <Performance pur={pur} />;
  if (a === "settings") return <SettingsPage pur={pur} />;
  return <Overview pur={pur} />;
}
