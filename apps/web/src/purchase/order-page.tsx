import { signOffRoute } from "@payroll/engine";
import { useState } from "react";
import { ExplainLink } from "../components/explain/Explain";
import { hrefOf, navigate } from "../demo/route";
import { accountLabel } from "../payables/chart";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt, crumb, Page, Status, Tabs } from "./Bits";
import { Card, SectionHeader } from "../ui/kit";
import { lineNet, rollOf, type Roll } from "./derive";
import type { Order } from "./model";
import { orderExplain } from "./order-explain";
import { RouteView, TermsView, Versions } from "./order-parts";
import { orderPdf } from "./order-pdf";
import { shownState } from "./order-state";
import { tryPo } from "./po-act";
import { qtyText } from "./po-util";
import { makerOf, nextStep, touched, type PoAction } from "./reduce-po";
import type { Pur } from "./usePur";
import type { WordKey } from "./words";
import s from "../payables/payables.module.css";

/** `#/purchase/orders/<id>`: one order, its route, versions and steps. */
export function OrderPage(p: { pur: Pur; id: string }) {
  const { pur } = p;
  const { say } = pur;
  const o = pur.p.orders.find((x) => x.id === p.id);
  if (o === undefined) {
    return <Page title={say("po.title")}><Tabs at="orders" say={say} />
      {crumb(pur, "po.back", ["orders"])}
      <p className={s.muted}>{say("po.gone")}</p></Page>;
  }
  return <OrderView pur={pur} o={o} roll={rollOf(pur.p, o, pur.pay)} />;
}

function OrderView(p: { pur: Pur; o: Order; roll: Roll }) {
  const { pur, o, roll } = p;
  const { say, me } = pur;
  const toast = useToast();
  const [reason, setReason] = useState("");
  const shown = shownState(o, roll, pur.pay !== null);
  const sup = pur.pay?.suppliers.find((x) => x.id === o.supplierId);
  const step = nextStep(o);
  const last = o.signs[o.signs.length - 1];
  const used = touched(pur.p, o.id);
  const live = o.state === "signed-off" || o.state === "sent";
  const buy = pur.can.buy;
  const maker = makerOf(o) === me;
  const canSign = step !== null && pur.signRole === step && me !== o.by &&
    me !== makerOf(o) && me !== o.submittedBy &&
    !o.signs.some((g) => g.by === me);
  const canUndo = last !== undefined && last.by === me && (last.verdict ===
    "decline" ? o.state === "draft" : o.signs.length === o.route.length
    ? o.state === "signed-off" : o.state === "waiting");
  let route: string[] | null = null;
  try {
    route = o.state === "draft" ? [...signOffRoute(roll.amounts.net,
      o.costCentre, pur.p.settings.routes)] : null;
  } catch {
    route = null;
  }
  const why = reason.trim().length >= 3;
  const run = (a: PoAction, done: WordKey, then?: () => void): void => {
    if (!tryPo(pur, a)) { toast.show(say("po.t.refused")); return; }
    setReason("");
    toast.show(say(done));
    then?.();
  };
  const doc = () => orderPdf(o, { lang: pur.lang, supplier: sup ?? null,
    who: pur.who, centre: pur.centre(o.costCentre), today: pur.today });
  const req = o.reqId === null ? undefined
    : pur.p.requisitions.find((x) => x.id === o.reqId);
  const rfq = o.rfqId === null ? undefined
    : pur.p.rfqs.find((x) => x.id === o.rfqId);
  const receipts = pur.p.receipts.filter((x) => x.orderId === o.id);
  const bills = pur.p.invoices.filter((x) => x.orderId === o.id);
  const reasonBox = (label: WordKey) => (
    <label className={s.field}>{say(label)}
      <input value={reason} onChange={(e) => setReason(e.target.value)} />
    </label>);
  return (
    <Page title={say("po.heading", { n: o.number, v: o.version })}>
      <Tabs at="orders" say={say} />
      {crumb(pur, "po.back", ["orders"])}
      <div className={s.actions}>
        <Status state={o.state} word={say(`po.st.${shown}`)} />
        {roll.live && <span className={s.muted}>
          {say(`po.rc.${roll.receiving}`)}{pur.pay !== null &&
            `, ${say(`po.bl.${roll.billing}`)}`}</span>}
      </div>
      {pur.pay === null && roll.live && <Card variant="tinted" tone="info">
        <p>{say("po.closedAtReceiptNote")}</p></Card>}
      <Card variant="flat" container>
      <ul className={s.where}>
        <li><strong>{say("po.supplier")}</strong>{sup === undefined ? "-"
          : <a href={hrefOf("payables", "suppliers", sup.id)}>
            {sup.name}</a>}</li>
        <li><strong>{say("po.centre")}</strong>
          {`${o.costCentre}: ${pur.centre(o.costCentre)}`}</li>
        <li><strong>{say("po.madeBy")}</strong>{say("po.whoWhen", {
          name: pur.who(o.by), date: pur.day(o.on) })}</li>
        {req !== undefined && <li><strong>{say("po.from")}</strong>
          <a href={hrefOf("purchase", "requisitions", req.id)}>
            {req.number}</a></li>}
        {rfq !== undefined && <li><strong>{say("po.from")}</strong>
          <a href={hrefOf("purchase", "rfq", rfq.id)}>{rfq.number}</a></li>}
        {o.sentOn !== null && <li><strong>{say("po.sentOn")}</strong>
          {pur.day(o.sentOn)}</li>}
        {(o.state === "closed" || o.state === "cancelled") && <li>
          <strong>{say(o.state === "closed" ? "po.closedOn"
            : "po.cancelledOn")}</strong>{say("po.whenWhy", {
            date: pur.day(o.closedOn), reason: o.closeReason })}</li>}
      </ul>
      </Card>
      <Card as="section" labelledBy="po-lines" container>
      <SectionHeader id="po-lines" title={say("po.form.lines")} />
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("po.col.line")}</th>
            <th>{say("po.col.account")}</th><th>{say("po.col.tax")}</th>
            <th className={s.num}>{say("po.col.qty")}</th>
            <th className={s.num}>{say("po.col.received")}</th>
            {pur.pay !== null && <th className={s.num}>
              {say("po.col.billed")}</th>}
            <th className={s.num}>{say("po.col.unit")}</th>
            <th className={s.num}>{say("po.col.net")}</th></tr></thead>
          <tbody>
            {o.lines.map((l) => (
              <tr key={l.id}><td>{l.description}</td>
                <td>{accountLabel(l.account, pur.lang)}</td>
                <td>{l.taxCode}</td>
                <td className={s.num}>{qtyText(l.qtyMilli)}</td>
                <td className={s.num}>{qtyText(roll.received[l.id] ?? 0)}</td>
                {pur.pay !== null && <td className={s.num}>
                  {qtyText(roll.billed[l.id] ?? 0)}</td>}
                <td className={s.num}><Amt n={l.unitFils} /></td>
                <td className={s.num}><Amt n={lineNet(l)} /></td></tr>))}
          </tbody>
        </table>
      </div>
      </Card>
      <Card variant="flat" container>
      <ul className={s.where}>
        <li><strong>{say("po.net")}</strong><Amt n={roll.amounts.net} /></li>
        <li><strong>{say("po.vat")}</strong><Amt n={roll.amounts.vat} />
          <ExplainLink explanation={orderExplain(o, say, "vat")}>
            {say("po.ex.why")}</ExplainLink></li>
        <li><strong>{say("po.gross")}</strong><Amt n={roll.amounts.gross} />
          <ExplainLink explanation={orderExplain(o, say, "total")}>
            {say("po.ex.why")}</ExplainLink></li>
      </ul>
      </Card>
      <Card as="section" labelledBy="po-terms" container>
      <SectionHeader id="po-terms" title={say("po.terms")} />
      <TermsView pur={pur} terms={o.terms} />
      </Card>
      <Card as="section" labelledBy="po-route" container>
      <SectionHeader id="po-route" title={say("po.route")} />
      <RouteView pur={pur} o={o} />
      </Card>
      <Card as="section" labelledBy="po-steps" container>
      <SectionHeader id="po-steps" title={say("po.steps")} />
      <div className={s.form}>
        {o.state === "draft" && maker && buy && (<>
          {route !== null && route.length === 0 && <Card variant="tinted"
            tone="attention"><p>{say("po.noRoute")}</p></Card>}
          {route !== null && route.length > 0 && <p className={s.muted}>
            {say("po.routeWillBe", { steps: route.map((r) =>
              say(`po.role.${r}` as WordKey)).join(", ") })}</p>}
          {o.terms.deliveryDate === "" && <Card variant="tinted"
            tone="attention"><p>{say("po.needDelivery")}</p></Card>}
          <div className={s.actions}>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("purchase", "orders", o.id, "edit")}>
              {say("po.act.edit")}</a>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => run({ type: "pur-po-submit", id: o.id, by: me,
                on: pur.today }, "po.t.submitted")}>
              {say("po.act.submit")}</button>
            {o.version === 1 && !used && <button type="button"
              className={`${b.btn} ${b.quiet}`} onClick={() => run({
                type: "pur-po-delete", id: o.id, by: me }, "po.t.deleted",
              () => navigate("purchase", "orders"))}>
              {say("po.act.delete")}</button>}
          </div></>)}
        {o.state === "waiting" && <Card variant="tinted" tone="info"><p>
          {step === null ? "" : say("po.waitingNote", { role: say(
            `po.role.${step}`) })}</p></Card>}
        {o.state === "waiting" && o.submittedBy === me &&
          o.signs.length === 0 && <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => run({ type: "pur-po-takeback", id: o.id,
              by: me }, "po.t.takenBack")}>{say("act.takeBack")}</button>
        </div>}
        {o.state === "waiting" && !canSign && pur.signRole === step &&
          <p className={s.muted}>{say("po.notYoursToSign")}</p>}
        {canSign && (<>
          {reasonBox("po.declineWhy")}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => run({ type: "pur-po-decide", id: o.id,
                verdict: "sign-off", reason: "", by: me, on: pur.today },
              "po.t.signed")}>{say("act.signOff")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              disabled={!why} onClick={() => run({ type: "pur-po-decide",
                id: o.id, verdict: "decline", reason, by: me,
                on: pur.today }, "po.t.declined")}>
              {say("act.decline")}</button>
          </div></>)}
        {canUndo && <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => run({ type: "pur-po-undo", id: o.id, by: me },
              "po.t.undone")}>{say("act.takeBackDecision")}</button></div>}
        {live && buy && (<>
          {o.state === "signed-off" && <Card variant="tinted" tone="info">
            <p>{say("po.sendNote")}</p></Card>}
          {reasonBox("po.reasonFor")}
          <div className={s.actions}>
            {o.state === "signed-off" && <button type="button"
              className={`${b.btn} ${b.primary}`} onClick={() => run({
                type: "pur-po-send", id: o.id, by: me, on: pur.today },
              "po.t.sent")}>{say("po.act.send")}</button>}
            {o.state === "sent" && !used && <button type="button"
              className={`${b.btn} ${b.quiet}`} onClick={() => run({
                type: "pur-po-unsend", id: o.id, by: me }, "po.t.unsent")}>
              {say("po.act.unsend")}</button>}
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={!why} onClick={() => run({ type: "pur-po-revise",
                id: o.id, reason, by: me, on: pur.today }, "po.t.revised",
              () => navigate("purchase", "orders", o.id, "edit"))}>
              {say("po.act.revise")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              disabled={!why} onClick={() => run({ type: "pur-po-close",
                id: o.id, reason, by: me, on: pur.today }, "po.t.closed")}>
              {say("po.act.close")}</button>
            {!used && <button type="button" className={`${b.btn} ${b.quiet}`}
              disabled={!why} onClick={() => run({ type: "pur-po-cancel",
                id: o.id, reason, by: me, on: pur.today },
              "po.t.cancelled")}>{say("po.act.cancel")}</button>}
          </div>
          <p className={s.muted}>{say("po.reasonNote")}</p>
          <div className={s.actions}>
            <a className={`${b.btn} ${b.secondary}`} href={hrefOf("purchase",
              "receipts", "new", o.id)}>{say("po.act.receive")}</a>
            {pur.pay !== null && <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("purchase", "bills", "new", o.id)}>
              {say("po.act.match")}</a>}
          </div></>)}
        {o.state === "draft" && o.version > 1 && maker && buy && !used && (<>
          {reasonBox("po.cancelWhy")}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              disabled={!why} onClick={() => run({ type: "pur-po-cancel",
                id: o.id, reason, by: me, on: pur.today },
              "po.t.cancelled")}>{say("po.act.cancel")}</button></div></>)}
        {o.state === "closed" && (o as { closedBy?: string }).closedBy ===
          me && <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => run({ type: "pur-po-reopen", id: o.id, by: me },
              "po.t.reopened")}>{say("po.act.reopen")}</button></div>}
        <div className={s.actions}>
          <DownloadPdf doc={doc} label={say("po.pdf")} />
        </div>
        <p className={s.muted}>{say("po.pdfNote")}</p>
      </div>
      </Card>
      <Card as="section" labelledBy="po-versions" container>
      <SectionHeader id="po-versions" title={say("po.versions")} />
      <Versions pur={pur} o={o} />
      </Card>
      <Card as="section" labelledBy="po-where" container>
      <SectionHeader id="po-where" title={say("po.where")} />
      <ul className={s.where}>
        <li>{say("po.w.list")} <a href={hrefOf("purchase", "orders")}>
          {say("tab.orders")}</a></li>
        {roll.live && <li>{say("po.w.commit")} <a href={hrefOf("purchase",
          "commitments")}>{say("tab.commit")}</a></li>}
        {receipts.map((r) => <li key={r.id}>{say("po.w.receipt")} <a
          href={hrefOf("purchase", "receipts", r.id)}>{r.number}</a></li>)}
        {bills.map((i) => {
          const pb = i.billId === null ? undefined
            : pur.pay?.bills.find((x) => x.id === i.billId);
          return (
            <li key={i.id}>{say("po.w.bill")} <a href={hrefOf("purchase",
              "bills", i.id)}>{i.number}</a>
            {pb !== undefined && <>{" "}{say("po.w.payBill")} <a
              href={hrefOf("payables", "bills", pb.id)}>
              {pb.number || pb.id}</a></>}</li>);
        })}
        <li>{say("po.w.audit")}</li>
      </ul>
      </Card>
    </Page>
  );
}
