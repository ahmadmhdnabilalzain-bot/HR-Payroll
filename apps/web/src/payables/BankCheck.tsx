import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import type { Pay } from "./usePay";
import { tryAmt } from "./util";
import { batchOf, batchTotal } from "./world";
import s from "./payables.module.css";

/** `#/payables/bank`: what the bank statement says about the payments. */
export function BankCheck(p: { pay: Pay }) {
  const { pay } = p;
  const { say, w, rec } = pay;
  const toast = useToast();
  const [date, setDate] = useState(pay.today);
  const [text, setText] = useState("");
  const [amt, setAmt] = useState("");
  const [err, setErr] = useState("");
  const add = (): void => {
    const n = tryAmt(amt);
    if (n === null || n === 0 || text.trim() === "") {
      setErr(say("bank.err"));
      return;
    }
    setErr("");
    pay.act({ type: "pay-stmt-add", date, text, amount: n, by: pay.me });
    setText(""); setAmt("");
    toast.show(say("bank.added"));
  };
  return (
    <Page title={say("bank.title")}>
      <Tabs at="bank" say={say} />
      <p className={s.muted}>{say("bank.intro")}</p>
      <p className={s.honest}>{say("bank.honest")}</p>
      <h2 className={s.h2}>{say("bank.matched")}</h2>
      {rec.matched.length === 0 && <p className={s.muted}>
        {say("bank.noneMatched")}</p>}
      <ul className={s.rows}>
        {rec.matched.map((m) => {
          const bt = batchOf(w, m.batchId);
          const line = w.statement.find((l) => l.id === m.lineIds[0]);
          return bt === undefined || line === undefined ? null : (
            <li key={bt.id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("payables", "payments", bt.id)}>
                  <strong>{bt.ref}</strong></a>
                <span className={s.muted}>{say("bank.matchedBy", {
                  how: say(m.how === "reference" ? "bank.byRef"
                    : "bank.bySupplier"), day: pay.day(line.date) })}</span>
              </div>
              <div className={s.rowSide}><Status state="paid"
                word={say("bank.confirmedWord")} /><Amt n={line.amount} />
              </div>
            </li>);
        })}
      </ul>
      <h2 className={s.h2}>{say("bank.notOn")}</h2>
      {rec.notOnStatement.length === 0 && <p className={s.muted}>
        {say("bank.noneMissing")}</p>}
      <ul className={s.rows}>
        {rec.notOnStatement.map((id) => {
          const bt = batchOf(w, id);
          return bt === undefined ? null : (
            <li key={id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("payables", "payments", id)}>
                  <strong>{bt.ref}</strong></a>
                <span className={s.muted}>{say("bank.paidOn", {
                  day: pay.day(bt.paidOn) })}</span>
              </div>
              <div className={s.rowSide}><Status state="waiting"
                word={say("bank.notYet")} /><Amt n={batchTotal(w, bt)} />
              </div>
            </li>);
        })}
      </ul>
      <h2 className={s.h2}>{say("bank.unexplained")}</h2>
      <p className={s.muted}>{say("bank.unexplainedNote")}</p>
      {rec.unexplained.length === 0 && <p className={s.muted}>
        {say("bank.noneUnexplained")}</p>}
      <ul className={s.rows}>
        {rec.unexplained.map((l) => (
          <li key={l.id} className={s.row}>
            <div className={s.rowMain}><span>{l.text}</span>
              <span className={s.muted}>{pay.day(l.date)}</span></div>
            <div className={s.rowSide}><Amt n={l.amount} /></div>
          </li>))}
      </ul>
      {mayWork(pay.seat) && (
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          add(); }}>
          <h2 className={s.h2}>{say("bank.addTitle")}</h2>
          <p className={s.muted}>{say("pay.stmtNote")}</p>
          <div className={s.grid2}>
            <label className={s.field}>{say("bank.date")}
              <input type="date" value={date} onChange={(e) =>
                setDate(e.target.value)} /></label>
            <label className={s.field}>{say("bank.text")}
              <input value={text} onChange={(e) =>
                setText(e.target.value)} /></label>
            <label className={s.field}>{say("bank.amount")}
              <input value={amt} inputMode="decimal" onChange={(e) =>
                setAmt(e.target.value)} /></label>
          </div>
          {err !== "" && <p className={s.error} role="alert">{err}</p>}
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.secondary}`}>
              {say("bank.add")}</button></div>
        </form>)}
    </Page>
  );
}
