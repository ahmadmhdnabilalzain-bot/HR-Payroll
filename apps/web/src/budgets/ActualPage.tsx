import { useState } from "react";
import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { Money } from "../ui/Money";
import { ReportPage, type Cell } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { Page, Tabs } from "./Bits";
import { cellsOf, explainFor, rowOf, type RowData } from "./actualData";
import { working } from "./explain";
import type { Line } from "./report";
import type { Bud } from "./useBud";
import { useReport, type ReportData } from "./useReport";
import { currentReason } from "./world";
import s from "./budgets.module.css";

const sm = (n: number): Cell => ({ fils: fils(BigInt(n)), signed: true });

function columns(bud: Bud, first: string) {
  const { say } = bud;
  return [{ label: first }, { label: say("col.budget"), end: true,
    money: true }, { label: say("col.actual"), end: true, money: true },
  { label: say("col.var"), end: true, money: true },
  { label: say("col.pct"), end: true, money: true },
  { label: say("col.reading") },
  { label: say("col.varMtd"), end: true, money: true },
  { label: say("col.forecast"), end: true, money: true },
  { label: say("col.reason") }];
}

/** Cost centre rows of one kind, and the company's total row. */
function centreRows(bud: Bud, r: ReportData, income: boolean):
  { rows: RowData[]; total: RowData } {
  const ls = r.lines.filter((l) => l.income === income);
  const miss = (cc?: string): number => r.missing.filter((l) =>
    l.income === income && (cc === undefined || l.cc === cc)).length;
  const rows = bud.ccs.filter((c) => ls.some((l) => l.cc === c.key))
    .map((c) => rowOf(`cc:${c.key}`, bud.ccName(c.key), income,
      ls.filter((l) => l.cc === c.key), bud.month, String(miss(c.key)),
      hrefOf("budgets", "actual", c.key)));
  return { rows, total: rowOf("total", bud.say("act.company"), income, ls,
    bud.month, String(miss()), undefined) };
}

/** One cost centre's account rows (both kinds), with reason state. */
function accountRows(bud: Bud, r: ReportData, cc: string): RowData[] {
  const s0 = bud.state.budgets;
  return r.lines.filter((l) => l.cc === cc).map((l: Line) => {
    const given = currentReason(s0.reasons, bud.year, cc, l.account,
      r.period) !== undefined;
    const need = r.missing.includes(l);
    return rowOf(`acct:${cc}:${l.account}`, `${bud.acctName(l.account)} ` +
      `(${bud.say(l.income ? "kind.income" : "kind.expense")})`, l.income,
    [l], bud.month, l.masked ? bud.say("act.restricted") : need
      ? bud.say("act.missing") : given ? bud.say("act.given")
        : bud.say("act.noNeed"), l.masked ? undefined : hrefOf("budgets",
      "actual", "reason", cc, l.account));
  });
}

function Missing(p: { bud: Bud; r: ReportData }) {
  const { bud, r } = p;
  const { say } = bud;
  return (
    <div className={s.wrap}>
      <Card as="section" pad="md" container labelledBy="bud-missing">
        <div className={s.stack}>
          <SectionHeader id="bud-missing"
            title={say("miss.title", { n: r.missing.length })} />
          <p className={s.muted}>{say("miss.rule", {
            pct: bud.state.budgets.settings.pct })}</p>
          {r.missing.length === 0 && <p className={s.muted}>
            {say("miss.none")}</p>}
          <ul className={s.rows}>
            {r.missing.map((l) => (
              <li key={`${l.cc}|${l.account}`} className={s.row}>
                <div className={s.rowMain}>
                  <a href={hrefOf("budgets", "actual", "reason", l.cc,
                    l.account)}>{bud.ccName(l.cc)}, {bud.acctName(l.account)}
                  </a>
                  <span className={s.muted}>{say("act.missing")}</span>
                </div>
              </li>))}
          </ul>
        </div>
      </Card>
    </div>
  );
}

/** `#/budgets/actual[/<cost centre>]`: budget against actual as at the
 * demo's date, by cost centre with a drill to its accounts. */
export function ActualPage(p: { bud: Bud; cc?: string | undefined }) {
  const { bud } = p;
  const { say } = bud;
  const r = useReport(bud);
  const [income, setIncome] = useState(false);
  if (r.v === undefined) {
    return <Page title={say("act.title")}>
      <Tabs at="actual" say={say} />
      <p className={s.muted}>{say("act.noBudget", { year: bud.year })}</p>
      <p><a href={hrefOf("budgets", "plan")}>{say("tab.plan")}</a></p>
    </Page>;
  }
  const drill = p.cc;
  const view = drill === undefined ? centreRows(bud, r, income) : null;
  const rows = view === null ? accountRows(bud, r, drill ?? "") : view.rows;
  const all = [...rows, ...(view === null ? [] : [view.total])];
  const ex = centreRows(bud, r, false).total;
  const inc = centreRows(bud, r, true).total;
  const net = (ex.fig.varYtd) + inc.fig.varYtd;
  const none = ex.fig.reading === "none" && inc.fig.reading === "none";
  const month = bud.month;
  const note = [say("act.convention"), say("act.forecastRule"),
    bud.payOk ? "" : say("plan.noPay")].filter((x) => x !== "").join(" ");
  const total: Cell[] | undefined = view !== null ? cellsOf(view.total, bud)
    : [say("act.totalVar"), "", "", sm(rows.reduce((a, x) => a + (x.masked
      ? 0 : x.fig.varYtd), 0)), "", "", sm(rows.reduce((a, x) =>
      a + (x.masked ? 0 : x.fig.varMtd), 0)), "", ""];
  return (
    <>
      <ReportPage title={drill === undefined ? say("act.title")
        : say("act.drill", { name: bud.ccName(drill) })}
      period={say("act.period", { date: bud.day(bud.today), year: r.v.year,
        version: r.v.version })}
      figure={{ label: say("act.figure"), value: none
        ? <span>{say("rd.none")}</span> : <Money tween={false}
          size="lg" signed value={fils(BigInt(net))} />,
      explanation: working({ id: "bud:act:net", title: say("act.figure"),
        subject: say("act.company"), summary: say("ex.actSummary"),
        result: say("act.figure"), parts: [
          { text: say("act.expenses"), fils: ex.fig.varYtd,
            op: "add" },
          { text: say("act.incomeWord"), fils: inc.fig.varYtd,
            op: "add" }], rule: say("ex.ruleVar"), scope: say("ex.scope"),
        from: say("ex.fromLedger") }) }}
      meta={(
        <>
          <Tabs at="actual" say={say} />
          {drill !== undefined ? <a href={hrefOf("budgets", "actual")}>
            {say("act.back")}</a> : (
            <div className={b.seg} role="group"
              aria-label={say("act.kind")}>
              {[false, true].map((k) => (
                <button key={String(k)} type="button" aria-pressed={
                  income === k} className={b.segItem}
                  onClick={() => setIncome(k)}>
                  {say(k ? "act.incomeWord" : "act.expenses")}</button>))}
            </div>)}
        </>)}
      columns={columns(bud, drill === undefined ? say("col.cc")
        : say("col.account"))}
      rows={rows.map((x) => cellsOf(x, bud))}
      total={total}
      explain={(i, j) => {
        const row = all[i];
        return row === undefined ? undefined : explainFor(bud, row, j,
          month);
      }}
      rowHref={(i) => rows[i]?.href}
      note={note}
      csvName={`budget-against-actual-${r.period}.csv`} framed />
      <Missing bud={bud} r={r} />
    </>
  );
}

