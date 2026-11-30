import { hrefOf } from "../demo/route";
import { DownloadPdf } from "../pdf";
import { Amt, Back, Page, Status, Tabs } from "./Bits";
import { DocTotals } from "./DocTotals";
import { InvoiceActs } from "./InvoiceActs";
import { invoicePdf } from "./invoicePdf";
import { SEEDED_IDS } from "./seed";
import type { Sales } from "./useSales";
import { customerOf, invoiceOf, quoteOf } from "./world";
import { custName } from "./util";
import s from "./sales.module.css";

/** `#/sales/invoices/<id>`: one invoice, where it stands, what is next. */
export function InvoicePage(p: { sal: Sales; id: string }) {
  const { sal } = p;
  const { say, w } = sal;
  const inv = invoiceOf(w, p.id);
  if (inv === undefined) {
    return <Page title={say("inv.title")}><Tabs at="invoices" say={say} />
      <p className={s.muted}>{say("inv.gone")}</p></Page>;
  }
  const c = customerOf(w, inv.customerId);
  const q = inv.quoteId === null ? undefined : quoteOf(w, inv.quoteId);
  const no = inv.number === "" ? say("inv.noNumber") : inv.number;
  const booked = inv.state === "issued";
  return (
    <Page title={say("inv.heading", { no })}>
      <Tabs at="invoices" say={say} />
      <Back say={say} k="form.back" rest={["invoices"]} />
      <div className={s.actions}>
        <Status state={inv.shown} word={say(`is.${inv.shown}`)} />
        <DownloadPdf label={say("pdf.button")}
          filename={`sales-invoice-${inv.number || inv.id}.pdf`}
          doc={() => invoicePdf(inv, c, say, sal.lang, sal.day)} />
      </div>
      <ul className={s.where}>
        <li><strong>{say("doc.customer")}</strong>{c === undefined ? "-"
          : <a href={hrefOf("sales", "customers", c.id)}>
            {custName(sal.lang, c)}</a>}</li>
        <li><strong>{say("doc.date")}</strong>{sal.day(inv.date)}</li>
        <li><strong>{say("inv.due")}</strong>{say("inv.dueTerms", {
          day: sal.day(inv.dueDate), n: inv.terms })}</li>
        <li><strong>{say("doc.by")}</strong>{sal.who(inv.by)}</li>
        {inv.signedBy !== null && <li><strong>{say("inv.signedBy")}</strong>
          {sal.who(inv.signedBy)}, {sal.day(inv.signedOn)}</li>}
        {q !== undefined && <li><strong>{say("inv.fromQuote")}</strong>
          <a href={hrefOf("sales", "quotes", q.id)}>{q.number}</a></li>}
        {inv.dupReason !== "" && <li><strong>{say("inv.dupReason")}</strong>
          {inv.dupReason}</li>}
        {inv.void !== null && <li><strong>{say("inv.voidReason")}</strong>
          {inv.void.creditNo === "" ? inv.void.reason : say("inv.credited",
            { cn: inv.void.creditNo, day: sal.day(inv.void.date),
              why: inv.void.reason })}</li>}
      </ul>
      <DocTotals sal={sal} id={inv.id} subject={no} lines={inv.lines}
        date={inv.date} />
      {booked && <ul className={s.where}>
        <li><strong>{say("inv.received")}</strong><Amt n={inv.received} />
        </li>
        <li><strong>{say("inv.owed")}</strong><Amt n={inv.owed} /></li>
      </ul>}
      <p className={s.honest}>{say(!booked ? "inv.notBooked"
        : SEEDED_IDS.has(inv.id) ? "inv.opening" : inv.void === null
          ? "inv.booked" : "inv.bookedCredited")}</p>
      <InvoiceActs sal={sal} inv={inv} />
    </Page>
  );
}
