import type { ReactNode } from "react";
import { Explainable, type Explanation } from "../components/explain";
import { Card, SectionHeader } from "../ui/kit";
import { deskHref, span } from "./bits";
import { pct } from "./report-data";
import { why, type Why } from "./report-explain";
import type { Desk } from "./useDesk";
import { ticketOf } from "./world";
import h from "./helpdesk.module.css";
import s from "./reports.module.css";

/** What a report builds: the page body and the table for the files. */
export interface Table { title: string; columns: string[];
  rows: (string | number)[][] }
export interface Built { tables: Table[]; body: ReactNode;
  empty: boolean }

/** "3 of 4": the plain denominator. */
export const ofText = (desk: Desk, n: number, d: number): string =>
  desk.say("rep.of", { n, d });

/** "75% (3 of 4)", or a dash when there is nothing to measure. */
export function shareText(desk: Desk, n: number, d: number): string {
  const p = pct(n, d);
  return p === null ? "-" : desk.say("rep.share", { pct: p, n, d });
}

/** Which of the counted tickets met the limit and which did not. */
export function splitText(desk: Desk, all: string[], met: string[]):
  string {
  const ref = (id: string): string => ticketOf(desk.w, id)?.ref ?? id;
  const join = (xs: string[]): string => xs.length === 0 ? "-"
    : xs.map(ref).join(", ");
  return desk.say("rep.ex.split", { met: join(met),
    not: join(all.filter((x) => !met.includes(x))) });
}

export const minText = (desk: Desk, m: number | null): string =>
  m === null ? "-" : span(desk, m);

/** A figure that opens its working. */
export function Fig(p: { desk: Desk; why: Why; text?: string }) {
  const { desk } = p;
  const ex: Explanation | undefined = why(desk, p.why);
  return <Explainable explanation={ex}>
    {p.text ?? String(p.why.ids.length)}</Explainable>;
}

/** A plain bar: `n` out of `max`. */
export function Bar(p: { n: number; max: number }) {
  const w = p.max === 0 ? 0 : Math.round((p.n * 100) / p.max);
  return <div className={h.meter} aria-hidden="true">
    <span style={{ inlineSize: `${String(w)}%` }} /></div>;
}

/** A labelled bar row: name, bar, figure. */
export function BarRow(p: { label: string; n: number; max: number;
  fig: ReactNode }) {
  return <li className={s.barRow}><span>{p.label}</span>
    <Bar n={p.n} max={p.max} /><span className={s.barNum}>{p.fig}</span>
  </li>;
}

export function TicketLink(p: { desk: Desk; id: string }) {
  const t = ticketOf(p.desk.w, p.id);
  return <a className={s.link} href={deskHref("tickets", p.id)}>
    {t?.ref ?? p.id}</a>;
}

/** A table with its columns; the first column is text, the rest end. */
export function Grid(p: { title: string; head: string[];
  rows: ReactNode[][] }) {
  return (
    <Card as="section" ariaLabel={p.title} pad="md">
      <SectionHeader level={2} title={p.title} />
      <div className={h.scroll} role="region" tabIndex={0}
        aria-label={p.title}>
        <table className={h.table}>
          <thead><tr>{p.head.map((c, i) => (
            <th key={c} scope="col" className={i === 0 ? undefined : h.num}>
              {c}</th>))}</tr></thead>
          <tbody>{p.rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => (
              <td key={j} className={j === 0 ? undefined : h.num}>{c}</td>
            ))}</tr>))}</tbody>
        </table>
      </div>
    </Card>
  );
}
