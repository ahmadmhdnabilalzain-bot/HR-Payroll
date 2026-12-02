import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt, Block, crumb, Page, Status, Tabs } from "./Bits";
import { Card } from "../ui/kit";
import { whereOf } from "./where";
import { BillForm } from "./BillForm";
import { maySign, mayWork } from "./access";
import { blocking, billNet, billTotal, billVat, duplicatesOf, findingsOf }
  from "./bills";
import { accountLabel, TAX_CODE_NAMES } from "./chart";
import { ledgerEvents } from "./events";
import type { Bill } from "./model";
import type { Pay } from "./usePay";
import {
  billConfirmed,
  billOf,
  bankOf,
  holdingBatch,
  holdOf,
  pendingChange,
  supplierOf,
} from "./world";
import s from "./payables.module.css";

/** `#/payables/bills/<id>`: one bill, what can be done, where it shows. */
export function BillPage(p: { pay: Pay; id: string; edit: boolean }) {
  const { pay } = p;
  const { say, w, state } = pay;
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [dupWhy, setDupWhy] = useState("");
  const bill = billOf(w, p.id);
  if (bill === undefined) {
    return <Page title={say("bill.title")}><Tabs at="bills" say={say} />
      <p className={s.muted}>{say("bill.gone")}</p></Page>;
  }
  const mine = state.payables.bills.some((x) => x.id === bill.id);
  if (p.edit && bill.state === "draft" && mine && bill.by === pay.me) {
    return <BillForm pay={pay} id={bill.id} initial={{ id: bill.id,
      supplierId: bill.supplierId, number: bill.number,
      issueDate: bill.issueDate, dueDate: bill.dueDate,
      lines: bill.lines.map(({ id: _id, ...rest }) => rest),
      printedTotal: bill.printedTotal, source: bill.source,
      fromDraft: bill.fromDraft, fileHash: bill.fileHash }} />;
  }
  const sup = supplierOf(w, bill.supplierId);
  const found = findingsOf(bill, sup);
  const stop = blocking(found);
  const dups = duplicatesOf(bill, w.bills);
  const batch = holdingBatch(w, bill.id);
  const hold = holdOf(w, bill.id);
  const work = mayWork(pay.seat);
  const sign = maySign(pay.seat) && bill.by !== pay.me &&
    bill.submittedBy !== pay.me;
  const events = bill.state === "booked" || bill.state === "paid"
    ? ledgerEvents(state.payables).find((e) => e.kind === "bill-booked" &&
      e.billId === bill.id) : undefined;
  const send = (): void => {
    pay.act({ type: "pay-bill-submit", id: bill.id, by: pay.me,
      dupReason: dupWhy });
    toast.show(say("bill.sent"), () => pay.act({ type: "pay-bill-takeback",
      id: bill.id, by: pay.me }));
  };
  const decide = (verdict: "sign-off" | "decline"): void => {
    pay.act({ type: "pay-bill-decide", id: bill.id, verdict, by: pay.me,
      on: pay.today, reason });
    toast.show(say(verdict === "sign-off" ? "bill.signed" : "bill.declined"),
      () => pay.act({ type: "pay-bill-undo", id: bill.id, by: pay.me }));
  };
  const canSend = work && mine && bill.state === "draft" &&
    bill.by === pay.me;
  return (
    <Page title={say("bill.heading", { n: bill.number === ""
      ? say("bill.noNumber") : bill.number })}>
      <Tabs at="bills" say={say} />
      {crumb(pay, "form.back", ["bills"])}
      <div className={s.actions}>
        <Status state={bill.state} word={say(`bs.${bill.state}`)} />
        {bill.state === "paid" && <span className={s.muted}>
          {billConfirmed(w, pay.rec, bill.id) ? say("bill.confirmed")
            : say("bill.notOnStatement")}</span>}
      </div>
      <Card container>
      <ul className={s.where}>
        <li><strong>{say("form.supplier")}</strong>
          {sup === undefined ? "-" : <a href={hrefOf("payables", "suppliers",
            sup.id)}>{sup.name}</a>}</li>
        <li><strong>{say("form.issued")}</strong>{pay.day(bill.issueDate)}</li>
        <li><strong>{say("form.due")}</strong>{pay.day(bill.dueDate) || "-"}
        </li>
        <li><strong>{say("bill.enteredBy")}</strong>{pay.who(bill.by)}</li>
        {bill.source === "reading" && <li><span className={s.muted}>
          {say("bill.fromReading")}</span></li>}
        {bill.decidedBy !== null && <li><strong>{say("bill.decidedBy")}
        </strong>{pay.who(bill.decidedBy)}, {pay.day(bill.decidedOn)}</li>}
        {bill.decideReason !== "" && <li><strong>{say("bill.reason")}
        </strong>{bill.decideReason}</li>}
        {bill.dupReason !== "" && <li><strong>{say("bill.dupReason")}
        </strong>{bill.dupReason}</li>}
      </ul>
      </Card>
      <Card informational>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("bill.line")}</th><th>{say("form.account")}</th>
            <th>{say("form.tax")}</th><th className={s.num}>
              {say("bill.net")}</th><th className={s.num}>{say("bill.vat")}
            </th></tr></thead>
          <tbody>
            {bill.lines.map((l) => (
              <tr key={l.id}><td>{l.description}</td>
                <td>{l.account === "" ? "-"
                  : accountLabel(l.account, pay.lang)}</td>
                <td>{l.taxCode} {TAX_CODE_NAMES[l.taxCode][pay.lang]}</td>
                <td className={s.num}><Amt n={l.net} /></td>
                <td className={s.num}>{l.vat === null ? "-"
                  : <Amt n={l.vat} />}</td></tr>))}
          </tbody>
          <tfoot><tr><th colSpan={3}>{say("bill.total")}</th>
            <td className={s.num}><Amt n={billNet(bill)} /></td>
            <td className={s.num}><Amt n={billVat(bill)} /></td></tr>
          <tr><th colSpan={3}>{say("bill.owed")}</th>
            <td className={s.num} colSpan={2}><Amt n={billTotal(bill)} />
            </td></tr></tfoot>
        </table>
      </div>
      </Card>
      {dups.length > 0 && bill.state !== "paid" && (
        <p className={s.note}>{say("bill.dupNote", { n: dups.map((d) =>
          billOf(w, d.of)?.number ?? "").join(", ") })}</p>)}
      {(bill.state === "draft" || bill.state === "waiting") &&
        found.length > 0 && (
        <ul className={s.checks}>
          {found.map((x) => <li key={`${x.code}${x.path}`}>
            {say(`f.${x.code}` as never)}{whereOf(x.path, say) !== "" &&
              ` (${whereOf(x.path, say)})`}</li>)}
        </ul>)}
      {canSend && (
        <Card container><div className={s.form}>
          {dups.length > 0 && <label className={s.field}>
            {say("bill.dupAsk")}<input value={dupWhy}
              onChange={(e) => setDupWhy(e.target.value)} /></label>}
          <div className={s.actions}>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("payables", "bills", bill.id, "edit")}>
              {say("act.edit")}</a>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={stop.length > 0 || (dups.length > 0 &&
                dupWhy.trim().length < 3)} onClick={send}>
              {say("bill.send")}</button>
          </div>
          {stop.length > 0 && <p className={s.muted}>{say("bill.cannotSend")}
          </p>}
        </div></Card>)}
      {bill.state === "waiting" && (
        <Card container><div className={s.form}>
          <p className={s.note}>{say("bill.waitingNote", { name:
            pay.who(bill.submittedBy ?? bill.by) })}</p>
          {sign && (
            <>
              <label className={s.field}>{say("bill.declineWhy")}
                <input value={reason} onChange={(e) =>
                  setReason(e.target.value)} /></label>
              <div className={s.actions}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => decide("sign-off")}>
                  {say("bill.signOff")}</button>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  disabled={reason.trim().length < 3}
                  onClick={() => decide("decline")}>
                  {say("act.decline")}</button>
              </div>
            </>)}
          {bill.submittedBy === pay.me && (
            <div className={s.actions}>
              <p className={s.muted}>{say("bill.notYours")}</p>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => pay.act({ type: "pay-bill-takeback",
                  id: bill.id, by: pay.me })}>{say("act.takeBack")}</button>
            </div>)}
        </div></Card>)}
      {(bill.state === "booked" || bill.state === "declined") && mine &&
        bill.decidedBy === pay.me && batch === undefined && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => pay.act({ type: "pay-bill-undo", id: bill.id,
              by: pay.me })}>{say("act.takeBackDecision")}</button></div>)}
      {bill.state === "booked" && work && hold === null && (
        <div className={s.actions}>
          <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("payables", "payments", "new", bill.id)}>
            {say("bill.toBatch")}</a></div>)}
      {bill.state === "booked" && hold !== null && hold !== "not-booked" && (
        <p className={s.note}>{say(`hold.${hold}`)}</p>)}
      <Block title={say("where.title")}>
      <ul className={s.where}>
        <li>{say("where.list")} <a href={hrefOf("payables", "bills")}>
          {say("tab.bills")}</a></li>
        {sup !== undefined && <li>{say("where.supplier")} <a href={hrefOf(
          "payables", "suppliers", sup.id)}>{sup.name}</a>
          {bankOf(w, sup.id) === null ? ` (${say("sup.noAcct")})`
            : pendingChange(w, sup.id) !== undefined
              ? ` (${say("sup.acctWaiting")})` : ""}</li>}
        {batch !== undefined && <li>{say("where.batch")} <a href={hrefOf(
          "payables", "payments", batch.id)}>{batch.ref}</a></li>}
        {bill.state === "paid" && <li>{say("where.stmt")} <a href={hrefOf(
          "payables", "statement")}>{say("tab.stmt")}</a></li>}
        <li>{say(events === undefined ? "where.ledgerNo" : "where.ledgerYes")}
        </li>
      </ul>
      </Block>
      {events !== undefined && events.kind === "bill-booked" && (
        <Block title={say("where.journal")} info>
          <p className={s.muted}>{say("where.journalNote")}</p>
          <div className={s.scroll}>
            <table className={s.table}>
              <thead><tr><th>{say("form.account")}</th>
                <th className={s.num}>{say("jr.debit")}</th>
                <th className={s.num}>{say("jr.credit")}</th></tr></thead>
              <tbody>
                {events.lines.map((l, i) => (
                  <tr key={`${l.account}${i}`}><td>{accountLabel(
                    l.account, pay.lang)}</td>
                  <td className={s.num}>{l.debit > 0n
                    ? <Amt n={Number(l.debit)} /> : ""}</td>
                  <td className={s.num}>{l.credit > 0n
                    ? <Amt n={Number(l.credit)} /> : ""}</td></tr>))}
              </tbody>
            </table>
          </div>
        </Block>)}
    </Page>
  );
}

export type { Bill };
