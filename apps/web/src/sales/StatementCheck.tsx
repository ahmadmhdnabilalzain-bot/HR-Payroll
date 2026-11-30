import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { AmountInput, Amt, Back, Err, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import type { Receipt } from "./model";
import type { Sales } from "./useSales";
import { plainAmt, tryAmt } from "./util";
import { receiptOf, receiptTotal } from "./world";
import s from "./sales.module.css";

/**
 * `#/sales/receipts/statement`: what the account statement says of the
 * receipts. A line confirms a receipt only by its amount AND the
 * receipt's own reference; a line is used once; nothing is matched by
 * an amount alone. Receipts with no line are "not yet on the statement".
 */
export function StatementCheck(p: { sal: Sales }) {
  const { sal } = p;
  const { say, w, match } = sal;
  const toast = useToast();
  const [date, setDate] = useState(sal.today);
  const [text, setText] = useState("");
  const [amt, setAmt] = useState("");
  const [err, setErr] = useState("");
  const work = mayWork(sal.seat);
  const add = (): void => {
    const n = tryAmt(amt);
    if (n === null || n === 0 || text.trim() === "") {
      setErr(say("sc.err")); return;
    }
    setErr("");
    sal.act({ type: "sal-stmt-add", date, text, amount: n, by: sal.me });
    setText(""); setAmt("");
    toast.show(say("sc.added"));
  };
  const fill = (r: Receipt): void => {
    setText(say("sc.fillText", { ref: r.reference }));
    setAmt(plainAmt(receiptTotal(r)));
    setDate(r.date);
    toast.show(say("sc.filled", { no: r.ref }));
  };
  return (
    <Page title={say("sc.title")}>
      <Tabs at="receipts" say={say} />
      <Back say={say} k="form.back" rest={["receipts"]} />
      <p className={s.muted}>{say("sc.intro")}</p>
      <h2 className={s.h2}>{say("sc.matched")}</h2>
      {match.matched.length === 0 && <p className={s.muted}>
        {say("sc.noneMatched")}</p>}
      <ul className={s.rows}>
        {match.matched.map((m) => {
          const r = receiptOf(w, m.receiptId);
          const l = w.statement.find((x) => x.id === m.lineId);
          return r === undefined || l === undefined ? null : (
            <li key={r.id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("sales", "receipts", r.id)}>
                  <strong>{r.ref}</strong></a>
                <span className={s.muted}>{say("sc.matchedBy", {
                  ref: r.reference, day: sal.day(l.date) })}</span>
              </div>
              <div className={s.rowSide}><Status state="paid"
                word={say("rc.onStmt")} /><Amt n={l.amount} /></div>
            </li>);
        })}
      </ul>
      <h2 className={s.h2}>{say("sc.notOn")}</h2>
      {match.notOnStatement.length === 0 && <p className={s.muted}>
        {say("sc.noneMissing")}</p>}
      <ul className={s.rows}>
        {match.notOnStatement.map((r) => (
          <li key={r.id} className={s.row}>
            <div className={s.rowMain}>
              <a href={hrefOf("sales", "receipts", r.id)}>
                <strong>{r.ref}</strong></a>
              <span className={s.muted}>{say("rc.line", {
                day: sal.day(r.date), how: say(`m.${r.method}`),
                ref: r.reference })}</span>
            </div>
            <div className={s.rowSide}><Status state="waiting"
              word={say("rc.notOnStmt")} /><Amt n={receiptTotal(r)} /></div>
            {work && <div className={s.rowActions}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => fill(r)}>{say("sc.fill")}</button></div>}
          </li>))}
      </ul>
      <h2 className={s.h2}>{say("sc.unexplained")}</h2>
      {match.unexplained.length === 0 && <p className={s.muted}>
        {say("sc.noneUnexplained")}</p>}
      <ul className={s.rows}>
        {match.unexplained.map((l) => (
          <li key={l.id} className={s.row}>
            <div className={s.rowMain}><span>{l.text}</span>
              <span className={s.muted}>{sal.day(l.date)}</span></div>
            <div className={s.rowSide}><Amt n={l.amount} /></div>
          </li>))}
      </ul>
      {work && (
        <form className={s.form} onSubmit={(e) => { e.preventDefault();
          add(); }}>
          <h2 className={s.h2}>{say("sc.addTitle")}</h2>
          <p className={s.muted}>{say("sc.addNote")}</p>
          <div className={s.grid2}>
            <label className={s.field}>{say("sc.date")}
              <input type="date" value={date} onChange={(e) =>
                setDate(e.target.value)} /></label>
            <label className={s.field}>{say("sc.text")}
              <input value={text} onChange={(e) =>
                setText(e.target.value)} /></label>
            <AmountInput label={say("sc.amount")} value={amt}
              onChange={setAmt} />
          </div>
          <Err text={err} />
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.secondary}`}>
              {say("sc.add")}</button></div>
        </form>)}
    </Page>
  );
}
