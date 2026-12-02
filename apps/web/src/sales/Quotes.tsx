import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { useToast } from "../ui/Toast";
import { Amt, Back, Err, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import { DocTotals } from "./DocTotals";
import { reasonOk } from "./rules";
import type { Sales } from "./useSales";
import { totalsOf } from "./vat";
import { customerOf, invoiceOf, quoteOf } from "./world";
import s from "./sales.module.css";

/** `#/sales/quotes`: every quote and where it stands. */
export function QuoteList(p: { sal: Sales }) {
  const { sal } = p;
  const { say, w } = sal;
  return (
    <Page title={say("qt.title")}>
      <Tabs at="quotes" say={say} />
      <p className={s.muted}>{say("qt.intro")}</p>
      {mayWork(sal.seat) && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("sales", "quotes", "new")}>{say("qt.add")}</a></div>}
      <ul className={s.rows}>
        {w.quotes.map((q) => (
          <li key={q.id} className={s.row}>
            <div className={s.rowMain}>
              <a href={hrefOf("sales", "quotes", q.id)}>
                <strong>{q.number}</strong></a>
              <span>{customerOf(w, q.customerId)?.name ?? ""}</span>
              <span className={s.muted}>{sal.day(q.date)}</span>
            </div>
            <div className={s.rowSide}>
              <Status state={q.state} word={say(`qs.${q.state}`)} />
              <Amt n={totalsOf(q.lines, q.date).total} />
            </div>
          </li>))}
      </ul>
    </Page>
  );
}

/** `#/sales/quotes/<id>`: one quote, its answer, and its invoice. */
export function QuotePage(p: { sal: Sales; id: string }) {
  const { sal } = p;
  const { say, w } = sal;
  const toast = useToast();
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const q = quoteOf(w, p.id);
  if (q === undefined) {
    return <Page title={say("qt.title")}><Tabs at="quotes" say={say} />
      <p className={s.muted}>{say("qt.gone")}</p></Page>;
  }
  const mine = sal.state.sales.quotes.some((x) => x.id === q.id);
  const work = mayWork(sal.seat) && mine;
  const c = customerOf(w, q.customerId);
  const inv = q.invoiceId === null ? undefined : invoiceOf(w, q.invoiceId);
  const accept = (): void => {
    if (!reasonOk(note)) { setErr(say("qt.errNote")); return; }
    setErr("");
    sal.act({ type: "sal-quote-decide", id: q.id, verdict: "accept", note,
      by: sal.me, on: sal.today });
    toast.show(say("qt.accepted"));
  };
  const declineWith = (reason: string): void => {
    sal.act({ type: "sal-quote-decide", id: q.id, verdict: "decline",
      reason, by: sal.me, on: sal.today });
    toast.show(say("qt.declined"));
  };
  const convert = (): void => {
    const id = `inv-${sal.state.sales.next.invoice}`;
    sal.act({ type: "sal-quote-convert", id: q.id, by: sal.me,
      on: sal.today });
    toast.show(say("qt.converted"));
    navigate("sales", "invoices", id);
  };
  return (
    <Page title={say("qt.heading", { no: q.number })}>
      <Tabs at="quotes" say={say} />
      <Back say={say} k="form.back" rest={["quotes"]} />
      <div className={s.actions}>
        <Status state={q.state} word={say(`qs.${q.state}`)} /></div>
      <ul className={s.where}>
        <li><strong>{say("doc.customer")}</strong>{c === undefined ? "-"
          : <a href={hrefOf("sales", "customers", c.id)}>{c.name}</a>}</li>
        <li><strong>{say("doc.date")}</strong>{sal.day(q.date)}</li>
        <li><strong>{say("doc.by")}</strong>{sal.who(q.by)}</li>
        {q.decidedBy !== null && <li><strong>{say("qt.answer")}</strong>
          {say("qt.recordedBy", { who: sal.who(q.decidedBy),
            day: sal.day(q.decidedOn) })}: {q.note}</li>}
        {inv !== undefined && <li><strong>{say("qt.invoice")}</strong>
          <a href={hrefOf("sales", "invoices", inv.id)}>{inv.number === ""
            ? say("inv.noNumber") : inv.number}</a></li>}
      </ul>
      <DocTotals sal={sal} id={q.id} subject={q.number} lines={q.lines}
        date={q.date} />
      {!mine && <p className={s.muted}>{say("qt.seeded")}</p>}
      {work && q.state === "draft" && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => { sal.act({ type: "sal-quote-send", id: q.id,
              by: sal.me, on: sal.today }); toast.show(say("qt.sent")); }}>
            {say("qt.markSent")}</button>
          {q.by === sal.me && <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("sales", "quotes", q.id, "edit")}>
            {say("act.edit")}</a>}
        </div>)}
      {work && q.state === "sent" && (
        <div className={s.form}>
          <label className={s.field}>{say("qt.noteLabel")}
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <Err text={err} />
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={accept}>{say("qt.accept")}</button>
            <DeclineControl label={say("qt.decline")}
              className={`${b.btn} ${b.secondary}`}
              title={say("qt.declineTitle")}
              submitLabel={say("qt.declineSubmit")}
              onDecline={declineWith} />
          </div>
        </div>)}
      {work && q.state === "accepted" && q.invoiceId === null && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={convert}>{say("qt.convert")}</button></div>)}
    </Page>
  );
}
