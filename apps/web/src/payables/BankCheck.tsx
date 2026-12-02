import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Empty } from "../ui/templates";
import { useToast } from "../ui/Toast";
import {
  AmountInput, Amt, Block, Page, Status, Tabs,
} from "./Bits";
import { Card, SectionHeader } from "../ui/kit";
import { mayWork } from "./access";
import type { Pay } from "./usePay";
import { proRefOfBatch } from "../pro/money";
import { PayLinkNote } from "../recon/PayLinkNote";
import { sayIn as sayPro } from "../pro/words";
import { tryAmt } from "./util";
import { batchOf, batchTotal } from "./world";
import s from "./payables.module.css";

/** `#/payables/statement`: what the account statement says of payments. */
export function BankCheck(p: { pay: Pay }) {
  const { pay } = p;
  const { say, w, rec } = pay;
  const toast = useToast();
  const proSay = sayPro(pay.lang);
  const proTag = (batchId: string) => {
    const ref = proRefOfBatch(pay.state, batchId);
    return ref === null ? null : <span className={s.muted}>
      {proSay("stm.pro", { ref })}</span>;
  };
  const [date, setDate] = useState(pay.today);
  const [text, setText] = useState("");
  const [amt, setAmt] = useState("");
  const [err, setErr] = useState("");
  const add = (): void => {
    const n = tryAmt(amt);
    if (n === null || n === 0 || text.trim() === "") {
      setErr(say("stm.err"));
      return;
    }
    setErr("");
    pay.act({ type: "pay-stmt-add", date, text, amount: n, by: pay.me });
    setText(""); setAmt("");
    toast.show(say("stm.added"));
  };
  return (
    <Page title={say("stm.title")} lede={say("stm.intro")}
      state={rec.unexplained.length > 0
        ? { word: say("ps.unexplained", { n: rec.unexplained.length }),
          tone: "warning" }
        : { word: say("ps.allMatched"), tone: "success" }}>
      <Tabs at="statement" say={say} />
      <p className={s.honest}>{say("stm.honest")}</p>
      <PayLinkNote />
      <Block title={say("stm.matched")}>
      {rec.matched.length === 0 && <Empty compact
        title={say("stm.noneMatched")} />}
      <ul className={s.rows}>
        {rec.matched.map((m) => {
          const bt = batchOf(w, m.batchId);
          const line = w.statement.find((l) => l.id === m.lineIds[0]);
          return bt === undefined || line === undefined ? null : (
            <li key={bt.id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("payables", "payments", bt.id)}>
                  <strong>{bt.ref}</strong></a>
                <span className={s.muted}>{say("stm.matchedBy", {
                  how: say(m.how === "reference" ? "stm.byRef"
                    : "stm.bySupplier"), day: pay.day(line.date) })}</span>
              </div>
              <div className={s.rowSide}><Status state="paid"
                word={say("stm.confirmedWord")} /><Amt n={line.amount} />
              </div>
            </li>);
        })}
      </ul>
      </Block>
      <Block title={say("stm.notOn")}>
      {rec.notOnStatement.length === 0 && <Empty compact
        title={say("stm.noneMissing")} />}
      <ul className={s.rows}>
        {rec.notOnStatement.map((id) => {
          const bt = batchOf(w, id);
          return bt === undefined ? null : (
            <li key={id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("payables", "payments", id)}>
                  <strong>{bt.ref}</strong></a>
                <span className={s.muted}>{say("stm.paidOn", {
                  day: pay.day(bt.paidOn) })}</span>
                {proTag(bt.id)}
              </div>
              <div className={s.rowSide}><Status state="waiting"
                word={say("stm.notYet")} /><Amt n={batchTotal(w, bt)} />
              </div>
            </li>);
        })}
      </ul>
      </Block>
      <Block title={say("stm.unexplained")} info>
      <p className={s.muted}>{say("stm.unexplainedNote")}</p>
      {rec.unexplained.length === 0 && <Empty compact
        title={say("stm.noneUnexplained")} />}
      <ul className={s.rows}>
        {rec.unexplained.map((l) => (
          <li key={l.id} className={s.row}>
            <div className={s.rowMain}><span>{l.text}</span>
              <span className={s.muted}>{pay.day(l.date)}</span></div>
            <div className={s.rowSide}><Amt n={l.amount} /></div>
          </li>))}
      </ul>
      </Block>
      {mayWork(pay.seat) && (
        <Card container><form className={s.form} onSubmit={(e) => {
          e.preventDefault(); add(); }}>
          <SectionHeader title={say("stm.addTitle")} />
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
            <button type="submit" className={`${b.btn} ${b.secondary}`}>
              {say("stm.add")}</button></div>
        </form></Card>)}
    </Page>
  );
}
