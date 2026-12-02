import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { AmountInput, Amt, Back, Err, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import { confirmed } from "./match";
import { METHODS, type Alloc, type Method } from "./model";
import { whyNotAllocs } from "./rules";
import type { Sales } from "./useSales";
import { tryAmt } from "./util";
import type { WordKey } from "./words";
import {
  customerOf,
  invoiceOf,
  openOf,
  receiptOf,
  receiptTotal,
} from "./world";
import s from "./sales.module.css";

/** `#/sales/receipts`: every receipt, and whether the statement has it. */
export function ReceiptList(p: { sal: Sales }) {
  const { sal } = p;
  const { say, w, match } = sal;
  return (
    <Page title={say("rc.title")}>
      <Tabs at="receipts" say={say} />
      <p className={s.muted}>{say("rc.intro")}</p>
      <div className={s.actions}>
        {mayWork(sal.seat) && <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("sales", "receipts", "new")}>{say("rc.add")}</a>}
        <a className={`${b.btn} ${b.secondary}`} href={hrefOf("sales",
          "receipts", "statement")}>{say("sc.title")}</a>
      </div>
      <Card as="section" pad="none" container ariaLabel={say("rc.title")}>
        <ul className={s.rows}>
          {[...w.receipts].reverse().map((r) => {
            const ok = confirmed(match, r.id);
            return (
              <li key={r.id} className={s.row}>
                <div className={s.rowMain}>
                  <a href={hrefOf("sales", "receipts", r.id)}>
                    <strong>{r.ref}</strong></a>
                  <span className={s.muted}>{say("rc.line", {
                    day: sal.day(r.date), how: say(`m.${r.method}`),
                    ref: r.reference })}</span>
                </div>
                <div className={s.rowSide}>
                  {r.reversal !== null ? <Status state="void"
                    word={say("rc.reversed")} /> : <Status
                    state={ok ? "paid" : "waiting"}
                    word={say(ok ? "rc.onStmt" : "rc.notOnStmt")} />}
                  <Amt n={receiptTotal(r)} />
                </div>
              </li>);
          })}
        </ul>
      </Card>
    </Page>
  );
}

const WHY: Record<string, WordKey> = { none: "rc.errNone",
  "not-open": "rc.errNotOpen", over: "rc.errOver",
  "bad-amount": "rc.errAmount" };

/** `#/sales/receipts/new[/<customer>]`: money in, against open invoices. */
export function ReceiptForm(p: { sal: Sales; pre: string | undefined }) {
  const { sal } = p;
  const { say, w } = sal;
  const toast = useToast();
  const [cust, setCust] = useState(p.pre ?? "");
  const [date, setDate] = useState(sal.today);
  const [method, setMethod] = useState<Method>("transfer");
  const [ref, setRef] = useState("");
  const [amts, setAmts] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  if (!mayWork(sal.seat)) {
    return <Page title={say("rc.title")}><p className={s.muted}>
      {say("na.body")}</p></Page>;
  }
  const open = cust === "" ? [] : openOf(w, cust);
  const save = (): void => {
    const allocs: Alloc[] = [];
    for (const i of open) {
      const t = (amts[i.id] ?? "").trim();
      if (t === "") continue;
      const n = tryAmt(t);
      if (n === null) { setErr(say("rc.errAmount")); return; }
      allocs.push({ invoiceId: i.id, amount: n });
    }
    const why = whyNotAllocs(w, allocs);
    if (why !== null) { setErr(say(WHY[why]!)); return; }
    if (ref.trim().length < 3) { setErr(say("rc.errRef")); return; }
    const lock = sal.lockWhy(date);
    if (lock !== "") { setErr(lock); return; }
    const id = `rcpt-${sal.state.sales.next.receipt}`;
    sal.act({ type: "sal-rcpt-add", date, method, reference: ref, allocs,
      by: sal.me, on: sal.today });
    toast.show(say("rc.added"), () => sal.act({ type: "sal-rcpt-undo", id,
      by: sal.me, date: sal.today, on: sal.today }));
    navigate("sales", "receipts", id);
  };
  return (
    <Page title={say("rc.addTitle")}>
      <Tabs at="receipts" say={say} />
      <Back say={say} k="form.back" rest={["receipts"]} />
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        save(); }}>
        <label className={s.field}>{say("doc.customer")}
          <select value={cust} onChange={(e) => { setCust(e.target.value);
            setAmts({}); }}>
            <option value="">{say("doc.pick")}</option>
            {w.customers.filter((c) => openOf(w, c.id).length > 0)
              .map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></label>
        {cust !== "" && open.length === 0 && <p className={s.muted}>
          {say("cus.noneOpen")}</p>}
        {open.map((i) => (
          <div key={i.id} className={s.lineBox}>
            <span><strong>{i.number}</strong> {say("inv.dueOn",
              { day: sal.day(i.dueDate) })}</span>
            <span className={s.muted}>{say("rc.stillOwed")} <Amt n={i.owed} />
            </span>
            <AmountInput label={say("rc.amountFor", { no: i.number })}
              value={amts[i.id] ?? ""}
              onChange={(v) => setAmts({ ...amts, [i.id]: v })} />
          </div>))}
        <div className={s.grid2}>
          <label className={s.field}>{say("rc.date")}
            <input type="date" value={date}
              onChange={(e) => setDate(e.target.value)} /></label>
          <label className={s.field}>{say("rc.method")}
            <select value={method} onChange={(e) =>
              setMethod(e.target.value as Method)}>
              {METHODS.map((m) => <option key={m} value={m}>
                {say(`m.${m}`)}</option>)}
            </select></label>
        </div>
        <label className={s.field}>{say("rc.reference")}
          <input value={ref} dir="ltr" onChange={(e) =>
            setRef(e.target.value)} /></label>
        <p className={s.muted}>{say("rc.refNote")}</p>
        <Err text={err} />
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("rc.record")}</button></div>
      </form>
    </Page>
  );
}

/** `#/sales/receipts/<id>`: one receipt, what it paid, the statement. */
export function ReceiptPage(p: { sal: Sales; id: string }) {
  const { sal } = p;
  const { say, w, match } = sal;
  const toast = useToast();
  const r = receiptOf(w, p.id);
  if (r === undefined) {
    return <Page title={say("rc.title")}><Tabs at="receipts" say={say} />
      <p className={s.muted}>{say("rc.gone")}</p></Page>;
  }
  const ok = confirmed(match, r.id);
  const mine = sal.state.sales.receipts.some((x) => x.id === r.id) &&
    r.by === sal.me && mayWork(sal.seat);
  // A reversal is dated today, so today's month must be open.
  const lock = sal.lockWhy(sal.today);
  return (
    <Page title={say("rc.heading", { no: r.ref })}>
      <Tabs at="receipts" say={say} />
      <Back say={say} k="form.back" rest={["receipts"]} />
      <div className={s.actions}><Status state={ok ? "paid" : "waiting"}
        word={say(ok ? "rc.onStmt" : "rc.notOnStmt")} /></div>
      <ul className={s.where}>
        <li><strong>{say("rc.date")}</strong>{sal.day(r.date)}</li>
        <li><strong>{say("rc.method")}</strong>{say(`m.${r.method}`)}</li>
        <li><strong>{say("rc.reference")}</strong>{r.reference}</li>
        <li><strong>{say("doc.by")}</strong>{sal.who(r.by)}</li>
        <li><strong>{say("rc.total")}</strong><Amt n={receiptTotal(r)} /></li>
      </ul>
      <ul className={s.rows}>
        {r.allocs.map((a) => {
          const i = invoiceOf(w, a.invoiceId);
          return (
            <li key={a.invoiceId} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("sales", "invoices", a.invoiceId)}>
                  <strong>{i?.number ?? a.invoiceId}</strong></a>
                <span>{customerOf(w, i?.customerId ?? "")?.name ?? ""}</span>
              </div>
              <div className={s.rowSide}><Amt n={a.amount} /></div>
            </li>);
        })}
      </ul>
      {r.reversal !== null && <p className={s.muted}>{say("rc.reversedNote",
        { day: sal.day(r.reversal.date), who: sal.who(r.reversal.by) })}</p>}
      {mine && r.reversal === null && (lock !== "" ? <p className={s.muted}>
        {lock}</p> : <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => { sal.act({ type: "sal-rcpt-undo", id: r.id,
              by: sal.me, date: sal.today, on: sal.today });
            toast.show(say("rc.undone")); navigate("sales", "receipts"); }}>
            {say("rc.takeBack")}</button>
        </div>)}
    </Page>
  );
}
