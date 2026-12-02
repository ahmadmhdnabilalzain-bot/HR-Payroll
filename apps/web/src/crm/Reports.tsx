import { fils } from "@payroll/engine";
import { useMemo, useState, type ReactNode } from "react";
import { formatMonth } from "../i18n/format";
import type { Cell } from "../lib/csv";
import { Money } from "../ui/Money";
import { rowClick } from "../ui/rowClick";
import { CellView, ReportPage as Template } from "../ui/templates";
import { Page } from "./bits";
import { Card } from "../ui/kit";
import {
  buildReport,
  rateExplanation,
  REPORT_IDS,
  weightedExplanation,
  type Lx,
  type RepData,
  type RepSection,
  type ReportId,
} from "./reportData";
import { extraSections } from "./reportPdf";
import type { Crm } from "./useCrm";
import s from "./crm-reports.module.css";

/** What the pure builders need, from the screen's own hook. */
export function lxOf(crm: Crm): Lx {
  return {
    say: crm.say, label: crm.label, who: crm.who, day: crm.day,
    month: (ym) => formatMonth(ym, crm.lang),
    pct: (bp) => `${(bp / 100).toFixed(1)}%`,
  };
}

const isId = (x: string): x is ReportId =>
  (REPORT_IDS as readonly string[]).includes(x);

/** The five reports, each with the question it answers. */
export function ReportsHome(p: { crm: Crm }) {
  const { say } = p.crm;
  return (
    <Page title={say("rep.title")}>
      <p className={s.q}>{say("rep.lede")}</p>
      <ul className={s.list}>
        {REPORT_IDS.map((id) => (
          <li key={id}>
            <Card href={`#/crm/reports/${id}`} pad="md"
              className={s.reportLink}>
              <span className={s.name}>{say(`rep.${id}.name`)}</span>
              <span className={s.q}>{say(`rep.${id}.q`)}</span>
            </Card>
          </li>
        ))}
      </ul>
      <p className={s.hint}>{say("rep.note")}</p>
    </Page>
  );
}

function figureNode(c: Cell): ReactNode {
  return typeof c === "object"
    ? <Money value={c.fils} size="lg" tween={false} /> : c;
}

/** A further table under the main one, rows linked where they open. */
function Section(p: { sec: RepSection }) {
  const { sec } = p;
  const end = (j: number): boolean => sec.columns[j]?.end === true;
  return (
    <section aria-label={sec.title}>
      <h2 className={s.h2}>{sec.title}</h2>
      {sec.rows.length === 0 ? <p className={s.empty}>{sec.empty}</p> : (
        <div className={s.scroll} role="region" tabIndex={0}
          aria-label={sec.title}>
          <table className={s.table}>
            <thead>
              <tr>{sec.columns.map((c) => (
                <th key={c.label} scope="col" data-end={c.end === true}>
                  {c.label}</th>))}</tr>
            </thead>
            <tbody>
              {sec.rows.map((r, i) => {
                const href = sec.hrefs?.[i];
                return (
                  <tr key={i} onClick={rowClick(href)} data-href={href}
                    className={href === undefined ? undefined : s.row}>
                    {r.map((c, j) => (
                      <td key={j} data-end={end(j)}>
                        {j === 0 && href !== undefined ? (
                          <a className={s.link} href={href}>
                            <CellView c={c} /></a>
                        ) : <CellView c={c}
                          money={sec.columns[j]?.money} />}
                      </td>))}
                  </tr>);
              })}
            </tbody>
            {sec.total !== undefined && (
              <tfoot>
                <tr className={s.total}>
                  {sec.total.map((c, j) => (
                    <td key={j} data-end={end(j)}>
                      <CellView c={c} money={sec.columns[j]?.money} />
                    </td>))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  );
}

function Filters(p: { crm: Crm; from: string; to: string;
  set(from: string, to: string): void }) {
  const { say } = p.crm;
  return (
    <div>
      <div className={s.filters}>
        <label>{say("rep.f.from")}
          <input type="date" value={p.from}
            onChange={(e) => p.set(e.target.value, p.to)} /></label>
        <label>{say("rep.f.to")}
          <input type="date" value={p.to}
            onChange={(e) => p.set(p.from, e.target.value)} /></label>
        <button type="button" onClick={() => p.set("", "")}>
          {say("rep.f.clear")}</button>
      </div>
      <p className={s.hint}>{say("rep.f.hint")}</p>
    </div>
  );
}

/** One report: figure, table, filters where listed, note, files. */
export function ReportPage(p: { crm: Crm; id: string }) {
  const { crm } = p;
  const { say, w, tpl, today } = crm;
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const id = isId(p.id) ? p.id : null;
  const lx = lxOf(crm);
  const f = useMemo(() => ({
    ...(from === "" ? {} : { from }), ...(to === "" ? {} : { to }) }),
  [from, to]);
  if (id === null) {
    return <Page title={say("rep.title")}>
      <p className={s.empty}>{say("rep.unknown")}</p></Page>;
  }
  const d: RepData = buildReport(id, w, tpl, today, lx, f);
  const why = id === "forecast" ? weightedExplanation(w, tpl, lx)
    : id === "win-rate" ? rateExplanation(w, tpl, lx, f) : undefined;
  const total = d.rows.length;
  const name = say(`rep.${id}.name`);
  return (
    <>
      <Template title={name} period={d.period}
        {...(d.figure === undefined ? {} : { figure: {
          label: d.figure.label, value: figureNode(d.figure.value),
          explanation: why } })}
        columns={d.columns} rows={d.rows}
        {...(d.total === undefined ? {} : { total: d.total })}
        explain={id === "forecast" ? (r, c) =>
          r === total && c === 4 ? why : undefined : undefined}
        meta={(
          <>
            {d.facts.length > 0 && (
              <dl className={s.facts}>
                {d.facts.map(([k, v]) => (
                  <div key={k}><dt>{k}</dt>
                    <dd><CellView c={v === "" ? "–" : v} /></dd></div>))}
              </dl>)}
            {id === "win-rate" && (
              <Filters crm={crm} from={from} to={to}
                set={(a, b) => { setFrom(a); setTo(b); }} />)}
          </>)}
        note={say("rep.note")}
        csvName={`crm-${id}-${today}`}
        crumbs={[{ label: say("rep.back"), href: "#/crm/reports" }]}
        pdf={{ sections: extraSections(d, say) }} />
      <div className={s.extra}>
        {d.sections.map((sec) => <Section key={sec.title} sec={sec} />)}
      </div>
    </>
  );
}
