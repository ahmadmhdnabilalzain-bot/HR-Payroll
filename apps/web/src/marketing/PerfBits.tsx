import type { ReactNode } from "react";
import { Explainable, count, text, type ExplainStep,
  type ExplainValue, type Explanation } from "../components/explain";
import type { PerfAdapter, PerfItem } from "./adapters";
import { weekStarts } from "./adapters";
import { mktHref, type Mkt } from "./bits";
import type { Live } from "./perf-calc";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import p from "./marketing-performance.module.css";

export const adName = (m: Mkt, a: PerfAdapter): string =>
  m.lang === "ar" ? a.labelAr : a.label;
export const itemName = (m: Mkt, i: PerfItem): string =>
  m.lang === "ar" ? i.labelAr : i.label;
export const perfHref = (...rest: string[]): string =>
  mktHref("performance", ...rest);
export const num = (n: number): string => String(n);

/** The working behind one performance figure. */
export function explain(m: Mkt, live: readonly Live[], id: string,
  title: string, rule: WordKey, result: ExplainValue,
  steps: ExplainStep[], left: string[] = []): Explanation {
  const { say } = m;
  const wk = weekStarts(m.today);
  const cite = say("prf.ex.cite");
  return {
    id, title, subject: say("prf.ex.subject"),
    summary: say("prf.ex.summary"),
    result: { label: title, value: result },
    inputs: [{ label: say("prf.ex.weeks"), value: text(say(
      "prf.ex.weeksText", { from: m.day(wk[0] ?? m.today),
        to: m.day(wk.at(-1) ?? m.today) })), from: cite },
    ...live.map((l) => ({ label: adName(m, l.ad), value:
      text(say("prf.conn.on")), from: cite }))],
    rules: [{ text: say(rule), status: "convention", statusLabel: null,
      citation: cite }],
    steps, notComputed: [say("prf.ex.left"), ...left],
    scope: say("prf.ex.scope"),
  };
}

/** A total, worked adapter by adapter. */
export function sumExplain(m: Mkt, live: readonly Live[], id: string,
  title: string, metric: string): Explanation {
  const per = live.map((l) => ({ ad: l.ad, n: (l.r.series[metric] ?? [])
    .reduce((a, x) => a + x, 0) }));
  const t = per.reduce((a, x) => a + x.n, 0);
  return explain(m, live, id, title, "prf.ex.ruleSum", count(t, num(t)),
    [...per.map((x) => ({ text: adName(m, x.ad), value:
      count(x.n, num(x.n)), op: "add" as const })),
    { text: m.say("prf.ex.total"), value: count(t, num(t)),
      op: "total" as const }]);
}

/** A figure that could not be worked out, with the reason. */
export const undone = (m: Mkt, live: readonly Live[], id: string,
  title: string, rule: WordKey, why: string): Explanation =>
  explain(m, live, id, title, rule, text(m.say("core.notComputed")),
    [{ text: why }], [why]);

/** One figure with its drawer (or "Not computed" and the reason). */
export function Stat(q: { label: string; value: string | null;
  note?: string; why?: string; ex: Explanation | undefined }) {
  return (
    <li className={s.tile}>
      <span className={p.statLabel}>{q.label}</span>
      <span className={s.tileNum}>
        <Explainable explanation={q.ex}>
          {q.value ?? "-"}</Explainable></span>
      {q.value === null ? <span className={s.muted}>{q.why}</span>
        : q.note === undefined ? null
          : <span className={s.muted}>{q.note}</span>}
    </li>
  );
}

export interface Col { key: string; label: string; values: number[];
  fmt?: (n: number) => string }

/** The weekly series as a table with a small bar in the first column.
 * The table is the text alternative; the bars only decorate. */
export function SeriesTable(q: { m: Mkt; weeks: string[]; cols: Col[] }) {
  const { say } = q.m;
  const top = Math.max(1, ...(q.cols[0]?.values ?? [0]));
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <caption className={s.muted}>{say("prf.series.caption")}.{" "}
          {say("prf.series.alt")}</caption>
        <thead><tr>
          <th scope="col">{say("prf.series.week")}</th>
          {q.cols.map((c) => <th key={c.key} scope="col"
            className={s.num}>{c.label}</th>)}
        </tr></thead>
        <tbody>
          {q.weeks.map((w, i) => (
            <tr key={w}>
              <th scope="row">{q.m.day(w)}</th>
              {q.cols.map((c, k) => {
                const v = c.values[i] ?? 0;
                return (
                  <td key={c.key} className={s.num}>
                    {c.fmt === undefined ? num(v) : c.fmt(v)}
                    {k === 0 ? <span className={p.bar} aria-hidden="true">
                      <span className={p.barFill}
                        style={{ inlineSize: `${Math.round(v * 100 / top)}%` }}
                      /></span> : null}
                  </td>);
              })}
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}

/** A small ranked table of items. */
export function ItemsTable(q: { title: string; head: string[];
  rows: { key: string; cells: ReactNode[] }[] }) {
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <caption className={s.muted}>{q.title}</caption>
        <thead><tr>{q.head.map((h, i) => <th key={h} scope="col"
          className={i === 0 ? undefined : s.num}>{h}</th>)}</tr></thead>
        <tbody>{q.rows.map((r) => (
          <tr key={r.key}>{r.cells.map((c, i) => i === 0
            ? <th key={i} scope="row">{c}</th>
            : <td key={i} className={s.num}>{c}</td>)}</tr>))}</tbody>
      </table>
    </div>
  );
}
