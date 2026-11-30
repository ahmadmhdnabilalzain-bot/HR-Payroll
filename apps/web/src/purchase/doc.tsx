import type { ReactNode } from "react";
import { Paper } from "../ui/templates/Paper";
import type { Pur } from "./usePur";
import d from "./purchase-doc.module.css";

/**
 * A purchase document (requisition, order, receipt, bill) as a sheet
 * of paper: the company, the reference and date, the document name,
 * then facts, the lines and the totals. The one look for all four.
 */
export function DocSheet(p: { pur: Pur; label: string; title: string;
  reference: string; date?: string; stamp?: string;
  children: ReactNode }) {
  const company = p.pur.data.companyName.en;
  return (
    <Paper doc company={company} title={p.title} label={p.label}
      reference={p.reference}
      {...(p.date === undefined ? {} : { date: p.date })}
      {...(p.stamp === undefined ? {} : { stamp: p.stamp })}>
      {p.children}
    </Paper>
  );
}

/** Label above value, two or three columns; one column on a phone. */
export function Facts(p: { items: [string, ReactNode][] }) {
  return (
    <dl className={d["facts"]}>
      {p.items.map(([k, v], i) => (
        <div key={`${k}${i}`}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Totals, end-aligned under the last (money) column of the lines. */
export function Totals(p: { rows: { label: string; value: ReactNode;
  strong?: boolean; extra?: ReactNode }[] }) {
  return (
    <dl className={d["totals"]}>
      {p.rows.map((r) => (
        <div key={r.label} data-strong={r.strong === true || undefined}>
          <dt>{r.label}</dt>
          <dd>{r.value}{r.extra}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A heading inside the sheet (17/600). */
export function SheetHead(p: { children: ReactNode }) {
  return <h3 className={d["head"]}>{p.children}</h3>;
}
