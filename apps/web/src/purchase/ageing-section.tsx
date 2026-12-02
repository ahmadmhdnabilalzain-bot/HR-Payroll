import { Fragment, useMemo, useState, type ReactNode } from "react";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { Amt } from "./Bits";
import {
  explainAge, explainWaiting, oldestText, type AgeFigure,
} from "./ageing-explain";
import type { Seat } from "../payables/access";
import {
  AGE_BUCKETS, ageingOf, seesAgeing, type AgeBill, type AgeRow,
  type AgeSort,
} from "./ageing-rows";
import { ageColumns, waitingText } from "./perf-table";
import type { RepCtx } from "./report-ctx";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import r from "./purchase-rep.module.css";
import s from "../payables/payables.module.css";

/**
 * Supplier ageing, the second section of the Suppliers page: what is
 * owed to each supplier on the demo's day, by days past due. A row
 * opens in place to list its bills, each linked to Payables. Nothing at
 * all for a seat Payables refuses (`seesAgeing`).
 */
export function AgeingSection(p: { c: RepCtx; seat: Seat; sort: AgeSort;
  onSort: (s: AgeSort) => void }) {
  return seesAgeing(p.seat) ? <Shown {...p} /> : null;
}

function Shown(p: { c: RepCtx; sort: AgeSort;
  onSort: (s: AgeSort) => void }) {
  const { c, sort } = p;
  const [open, setOpen] = useState<string | null>(null);
  const a = useMemo(() => {
    try {
      return { ok: true as const, v: ageingOf(c, sort) };
    } catch {
      return { ok: false as const };
    }
  }, [c.pay, c.today, c.lang, sort]);
  const head = <SectionHeader title={c.say("age.title")} />;
  if (!a.ok) {
    return <Card as="section" container className={r.age}>{head}
      <p className={s.error} role="alert">{c.say("rep.error")}</p></Card>;
  }
  if (a.v === null) {
    return <Card as="section" container className={r.age}>{head}
      <Card variant="tinted" tone="info"><p>{c.say("age.off")}</p></Card>
    </Card>;
  }
  const g = a.v;
  const cols = ageColumns(c);
  const fig = (x: AgeRow, f: AgeFigure, body: ReactNode) =>
    <Explainable explanation={explainAge(c, x, f)}>{body}</Explainable>;
  const cells = (x: AgeRow) => <>
    {AGE_BUCKETS.map((b) => <td key={b} className={s.num}>
      {fig(x, b, <Amt n={x.by[b]} />)}</td>)}
    <td className={s.num}>{fig(x, "total", <Amt n={x.total} />)}</td>
    <td className={s.num}>{fig(x, "oldest", oldestText(c, x))}</td>
  </>;
  const wait = waitingText(c, g);
  return (
    <Card as="section" container className={r.age}
      ariaLabel={c.say("age.title")}>
      {head}
      <p className={s.muted}>
        {c.say("age.note", { date: c.day(c.today) })}</p>
      <div className={r.bar}>
        <label>{c.say("age.f.sort")}
          <select value={sort} onChange={(e) =>
            p.onSort(e.target.value as AgeSort)}>
            <option value="total">{c.say("age.f.byTotal")}</option>
            <option value="oldest">{c.say("age.f.byOldest")}</option>
          </select></label>
      </div>
      {g.rows.length === 0
        ? <Card variant="tinted" tone="info"><p>{c.say("age.empty")}</p>
        </Card>
        : <div className={s.scroll}><table className={s.table}>
          <thead><tr>{cols.map((x) => <th key={x.label}
            className={x.end === true ? s.num : undefined}>{x.label}</th>)}
          </tr></thead>
          <tbody>{g.rows.map((x) => (
            <Fragment key={x.supplierId}>
              <tr>
                <td><button type="button"
                  className={`${b.btn} ${b.quiet} ${r.open}`}
                  aria-expanded={open === x.supplierId}
                  onClick={() => setOpen(open === x.supplierId ? null
                    : x.supplierId)}>{x.name}</button></td>
                {cells(x)}
              </tr>
              {open === x.supplierId && <tr className={r.drill}>
                <td colSpan={cols.length}><Drill c={c} x={x} /></td></tr>}
            </Fragment>))}
          </tbody>
          <tfoot><tr className={r.ageTotal}>
            <th scope="row">{g.totals.name}</th>{cells(g.totals)}
          </tr></tfoot></table></div>}
      {wait !== null && <p className={s.muted}>
        <Explainable explanation={explainWaiting(c, g.waiting)}>
          {wait}</Explainable></p>}
    </Card>
  );
}

function lateWords(c: RepCtx, x: AgeBill): string {
  if (x.daysLate === null || x.daysLate <= 0) return c.say("age.d.notLate");
  return x.daysLate === 1 ? c.say("age.d.lateOne")
    : c.say("age.d.late", { n: x.daysLate });
}

function Drill(p: { c: RepCtx; x: AgeRow }) {
  const { c, x } = p;
  return (
    <div className={s.form}>
      <SectionHeader level={3} title={c.say("age.d.bills",
        { name: x.name })} />
      <ul>{x.bills.map((b) => <li key={b.bill.id}>
        <a href={hrefOf("payables", "bills", b.bill.id)}>
          {b.bill.number || b.bill.id}</a>{" "}
        {b.daysLate === null ? c.say("age.d.noDue")
          : c.say("age.d.due", { date: c.day(b.bill.dueDate) })}{" "}
        <span className={b.daysLate !== null && b.daysLate > 0
          ? r.late : undefined}>{lateWords(c, b)}</span>{" "}
        <Amt n={b.owed} /></li>)}</ul>
    </div>
  );
}
