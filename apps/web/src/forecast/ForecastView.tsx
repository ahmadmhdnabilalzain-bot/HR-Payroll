import { useMemo, useState } from "react";
import { fils } from "@payroll/engine";
import { hoursOf } from "../billing/calc";
import { PROJECTS } from "../billing/seed";
import { entriesOf } from "../billing/select";
import { Explainable, ExplainLink } from "../components/explain";
import { useDemo } from "../demo/state";
import { pipelineOf } from "../kernel/opp-port";
import { formatMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { ViewProps } from "../views";
import { Segmented } from "../ui/Button";
import { Money } from "../ui/Money";
import { Card, SectionHeader, StatTile, StatusChip } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { billExplain, pipeExplain, totalExplain, type ExCtx }
  from "./explain";
import {
  AVERAGE_OF_MONTHS,
  BEST_HOURS_UPLIFT,
  BEST_LIFT_POINTS,
  buildForecast,
  CHANCE_CAP,
  SCENARIOS,
  WORST_CUT_OFF,
  WORST_HOURS_CUT,
  type Scenario,
} from "./scenario";
import { useWords, type WordKey } from "./words";
import s from "./forecast.module.css";

const F = (n: number) => fils(BigInt(n));

const VIEW_WORD: Record<Scenario, WordKey> = { best: "fc.best",
  expected: "fc.expected", worst: "fc.worst" };

/**
 * `#/forecast`: a forecast by month from the sales pipeline and the
 * project hours at their rates, in three views. It reads the CRM and
 * billing records and writes nothing: it is not booked revenue, not a
 * sale, and not in the ledger. HR and the General manager only.
 */
export function ForecastView(_p: ViewProps) {
  const say = useWords();
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const [view, setView] = useState<Scenario>("expected");
  const allowed = state.role === "hr" || state.role === "gm";
  const pipe = useMemo(() => pipelineOf(state), [state]);
  const opps = useMemo(() => pipe.rows.map((o) => ({ id: o.id,
    name: o.name, stage: o.stage, value: o.amountFils, closeBy: o.closeBy })),
  [pipe]);
  const entries = useMemo(() => entriesOf(state), [state.billLogs]);
  const asOf = data.payCalendar().asOf;
  const forecast = useMemo(() => buildForecast({ asOf, opps,
    stages: pipe.stages, projects: PROJECTS, entries,
    person: (id) => ({ id, jobKey: data.grades.roleOf(id)?.jobKey ?? "" }),
  }, view), [asOf, opps, pipe, entries, data, view]);
  if (!allowed) return <p className={s.quiet}>{say("fc.outside")}</p>;

  const first = forecast.months[0]?.month ?? "";
  const lastShown = forecast.months[forecast.months.length - 1]?.month
    ?? "";
  const monthName = (m: string): string => formatMonth(m, lang);
  const ctx: ExCtx = { say, scenario: view, first,
    lastActual: forecast.lastActual, beyond: forecast.beyond, lastShown,
    monthName,
    stageName: (id) => pipe.stages.find((x) => x.id === id)?.label[lang]
      ?? id,
    personName: (id) => data.employee(id).name[lang],
    projectName: (id) => PROJECTS.find((p) => p.id === id)?.name[lang]
      ?? id,
    hours: hoursOf };
  const ruleKeys: Scenario[] = [...SCENARIOS];
  const unpriced = forecast.months.reduce((n, m) =>
    Math.max(n, m.unpricedMinutes), 0);
  return (
    <div className={tpl.page}>
      <PageHead title={say("fc.title")} lede={say("fc.lede")}
        badge={<StatusChip tone="attention">{say("fc.badge")}</StatusChip>}
      />
      <Segmented<Scenario> label={say("fc.viewLabel")} value={view}
        onChange={setView}
        options={SCENARIOS.map((v) => ({ value: v,
          label: say(VIEW_WORD[v]) }))} />
      <ul className={s.strip} aria-label={say("fc.stripLabel")}>
        {forecast.months.map((m) => (
          <li key={m.month} className={s.tile} data-testid="fc-tile">
            <StatTile flat informational={false}
              label={`${monthName(m.month)}${m.month === first
                ? ` · ${say("fc.stripNow")}` : ""}`}
              value={
                <Explainable explanation={totalExplain(m, ctx)}
                  className={s.hit}>
                  <Money value={F(m.total)} />
                </Explainable>} />
          </li>
        ))}
      </ul>
      <Card container pad="none">
        <div className={s.tableWrap}>
          <table className={s.table} aria-label={say("fc.tableLabel")}>
            <thead>
              <tr>
                <th scope="col">{say("fc.col.month")}</th>
                <th scope="col" className={s.num}>{say("fc.col.pipe")}</th>
                <th scope="col" className={s.num}>
                  {say("fc.col.billing")}</th>
                <th scope="col" className={s.num}>{say("fc.col.total")}</th>
              </tr>
            </thead>
            <tbody>
              {forecast.months.map((m) => (
                <tr key={m.month} data-testid="fc-row">
                  <th scope="row" className={s.month}>
                    {monthName(m.month)}
                    <span className={s.sub}>{say(m.forecastHours
                      ? "fc.hoursForecast" : "fc.hoursLogged")}</span>
                  </th>
                  <td className={s.num}><span className={s.cell}>
                    <Money value={F(m.pipeAmt)} size="sm" />
                    {m.overdue > 0 ? <span className={s.sub}>
                      {say("fc.overdue", { n: m.overdue })}</span> : null}
                    <ExplainLink explanation={pipeExplain(m, ctx)}
                      className={s.hit}>
                      {say("fc.why")}</ExplainLink></span></td>
                  <td className={s.num}><span className={s.cell}>
                    <Money value={F(m.billing)} size="sm" />
                    <ExplainLink explanation={billExplain(m, ctx)}
                      className={s.hit}>
                      {say("fc.why")}</ExplainLink></span></td>
                  <td className={s.num}><span className={s.cell}>
                    <Money value={F(m.total)} size="sm" />
                    <ExplainLink explanation={totalExplain(m, ctx)}
                      className={s.hit}>
                      {say("fc.why")}</ExplainLink></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {forecast.beyond > 0 ? <p className={s.quiet}>{say("fc.beyond",
        { n: forecast.beyond, month: monthName(lastShown) })}</p> : null}
      {unpriced > 0 ? <p className={s.quiet}>{say("fc.unpriced",
        { h: hoursOf(unpriced) })}</p> : null}
      <Card as="section" informational labelledBy="fc-rules" pad="md">
        <SectionHeader id="fc-rules" title={say("fc.rulesTitle")} />
        <ul className={s.rules}>
          <li>{say("fc.rule.open")}</li>
          <li>{say("fc.rule.overdue", { month: monthName(first) })}</li>
          {ruleKeys.map((v) => (
            <li key={v}>{say(v === "best" ? "fc.rule.best"
              : v === "worst" ? "fc.rule.worst" : "fc.rule.expected",
            { points: BEST_LIFT_POINTS, cap: CHANCE_CAP,
              cut: WORST_CUT_OFF })}</li>
          ))}
          <li>{say("fc.rule.logged")}</li>
          <li>{say("fc.rule.average", { n: AVERAGE_OF_MONTHS })}</li>
          <li>{say("fc.rule.hoursBest", { pct: BEST_HOURS_UPLIFT })}
            {" "}{say("fc.rule.hoursWorst", { pct: WORST_HOURS_CUT })}</li>
        </ul>
      </Card>
    </div>
  );
}
