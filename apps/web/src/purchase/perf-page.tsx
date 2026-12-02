import { Fragment, useMemo, useState, type ReactNode } from "react";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { DownloadPdf } from "../pdf";
import { DownloadData } from "../ui/DownloadData";
import { Money } from "../ui/Money";
import { Amt, Page, Tabs } from "./Bits";
import { AgeingSection } from "./ageing-section";
import type { AgeSort } from "./ageing-rows";
import {
  explainPerf, onTimeText, varianceText, type PerfFigure,
} from "./perf-explain";
import { perfRows, sortPerf, type PerfRow, type PerfSort } from
  "./perf-rows";
import { ageingPart, perfColumns, perfDoc } from "./perf-table";
import { ctxOf, money, qtyText, type RepCtx } from "./report-ctx";
import type { Pur } from "./usePur";
import { Empty } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import r from "./purchase-rep.module.css";
import s from "../payables/payables.module.css";

/**
 * `#/purchase/performance`: per supplier, how deliveries kept the
 * promised date and how bills compare with the order price. A row
 * opens in place to list its orders, deliveries and bill lines.
 */
export function Performance(p: { pur: Pur }) {
  const c = ctxOf(p.pur);
  const [sort, setSort] = useState<PerfSort>("name");
  const [open, setOpen] = useState<string | null>(null);
  const [age, setAge] = useState<AgeSort>("total");
  const base = useMemo(() => {
    try {
      return perfRows(c, "name");
    } catch {
      return null;
    }
  }, [c.p, c.pay, c.today, c.lang]);
  const title = c.say("rep.perf.title");
  if (base === null) {
    return <Page title={title}><Tabs at="performance" say={c.say} />
      <p className={s.error} role="alert">{c.say("rep.error")}</p></Page>;
  }
  const rows = sortPerf(base, sort);
  const cols = perfColumns(c);
  const doc = () => perfDoc(c, rows, ageingPart(c, p.pur.seat, age));
  const fig = (x: PerfRow, f: PerfFigure, body: ReactNode) =>
    <Explainable explanation={explainPerf(c, x, f)}>{body}</Explainable>;
  return (
    <Page title={title}>
      <Tabs at="performance" say={c.say} />
      <p className={s.muted}>
        {c.say("rep.asOf", { date: c.day(c.today) })}</p>
      <p className={s.muted}>{c.say("rep.perf.note")}</p>
      <Card variant="flat" pad="sm" container className={r.bar}>
        <label>{c.say("rep.f.sortPerf")}
          <select value={sort} onChange={(e) =>
            setSort(e.target.value as PerfSort)}>
            <option value="name">{c.say("rep.f.byName")}</option>
            <option value="onTime">{c.say("rep.f.byOnTime")}</option>
            <option value="variance">{c.say("rep.f.byVariance")}</option>
          </select></label>
        <DownloadPdf doc={doc} />
        <DownloadData source={doc} filename={c.say("rep.perf.file")} />
      </Card>
      <Card pad="sm" container>
      {rows.length === 0
        ? <Empty compact title={c.say("rep.perf.empty")} />
        : <div className={s.scroll}><table className={s.table}>
          <thead><tr>{cols.map((x) => <th key={x.label}
            className={x.end === true ? s.num : undefined}>{x.label}</th>)}
          </tr></thead>
          <tbody>{rows.map((x) => (
            <Fragment key={x.supplierId}>
              <tr>
                <td><button type="button" className={r.open}
                  aria-expanded={open === x.supplierId}
                  onClick={() => setOpen(open === x.supplierId ? null
                    : x.supplierId)}>{x.name}</button></td>
                <td className={s.num}>{fig(x, "orders", x.orders.length)}</td>
                <td>{fig(x, "onTime", onTimeText(c, x))}</td>
                <td className={s.num}>{fig(x, "variance",
                  varianceText(c, x))}</td>
                <td className={s.num}>{fig(x, "variance",
                  <Money value={money(x.perf.priceVarianceFils)} size="sm"
                    signed tween={false} />)}</td>
                <td className={s.num}>{fig(x, "spend",
                  <Amt n={x.spend} />)}</td>
                <td className={s.num}>{fig(x, "open", x.open.length)}</td>
              </tr>
              {open === x.supplierId && <tr className={r.drill}>
                <td colSpan={cols.length}><Drill c={c} x={x} /></td></tr>}
            </Fragment>))}
          </tbody></table></div>}
      </Card>
      <AgeingSection c={c} seat={p.pur.seat} sort={age} onSort={setAge} />
      <Card variant="flat" informational>
        <p>{c.say("rep.perf.honest")}</p>
      </Card>
    </Page>
  );
}

function Drill(p: { c: RepCtx; x: PerfRow }) {
  const { c, x } = p;
  const del = new Map(x.deliveries.map((d) => [d.order.id, d]));
  return (
    <Card variant="flat" pad="sm" container>
    <div className={s.form}>
      <SectionHeader level={3} title={c.say("rep.d.orders",
        { name: x.name })} />
      <ul>{x.orders.map((o) => {
        const d = del.get(o.id);
        const said = d === undefined ? c.say("rep.d.notDue")
          : d.received === null ? c.say("rep.d.nothing")
            : c.say(d.late ? "rep.d.late" : "rep.d.inTime",
              { date: c.day(d.received) });
        return <li key={o.id}>
          <a href={hrefOf("purchase", "orders", o.id)}>{o.number}</a>{" "}
          {c.say("rep.d.promised", { date: c.day(o.terms.deliveryDate) })}
          {" "}<span className={d?.late === true ? r.late : undefined}>
            {said}</span></li>;
      })}</ul>
      <SectionHeader level={3} title={c.say("rep.d.bills")} />
      {x.prices.length === 0
        ? <p className={s.muted}>{c.say("rep.d.noBills")}</p>
        : <ul>{x.prices.map((b, i) => <li key={`${b.invoice}:${i}`}>
          <a href={hrefOf("purchase", "orders", b.order.id)}>
            {b.order.number}</a>{" "}
          {c.say("rep.d.billLine", { invoice: b.invoice, line: b.line,
            qty: qtyText(b.billedMilli) })}{" "}
          <Amt n={b.billedUnit} /> / <Amt n={b.orderUnit} /></li>)}</ul>}
    </div>
    </Card>
  );
}
