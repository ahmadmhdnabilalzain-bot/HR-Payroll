import { hrefOf } from "../demo/route";
import type { ViewProps } from "../kernel/ui";
import { Aging } from "./Aging";
import { Page, Tabs } from "./Bits";
import { CustomerForm, CustomerList } from "./Customers";
import { CustomerPage } from "./CustomerPage";
import { CustomerStatement } from "./CustomerStatement";
import { InvoiceList } from "./Invoices";
import { InvoiceForm } from "./InvoiceForm";
import { InvoicePage } from "./InvoicePage";
import { QuoteForm } from "./QuoteForm";
import { QuoteList, QuotePage } from "./Quotes";
import { ReceiptForm, ReceiptList, ReceiptPage } from "./Receipts";
import { StatementCheck } from "./StatementCheck";
import { useSales, type Sales } from "./useSales";
import { waitingCredits, waitingFor } from "./work";
import s from "./sales.module.css";

function Overview(p: { sal: Sales }) {
  const { sal } = p;
  const { say, w, match } = sal;
  const mine = [...waitingFor(sal.state, sal.me),
    ...waitingCredits(sal.state, sal.me)];
  const open = w.invoices.filter((x) => x.owed > 0).length;
  const tiles: [string, number, string[], string][] = [
    [say("ov.customers"), w.customers.length, ["customers"],
      say("ov.customersNote")],
    [say("ov.quotes"), w.quotes.filter((q) => q.state === "sent").length,
      ["quotes"], say("ov.quotesNote")],
    [say("ov.invoices"), mine.length, ["invoices"], say("ov.invoicesNote")],
    [say("ov.open"), open, ["aging"], say("ov.openNote")],
    [say("ov.notOn"), match.notOnStatement.length, ["receipts", "statement"],
      say("ov.notOnNote")],
  ];
  return (
    <Page title={say("ov.title")}>
      <Tabs at="" say={say} />
      <p className={s.muted}>{say("ov.intro")}</p>
      <ul className={s.tiles}>
        {tiles.map(([label, n, rest, note]) => (
          <li key={label} className={s.tile}>
            <a href={hrefOf("sales", ...rest)}>{label}</a>
            <span className={s.tileNum}>{n}</span>
            <span className={s.muted}>{note}</span>
          </li>))}
      </ul>
      <h2 className={s.h2}>{say("ov.steps")}</h2>
      <ol className={s.checks}>
        {(["ov.s1", "ov.s2", "ov.s3", "ov.s4", "ov.s5"] as const)
          .map((k) => <li key={k}>{say(k)}</li>)}
      </ol>
      <p className={s.honest}>{say("ov.honest")}</p>
    </Page>
  );
}

/** `#/sales/...`: the one view of the module; it guards the seat. */
export function SalesView(p: ViewProps) {
  const sal = useSales();
  const [a, b, c] = p.rest;
  if (!sal.allowed) {
    return <Page title={sal.say("na.title")}>
      <p className={s.muted}>{sal.say("na.body")}</p></Page>;
  }
  if (a === "customers") {
    if (b === "new") return <CustomerForm sal={sal} id="" />;
    if (b === undefined) return <CustomerList sal={sal} />;
    if (c === "edit") return <CustomerForm sal={sal} id={b} />;
    if (c === "statement") return <CustomerStatement sal={sal} id={b} />;
    return <CustomerPage sal={sal} id={b} />;
  }
  if (a === "quotes") {
    if (b === "new") return <QuoteForm sal={sal} id="" />;
    if (b === undefined) return <QuoteList sal={sal} />;
    return c === "edit" ? <QuoteForm sal={sal} id={b} />
      : <QuotePage sal={sal} id={b} />;
  }
  if (a === "invoices") {
    if (b === "new") return <InvoiceForm sal={sal} id="" />;
    if (b === undefined) return <InvoiceList sal={sal} />;
    return c === "edit" ? <InvoiceForm sal={sal} id={b} />
      : <InvoicePage sal={sal} id={b} />;
  }
  if (a === "receipts") {
    if (b === "new") return <ReceiptForm sal={sal} pre={c} />;
    if (b === "statement") return <StatementCheck sal={sal} />;
    return b === undefined ? <ReceiptList sal={sal} />
      : <ReceiptPage sal={sal} id={b} />;
  }
  if (a === "aging") return <Aging sal={sal} />;
  return <Overview sal={sal} />;
}
