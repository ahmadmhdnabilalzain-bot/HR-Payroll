import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import type { Cell } from "../lib/csv";
import { ReportPage } from "../ui/templates";
import { statementOf } from "./aging";
import { Page, Tabs } from "./Bits";
import { balanceExplain } from "./explain";
import type { Sales } from "./useSales";
import { customerOf } from "./world";
import s from "./sales.module.css";

const f = (n: number): Cell => ({ fils: fils(BigInt(n)) });

/**
 * `#/sales/customers/<id>/statement`: the customer's statement as at
 * the demo's date: invoices, credit notes and receipts with the running
 * balance, on screen and as a PDF on the letterhead (and a CSV).
 */
export function CustomerStatement(p: { sal: Sales; id: string }) {
  const { sal } = p;
  const { say, w, today } = sal;
  const c = customerOf(w, p.id);
  if (c === undefined) {
    return <Page title={say("cus.title")}><Tabs at="customers" say={say} />
      <p className={s.muted}>{say("cus.gone")}</p></Page>;
  }
  const name = sal.lang === "ar" && c.nameAr !== "" ? c.nameAr : c.name;
  const rows = statementOf(w, c.id, today);
  const charged = rows.reduce((a, r) => a + r.charged, 0);
  const received = rows.reduce((a, r) => a + r.received, 0);
  const upTo = (k: number) => rows.slice(0, k + 1);
  const explain = (row: number, col: number) => {
    if (col !== 4) return undefined;
    const part = row >= rows.length ? rows : upTo(row);
    return balanceExplain(`${c.id}:${row}`, name,
      part.reduce((a, r) => a + r.charged, 0),
      part.reduce((a, r) => a + r.received, 0), today, say);
  };
  return (
    <ReportPage id="sales-stmt-title"
      title={say("st.title", { name })}
      period={say("st.asOf", { day: sal.day(today) })}
      columns={[{ label: say("st.date") }, { label: say("st.doc") },
        { label: say("st.charged"), end: true, money: true },
        { label: say("st.received"), end: true, money: true },
        { label: say("st.balance"), end: true, money: true }]}
      rows={rows.map((r) => [sal.day(r.date),
        `${say(`st.k.${r.kind}`)} ${r.doc}`,
        r.charged === 0 ? "-" : f(r.charged),
        r.received === 0 ? "-" : f(r.received), f(r.balance)])}
      total={[say("st.total"), "", f(charged), f(received),
        f(charged - received)]}
      explain={explain}
      note={rows.length === 0 ? say("st.none") : say("st.note")}
      csvName={`customer-statement-${c.id}.csv`}
      crumbs={[{ label: say("cus.title"), href: hrefOf("sales",
        "customers") }, { label: name, href: hrefOf("sales", "customers",
        c.id) }]}
      rowHref={(k) => {
        const r = rows[k];
        return r === undefined ? undefined : hrefOf("sales",
          r.kind === "invoice" || r.kind === "credit" ? "invoices"
            : "receipts", r.id);
      }} />
  );
}
