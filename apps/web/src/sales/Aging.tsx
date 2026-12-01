import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import type { Cell } from "../lib/csv";
import { Money } from "../ui/Money";
import { ReportPage } from "../ui/templates";
import {
  agedRows,
  agedTotals,
  BUCKETS,
  REGISTER_CUSTOMER,
  type Bucket,
} from "./aging";
import { agedExplain } from "./explain";
import type { Sales } from "./useSales";
import type { WordKey } from "./words";
import { customerOf } from "./world";

const f = (n: number): Cell => ({ fils: fils(BigInt(n)) });

const LABEL: Record<Bucket, WordKey> = { current: "ag.current",
  d30: "ag.d30", d60: "ag.d60", d90: "ag.d90", over90: "ag.over90" };

/**
 * `#/sales/aging`: what each customer owes as at the demo's date, by how
 * long it is past its due date. On screen, as a PDF on the letterhead
 * and as a CSV; every figure opens the invoices that make it up. The
 * total agrees with account 1310 for what the ledger has posted (the
 * opening history before the ledger's window is listed too).
 */
export function Aging(p: { sal: Sales }) {
  const { sal } = p;
  const { say, w, today } = sal;
  const rows = agedRows(w, today);
  const tot = agedTotals(rows);
  const name = (id: string): string => {
    if (id === REGISTER_CUSTOMER) return say("ag.register");
    const c = customerOf(w, id);
    return c === undefined ? "" : sal.lang === "ar" && c.nameAr !== ""
      ? c.nameAr : c.name;
  };
  const explain = (row: number, col: number) => {
    if (col === 0) return undefined;
    const r = rows[row];
    const items = (r === undefined ? rows.flatMap((x) => x.items)
      : r.items).filter((x) => col === 6 || x.bucket === BUCKETS[col - 1]);
    const label = col === 6 ? say("ag.total") : say(LABEL[BUCKETS[col - 1]!]);
    return agedExplain(`${r?.customerId ?? "all"}:${col}`,
      r === undefined ? say("ag.all") : name(r.customerId), label, items,
      today, say);
  };
  return (
    <ReportPage id="sales-aging-title" title={say("ag.title")}
      period={say("st.asOf", { day: sal.day(today) })}
      figure={{ label: say("ag.figure"), value: <Money
        value={fils(BigInt(tot.total))} size="hero" tween={false} />,
      explanation: explain(rows.length, 6) }}
      columns={[{ label: say("ag.customer") },
        ...BUCKETS.map((k) => ({ label: say(LABEL[k]), end: true,
          money: true })), { label: say("ag.total"), end: true,
          money: true }]}
      rows={rows.map((r) => [name(r.customerId),
        ...BUCKETS.map((k) => f(r.by[k])), f(r.total)])}
      total={[say("ag.total"), ...BUCKETS.map((k) => f(tot.by[k])),
        f(tot.total)]}
      explain={explain}
      note={rows.length === 0 ? say("ag.none") : say("ag.note")}
      csvName="aged-receivables.csv"
      crumbs={[{ label: say("ov.title"), href: hrefOf("sales") }]}
      rowHref={(k) => {
        const r = rows[k];
        return r === undefined || r.customerId === REGISTER_CUSTOMER
          ? undefined : hrefOf("sales", "customers", r.customerId,
            "statement");
      }} />
  );
}
