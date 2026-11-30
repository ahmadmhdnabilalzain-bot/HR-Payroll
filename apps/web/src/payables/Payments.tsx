import { useState } from "react";
import { maskIbanTail } from "../demo/data/governance";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { DataTable } from "../ui/DataTable";
import { Empty } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { AmountInput, Amt, crumb, Page, Status, Tabs } from "./Bits";
import { maySign, mayWork } from "./access";
import { billTotal } from "./bills";
import type { Pay } from "./usePay";
import { stoppedBy } from "./state";
import { plainAmt, tryAmt } from "./util";
import {
  bankOf,
  batchOf,
  batchTotal,
  billOf,
  confirmedBatch,
  holdOf,
  supplierOf,
} from "./world";
import s from "./payables.module.css";

const WORD = { waiting: "st.waiting", "signed-off": "st.signedOff",
  declined: "st.declined", paid: "bs.paid" } as const;

/** `#/payables/payments`: batches, and the bills that could go in one. */
export function BatchList(p: { pay: Pay; pre?: string }) {
  const { pay } = p;
  const { say, w, rec } = pay;
  const toast = useToast();
  const work = mayWork(pay.seat);
  const asking = w.batches.filter((x) => x.state === "waiting").length;
  const booked = w.bills.filter((x) => x.state === "booked");
  const ready = booked.filter((x) => holdOf(w, x.id) === null);
  const held = booked.filter((x) => holdOf(w, x.id) !== null &&
    holdOf(w, x.id) !== "in-batch");
  const [pick, setPick] = useState<string[]>(
    p.pre !== undefined && ready.some((x) => x.id === p.pre) ? [p.pre] : []);
  const total = pick.reduce((a, id) => a + billTotal(billOf(w, id)!), 0);
  const create = (): void => {
    const id = `batch-${pay.state.payables.next.batch}`;
    pay.act({ type: "pay-batch-create", billIds: pick, by: pay.me,
      on: pay.today });
    toast.show(say("pay.proposed"));
    navigate("payables", "payments", id);
  };
  return (
    <Page title={say("pay.title")} lede={say("pay.intro")}
      state={asking > 0
        ? { word: say("ps.waiting", { n: asking }), tone: "warning" }
        : { word: say("ps.upToDate"), tone: "success" }}>
      <Tabs at="payments" say={say} />
      {work && (
        <>
          <h2 className={s.h2}>{say("pay.ready")}</h2>
          {ready.length === 0 && <Empty compact title={say("pay.noneReady")} />}
          <ul className={s.rows}>
            {ready.map((x) => (
              <li key={x.id} className={s.pick}>
                <input type="checkbox" id={`pick-${x.id}`}
                  checked={pick.includes(x.id)} onChange={(e) =>
                    setPick(e.target.checked ? [...pick, x.id]
                      : pick.filter((y) => y !== x.id))} />
                <label htmlFor={`pick-${x.id}`}>
                  <strong>{x.number}</strong>{" "}
                  {supplierOf(w, x.supplierId)?.name}
                </label>
                <Amt n={billTotal(x)} />
              </li>))}
          </ul>
          {held.map((x) => (
            <p key={x.id} className={s.muted}>{x.number}: {say(
              `hold.${holdOf(w, x.id)}` as never)}</p>))}
          {pick.length > 0 && <p className={s.muted}>{say("pay.selected", {
            n: pick.length })} <Amt n={total} /></p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={pick.length === 0} onClick={create}>
              {say("pay.propose")}</button></div>
        </>)}
      <h2 className={s.h2}>{say("pay.batches")}</h2>
      <DataTable caption={say("pay.batches")} rows={w.batches}
        rowKey={(x) => x.id}
        href={(x) => hrefOf("payables", "payments", x.id)}
        columns={[
          { key: "ref", head: say("col.batch"), cell: (x) => x.ref },
          { key: "bills", head: say("tab.bills"), cell: (x) =>
            x.billIds.length === 1 ? say("pay.count1")
              : say("pay.count", { n: x.billIds.length }) },
          { key: "by", head: say("col.prepared"), cell: (x) =>
            `${pay.who(x.by)}, ${pay.day(x.on)}` },
          { key: "amount", head: say("bill.total"), end: true,
            cell: (x) => <Amt n={batchTotal(w, x)} /> },
          { key: "status", head: say("col.status"), cell: (x) => (
            <>
              <Status state={x.state} word={say(WORD[x.state])} />
              {x.state === "paid" && <span className={s.cellNote}>
                {confirmedBatch(rec, x.id) ? say("pay.confirmed")
                  : say("pay.notOnStatement")}</span>}
            </>) },
        ]}
        totals={{ ref: say("bill.total"), amount: <Amt n={w.batches
          .reduce((n, x) => n + batchTotal(w, x), 0)} /> }} />
    </Page>
  );
}

/** `#/payables/payments/<id>`: one batch and its next step. */
export function BatchPage(p: { pay: Pay; id: string }) {
  const { pay } = p;
  const { say, w, rec } = pay;
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [date, setDate] = useState(pay.today);
  const [text, setText] = useState("");
  const [amt, setAmt] = useState("");
  const [err, setErr] = useState("");
  const batch = batchOf(w, p.id);
  if (batch === undefined) {
    return <Page title={say("pay.title")}><Tabs at="payments" say={say} />
      <p className={s.muted}>{say("pay.gone")}</p></Page>;
  }
  const mine = pay.state.payables.batches.some((x) => x.id === batch.id);
  const sign = maySign(pay.seat) && batch.by !== pay.me;
  const stop = stoppedBy(w, batch);
  const confirmed = confirmedBatch(rec, batch.id);
  const decide = (verdict: "sign-off" | "decline"): void => {
    pay.act({ type: "pay-batch-decide", id: batch.id, verdict, by: pay.me,
      on: pay.today, reason });
    toast.show(say(verdict === "sign-off" ? "pay.signed" : "pay.declined"),
      () => pay.act({ type: "pay-batch-undo", id: batch.id, by: pay.me }));
  };
  const add = (): void => {
    const n = tryAmt(amt);
    if (n === null || n === 0 || text.trim() === "") {
      setErr(say("stm.err"));
      return;
    }
    setErr("");
    pay.act({ type: "pay-stmt-add", date, text, amount: n, by: pay.me });
    toast.show(say("stm.added"));
  };
  return (
    <Page title={say("pay.heading", { ref: batch.ref })}
      state={{ word: say(WORD[batch.state]),
        tone: batch.state === "waiting" || batch.state === "declined"
          ? "warning" : batch.state === "paid" ? "success" : "neutral" }}
      crumbs={[{ label: say("pay.title"),
        href: hrefOf("payables", "payments") }]}>
      <Tabs at="payments" say={say} />
      {crumb(pay, "pay.back", ["payments"])}
      <div className={s.actions}>
        <Status state={batch.state} word={say(WORD[batch.state])} />
        {batch.state === "paid" && <span className={s.muted}>
          {confirmed ? say("pay.confirmed") : say("pay.notOnStatement")}
        </span>}
      </div>
      <ul className={s.where}>
        <li><strong>{say("pay.proposedBy")}</strong>{pay.who(batch.by)},
          {" "}{pay.day(batch.on)}</li>
        {batch.decidedBy !== null && <li><strong>{say("bill.decidedBy")}
        </strong>{pay.who(batch.decidedBy)}, {pay.day(batch.decidedOn)}</li>}
        {batch.decideReason !== "" && <li><strong>{say("bill.reason")}
        </strong>{batch.decideReason}</li>}
        {batch.paidBy !== null && <li><strong>{say("pay.paidBy")}</strong>
          {pay.who(batch.paidBy)}, {pay.day(batch.paidOn)}</li>}
      </ul>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("form.supplier")}</th><th>{say("bill.number")}
          </th><th>{say("pay.account")}</th><th className={s.num}>
            {say("pay.amount")}</th></tr></thead>
          <tbody>
            {batch.billIds.map((id) => {
              const bill = billOf(w, id);
              const sup = bill === undefined ? undefined
                : supplierOf(w, bill.supplierId);
              const acct = sup === undefined ? null : bankOf(w, sup.id);
              return bill === undefined ? null : (
                <tr key={id}><td>{sup?.name}</td>
                  <td><a href={hrefOf("payables", "bills", id)}>
                    {bill.number}</a></td>
                  <td>{acct === null ? say("sup.noAcct") : `${
                    acct.bankName}, ${maskIbanTail(acct.iban)}`}</td>
                  <td className={s.num}><Amt n={billTotal(bill)} /></td>
                </tr>);
            })}
          </tbody>
          <tfoot><tr><th colSpan={3}>{say("bill.total")}</th>
            <td className={s.num}><Amt n={batchTotal(w, batch)} /></td></tr>
          </tfoot>
        </table>
      </div>
      <p className={s.honest}>{say("pay.noFile")}</p>
      {stop !== null && batch.state !== "paid" && <p className={s.note}>
        {say("pay.stopped")}</p>}
      {batch.state === "waiting" && (
        <div className={s.form}>
          <p className={s.note}>{say("pay.waitingNote", { name:
            pay.who(batch.by) })}</p>
          {sign && (
            <>
              <label className={s.field}>{say("bill.declineWhy")}
                <input value={reason} onChange={(e) =>
                  setReason(e.target.value)} /></label>
              <div className={s.actions}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  disabled={stop !== null} onClick={() => decide("sign-off")}>
                  {say("act.signOff")}</button>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  disabled={reason.trim().length < 3}
                  onClick={() => decide("decline")}>{say("act.decline")}
                </button>
              </div>
            </>)}
          {batch.by === pay.me && <p className={s.muted}>
            {say("pay.notYours")}</p>}
        </div>)}
      {batch.state === "signed-off" && mayWork(pay.seat) && (
        <div className={s.form}>
          <p className={s.muted}>{say("pay.markNote")}</p>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={stop !== null} onClick={() => {
                pay.act({ type: "pay-batch-paid", id: batch.id, by: pay.me,
                  on: pay.today });
                toast.show(say("pay.markedPaid"));
              }}>{say("pay.markPaid")}</button>
            {mine && batch.decidedBy === pay.me && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => pay.act({ type: "pay-batch-undo", id: batch.id,
                  by: pay.me })}>{say("act.takeBackDecision")}</button>)}
          </div>
        </div>)}
      {batch.state === "declined" && mine && batch.decidedBy === pay.me && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => pay.act({ type: "pay-batch-undo", id: batch.id,
              by: pay.me })}>{say("act.takeBackDecision")}</button></div>)}
      {batch.state === "paid" && !confirmed && mayWork(pay.seat) && (
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          add(); }}>
          <h2 className={s.h2}>{say("pay.stmtTitle")}</h2>
          <p className={s.muted}>{say("pay.stmtNote")}</p>
          <div className={s.grid2}>
            <label className={s.field}>{say("stm.date")}
              <input type="date" value={date} onChange={(e) =>
                setDate(e.target.value)} /></label>
            <label className={s.field}>{say("stm.text")}
              <input value={text} onChange={(e) =>
                setText(e.target.value)} /></label>
            <AmountInput label={say("stm.amount")} value={amt}
              onChange={setAmt} />
          </div>
          {err !== "" && <p className={s.error} role="alert">{err}</p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => {
                setText(`Transfer ${batch.ref}`);
                setAmt(plainAmt(batchTotal(w, batch)));
              }}>{say("pay.stmtShortcut")}</button>
            <button type="submit" className={`${b.btn} ${b.secondary}`}>
              {say("stm.add")}</button></div>
        </form>)}
      {batch.state === "paid" && confirmed && <p className={s.note}>
        {say("pay.confirmedNote")} <a href={hrefOf("payables", "statement")}>
          {say("tab.stmt")}</a></p>}
    </Page>
  );
}
