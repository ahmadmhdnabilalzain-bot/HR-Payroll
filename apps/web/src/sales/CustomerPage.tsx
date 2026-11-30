import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Amt, Back, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import type { Sales } from "./useSales";
import { fmtTrn, custName } from "./util";
import { customerOf, openOf, receiptTotal } from "./world";
import s from "./sales.module.css";

/** `#/sales/customers/<id>`: one customer, open invoices and history. */
export function CustomerPage(p: { sal: Sales; id: string }) {
  const { sal } = p;
  const { say, w } = sal;
  const c = customerOf(w, p.id);
  if (c === undefined) {
    return <Page title={say("cus.title")}><Tabs at="customers" say={say} />
      <p className={s.muted}>{say("cus.gone")}</p></Page>;
  }
  const open = openOf(w, c.id);
  const invs = w.invoices.filter((i) => i.customerId === c.id);
  const ids = new Set(invs.map((i) => i.id));
  const quotes = w.quotes.filter((q) => q.customerId === c.id);
  const rcpts = w.receipts.filter((r) => r.allocs.some((x) =>
    ids.has(x.invoiceId)));
  const work = mayWork(sal.seat);
  return (
    <Page title={custName(sal.lang, c)}>
      <Tabs at="customers" say={say} />
      <Back say={say} k="form.back" rest={["customers"]} />
      <ul className={s.where}>
        {c.nameAr !== "" && <li><strong>{say("cus.nameAr")}</strong>
          {c.nameAr}</li>}
        <li><strong>{say("cus.trn")}</strong>
          {c.trn === "" ? say("cus.noTrn") : fmtTrn(c.trn)}</li>
        <li><strong>{say("cus.termsLabel")}</strong>
          {say("cus.terms", { n: c.terms })}</li>
        <li><strong>{say("cus.contact")}</strong>{c.contact || "-"}</li>
      </ul>
      <div className={s.actions}>
        <a className={`${b.btn} ${b.secondary}`} href={hrefOf("sales",
          "customers", c.id, "statement")}>{say("cus.statement")}</a>
        {work && <a className={`${b.btn} ${b.quiet}`} href={hrefOf("sales",
          "customers", c.id, "edit")}>{say("cus.edit")}</a>}
        {work && open.length > 0 && <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("sales", "receipts", "new", c.id)}>
          {say("rc.add")}</a>}
      </div>
      <h2 className={s.h2}>{say("cus.open")}</h2>
      {open.length === 0 && <p className={s.muted}>{say("cus.noneOpen")}</p>}
      <ul className={s.rows}>
        {open.map((i) => (
          <li key={i.id} className={s.row}>
            <div className={s.rowMain}>
              <a href={hrefOf("sales", "invoices", i.id)}>
                <strong>{i.number}</strong></a>
              <span className={s.muted}>{say("inv.dueOn",
                { day: sal.day(i.dueDate) })}</span>
            </div>
            <div className={s.rowSide}>
              <Status state={i.shown} word={say(`is.${i.shown}`)} />
              <Amt n={i.owed} />
            </div>
          </li>))}
      </ul>
      <h2 className={s.h2}>{say("cus.history")}</h2>
      <ul className={s.rows}>
        {quotes.map((q) => (
          <li key={q.id} className={s.row}>
            <div className={s.rowMain}>
              <a href={hrefOf("sales", "quotes", q.id)}>
                <strong>{say("cus.hQuote", { no: q.number })}</strong></a>
              <span className={s.muted}>{sal.day(q.date)}</span>
            </div>
            <div className={s.rowSide}>
              <Status state={q.state} word={say(`qs.${q.state}`)} /></div>
          </li>))}
        {invs.map((i) => (
          <li key={i.id} className={s.row}>
            <div className={s.rowMain}>
              <a href={hrefOf("sales", "invoices", i.id)}>
                <strong>{say("cus.hInvoice", { no: i.number === ""
                  ? say("inv.noNumber") : i.number })}</strong></a>
              <span className={s.muted}>{sal.day(i.date)}</span>
            </div>
            <div className={s.rowSide}>
              <Status state={i.shown} word={say(`is.${i.shown}`)} />
              <Amt n={i.total} /></div>
          </li>))}
        {rcpts.map((r) => (
          <li key={r.id} className={s.row}>
            <div className={s.rowMain}>
              <a href={hrefOf("sales", "receipts", r.id)}>
                <strong>{say("cus.hReceipt", { no: r.ref })}</strong></a>
              <span className={s.muted}>{sal.day(r.date)}</span>
            </div>
            <div className={s.rowSide}><Amt n={receiptTotal(r)} /></div>
          </li>))}
      </ul>
    </Page>
  );
}
