import { signOffRoute } from "@payroll/engine";
import { useState, type ReactNode } from "react";
import { ExplainLink } from "../components/explain/Explain";
import { hrefOf, navigate } from "../demo/route";
import { accountLabel } from "../payables/chart";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { DataTable, type Column } from "../ui/DataTable";
import { useToast } from "../ui/Toast";
import { Amt, headState, Page, Tabs, trail } from "./Bits";
import { DocSheet, Facts, SheetHead, Totals } from "./doc";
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
    return <Page title={say("po.title")}
      crumbs={trail(pur, "po.title", ["orders"])}>
      <Tabs at="orders" say={say} />
      <p className={s.muted}>{say("po.gone")}</p></Page>;
  }
  return <OrderView pur={pur} o={o} roll={rollOf(pur.p, o, pur.pay)} />;
}

function OrderView(p: { pur: Pur; o: Order; roll: Roll }) {
  const { pur, o, roll } = p;
  const { say, me } = pur;
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [declining, setDeclining] = useState(false);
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
    setDeclining(false);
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
  const ref = o.version > 1 ? say("po.heading", { n: o.number,
    v: o.version }) : o.number;
  const bar = canSign ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => run({ type: "pur-po-decide", id: o.id,
          verdict: "sign-off", reason: "", by: me, on: pur.today },
        "po.t.signed")}>{say("act.signOff")}</button>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        aria-expanded={declining} onClick={() => setDeclining(true)}>
        {say("act.decline")}</button>
    </>) : undefined;
  const cols: Column<Order["lines"][number]>[] = [
    { key: "l", head: say("po.col.line"), cell: (l) => l.description },
    { key: "a", head: say("po.col.account"),
      cell: (l) => accountLabel(l.account, pur.lang) },
    { key: "x", head: say("po.col.tax"), cell: (l) => l.taxCode },
    { key: "q", head: say("po.col.qty"), end: true,
      cell: (l) => qtyText(l.qtyMilli) },
    { key: "r", head: say("po.col.received"), end: true,
      cell: (l) => qtyText(roll.received[l.id] ?? 0) },
    ...(pur.pay === null ? [] : [{ key: "b", head: say("po.col.billed"),
      end: true as const, cell: (l: Order["lines"][number]) =>
        qtyText(roll.billed[l.id] ?? 0) }]),
    { key: "u", head: say("po.col.unit"), end: true,
      cell: (l) => <Amt n={l.unitFils} /> },
    { key: "n", head: say("po.col.net"), end: true,
      cell: (l) => <Amt n={lineNet(l)} /> }];
  const facts: [string, ReactNode][] = [
    [say("po.supplier"), sup === undefined ? "-"
      : <a href={hrefOf("payables", "suppliers", sup.id)}>{sup.name}</a>],
    [say("po.centre"), `${o.costCentre}: ${pur.centre(o.costCentre)}`],
    [say("po.madeBy"), say("po.whoWhen", { name: pur.who(o.by),
      date: pur.day(o.on) })],
    ...(req === undefined ? [] : [[say("po.from"), <a key="rq"
      href={hrefOf("purchase", "requisitions", req.id)}>{req.number}</a>] as
      [string, ReactNode]]),
    ...(rfq === undefined ? [] : [[say("po.from"), <a key="rf"
      href={hrefOf("purchase", "rfq", rfq.id)}>{rfq.number}</a>] as
      [string, ReactNode]]),
    ...(o.sentOn === null ? [] : [[say("po.sentOn"), pur.day(o.sentOn)] as
      [string, ReactNode]]),
    ...(o.state === "closed" || o.state === "cancelled" ? [[say(
      o.state === "closed" ? "po.closedOn" : "po.cancelledOn"),
    say("po.whenWhy", { date: pur.day(o.closedOn),
      reason: o.closeReason })] as [string, ReactNode]] : []),
    ...(roll.live ? [[say("col.receiving"), `${say(
      `po.rc.${roll.receiving}`)}${pur.pay !== null ? `, ${say(
      `po.bl.${roll.billing}`)}` : ""}`] as [string, ReactNode]] : []),
    [say("doc.related"), <span key="rel">
      {roll.live && <>{say("po.w.commit")}{" "}<a href={hrefOf("purchase",
        "commitments")}>{say("tab.commit")}</a>{" "}</>}
      {receipts.map((r) => <span key={r.id}>{say("po.w.receipt")}{" "}
        <a href={hrefOf("purchase", "receipts", r.id)}>{r.number}</a>{" "}
      </span>)}
      {bills.map((i) => {
        const pb = i.billId === null ? undefined
          : pur.pay?.bills.find((x) => x.id === i.billId);
        return (
          <span key={i.id}>{say("po.w.bill")}{" "}<a href={hrefOf("purchase",
            "bills", i.id)}>{i.number}</a>
          {pb !== undefined && <>{" "}{say("po.w.payBill")}{" "}<a
            href={hrefOf("payables", "bills", pb.id)}>
            {pb.number || pb.id}</a></>}{" "}</span>);
      })}
      {say("po.w.audit")}</span>]];
  return (
    <Page title={ref} crumbs={trail(pur, "po.title", ["orders"])}
      state={headState(o.state, say(`po.st.${shown}`))} actions={bar}>
      <Tabs at="orders" say={say} />
      {canSign && declining && (
        <div className={s.form}>
          {reasonBox("po.declineWhy")}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!why} onClick={() => run({ type: "pur-po-decide",
                id: o.id, verdict: "decline", reason, by: me,
                on: pur.today }, "po.t.declined")}>
              {say("act.decline")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => { setDeclining(false); setReason(""); }}>
              {say("cancel")}</button>
          </div>
        </div>)}
      {pur.pay === null && roll.live && <p className={s.note}>
        {say("po.closedAtReceiptNote")}</p>}
      <DocSheet pur={pur} label={say("doc.po")} title={say("doc.po")}
        reference={ref} date={pur.day(o.on)}>
        <Facts items={facts} />
        <DataTable caption={say("po.form.lines")} columns={cols}
          rows={o.lines} rowKey={(l) => l.id} />
        <Totals rows={[
          { label: say("po.net"), value: <Amt n={roll.amounts.net} /> },
          { label: say("po.vat"), value: <Amt n={roll.amounts.vat} /> },
          { label: say("po.gross"), strong: true,
            value: <Amt n={roll.amounts.gross} />,
            extra: <ExplainLink explanation={orderExplain(o, say,
              "total")}>{say("po.ex.why")}</ExplainLink> }]} />
        <SheetHead>{say("po.terms")}</SheetHead>
        <TermsView pur={pur} terms={o.terms} />
        <SheetHead>{say("po.route")}</SheetHead>
        <RouteView pur={pur} o={o} />
      </DocSheet>
      <h2 className={s.h2}>{say("po.steps")}</h2>
      <div className={s.form}>
        {o.state === "draft" && maker && buy && (<>
          {route !== null && route.length === 0 && <p className={s.note}>
            {say("po.noRoute")}</p>}
          {route !== null && route.length > 0 && <p className={s.muted}>
            {say("po.routeWillBe", { steps: route.map((r) =>
              say(`po.role.${r}` as WordKey)).join(", ") })}</p>}
          {o.terms.deliveryDate === "" && <p className={s.note}>
            {say("po.needDelivery")}</p>}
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
        {o.state === "waiting" && <p className={s.note}>{step === null ? ""
          : say(canSign ? "po.waitingForYou" : "po.waitingNote",
            { role: say(`po.role.${step}`) })}</p>}
        {o.state === "waiting" && o.submittedBy === me &&
          o.signs.length === 0 && <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => run({ type: "pur-po-takeback", id: o.id,
              by: me }, "po.t.takenBack")}>{say("act.takeBack")}</button>
        </div>}
        {o.state === "waiting" && !canSign && pur.signRole === step &&
          <p className={s.muted}>{say("po.notYoursToSign")}</p>}
        {canUndo && <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => run({ type: "pur-po-undo", id: o.id, by: me },
              "po.t.undone")}>{say("act.takeBackDecision")}</button></div>}
        {live && buy && (<>
          {o.state === "signed-off" && <p className={s.note}>
            {say("po.sendNote")}</p>}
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
      <h2 className={s.h2}>{say("po.versions")}</h2>
      <Versions pur={pur} o={o} />
    </Page>
  );
}
