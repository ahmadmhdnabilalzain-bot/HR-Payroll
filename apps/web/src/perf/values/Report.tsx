import { useState } from "react";
import { useDemo } from "../../demo/state";
import { formatNumber } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import css from "./values.module.css";
import { valueReport } from "./selectors";
import { valuesScope } from "./scope";
import { pick, W } from "./words";

/**
 * `#/perf-values/report`: for each value, how many feedback entries name
 * it in a period, and by team. HR and the General manager see the whole
 * company; a manager sees the people who report to them. A value that
 * was removed keeps its figures and is shown as a removed value.
 */
export function ValuesReport() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const asOf = data.people.asOf;
  const [from, setFrom] = useState(`${asOf.slice(0, 4)}-01-01`);
  const [to, setTo] = useState(asOf);
  const hrGm = state.role === "hr" || state.role === "gm";
  const managerOf = (id: string): string | null =>
    data.grades.reportsTo(id)?.manager?.employeeId ?? null;
  const bad = from === "" || to === "" || from > to;
  const rows = bad ? [] : valueReport(state, from, to, managerOf,
    valuesScope(data, state));
  const any = rows.some((r) => r.count > 0);

  return (
    <div className={t.page}>
      <PageHead title={pick(W.report, lang)}
        lede={pick(W.reportLede, lang)} />
      <div className={css.row}>
        <label className={css.field}>{pick(W.from, lang)}
          <input type="date" className={css.input} value={from}
            onChange={(e) => setFrom(e.target.value)} /></label>
        <label className={css.field}>{pick(W.to, lang)}
          <input type="date" className={css.input} value={to}
            onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      {bad && <p className={css.error} role="alert">
        {pick(W.badPeriod, lang)}</p>}
      {!bad && (
        <>
          <p className={css.muted}>
            {pick(hrGm ? W.company : W.team, lang)}</p>
          <Card informational pad="none">
          <div className={css.tableScroll}>
            <table className={css.table}>
              <thead><tr>
                <th scope="col">{pick(W.value, lang)}</th>
                <th scope="col">{pick(W.count, lang)}</th>
                <th scope="col">{pick(W.byTeam, lang)}</th>
              </tr></thead>
              <tbody>
                {rows.map((r) => {
                  const v = state.perfValues.find((x) => x.id === r.valueId);
                  return (
                    <tr key={r.valueId} data-value={r.valueId}>
                      <th scope="row">{v === undefined
                        ? pick(W.removedValue, lang)
                        : pick(v.name, lang)}</th>
                      <td>{formatNumber(r.count, lang)}</td>
                      <td>{r.byTeam.length === 0 ? "–" : (
                        <ul className={css.whyList}>
                          {r.byTeam.map((x) => (
                            <li key={x.managerId}>
                              {data.employee(x.managerId).name[lang]}:{" "}
                              {formatNumber(x.count, lang)}</li>
                          ))}
                        </ul>)}</td>
                    </tr>);
                })}
              </tbody>
            </table>
          </div>
          </Card>
          {!any && <p className={css.muted}>{pick(W.none, lang)}</p>}
          <p className={css.muted}>{pick(W.noManager, lang)}</p>
          <p className={css.muted}>
            <strong>{pick(W.why, lang)}</strong>: {pick(W.whyText, lang)}
          </p>
        </>
      )}
    </div>
  );
}
