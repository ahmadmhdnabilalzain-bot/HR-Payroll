import { useMemo } from "react";
import type { AnomalyFinding } from "../../demo/data/checks-types";
import { hrefOf } from "../../demo/route";
import { useDemo, type DemoState } from "../../demo/state";
import type { CheckNote } from "../../demo/checks-state";
import { useMakerChecker } from "../../demo/makerChecker";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import { useMaskText } from "../../ui/mask";
import { Money } from "../../ui/Money";
import { anomalyPdf } from "../../pdf/checks";
import { useToast } from "../../ui/Toast";
import { FilterList, RowDecision } from "../../ui/templates";
import { Card, StatusChip, type KitTone } from "../../ui/kit";
import s from "./checks.module.css";

type Row = AnomalyFinding & { note: CheckNote | null };

const statusOf = (r: Row, t: T): string => r.note === null
  ? t("swReports.acStatusToCheck") : r.note.mark === "reviewed"
    ? t("swReports.acStatusReviewed") : t("swReports.acStatusExpected");

/** The status tone: a finding to check needs attention. */
const toneOf = (r: Row): KitTone => r.note === null ? "attention"
  : r.note.mark === "reviewed" ? "positive" : "info";

/** The findings as the state has them, marked or not. */
export function anomalyRows(d: { checks: { anomalies(b: readonly string[]):
  { findings: AnomalyFinding[] } } }, state: DemoState): Row[] {
  return d.checks.anomalies(Object.keys(state.ibans)).findings.map((f) =>
    ({ ...f, note: state.checkMarks[f.id] ?? null }));
}

/** R43: rule-based checks on this run against last month's. */
export function AnomaliesScreen() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { lang, t } = useLocale();
  const mask = useMaskText();
  const mc = useMakerChecker();
  const report = data.checks.anomalies(Object.keys(state.ibans));
  const rows = useMemo(() => anomalyRows(data, state), [data, state]);
  const mine = state.role === "hr" || state.role === "gm";

  const mark = (r: Row, kind: CheckNote["mark"]): void => {
    dispatch({ type: "check-mark", id: r.id, employeeId: r.employeeId,
      note: { mark: kind, by: mc.makerId, role: state.role,
        on: mc.today } });
    toast.show(kind === "reviewed"
      ? t("swReports.acMarkedReviewedToast", { name: r.name })
      : t("swReports.acMarkedExpectedToast", { name: r.name }), () => dispatch({
      type: "check-unmark", id: r.id, employeeId: r.employeeId }));
  };
  const unmark = (r: Row): void => {
    const was = r.note;
    dispatch({ type: "check-unmark", id: r.id,
      employeeId: r.employeeId });
    if (was !== null) {
      toast.show(t("swReports.acUnmarkToast", { name: r.name }), () =>
        dispatch({
        type: "check-mark", id: r.id, employeeId: r.employeeId,
        note: was }));
    }
  };
  const who = (id: string): string => data.employee(id).name.en;
  const markedText = (name: string, n: CheckNote): string => t(
    n.mark === "reviewed" ? "swReports.acMarkReviewed"
      : "swReports.acMarkExpected",
    { name, who: who(n.by), date: formatDate(n.on, lang) });

  return (
    <>
      <FilterList title={t("swReports.acTitle")}
        lede={t("swReports.acLede", { month: report.monthText,
          against: report.againstText })}
        rows={rows} rowKey={(r) => r.id}
        pdf={(shown) => anomalyPdf(report, shown.map((r) => ({
          finding: r, status: statusOf(r, t), markedText: r.note === null
            ? null : markedText(r.name, r.note) })))}
        searchText={(r) => `${r.name} ${r.departmentText} ${r.ruleLabel} ` +
          r.what}
        rowHref={(r) => hrefOf("people", r.employeeId)}
        segments={[
          { id: "all", label: t("swReports.shAll"), match: () => true },
          { id: "open", label: t("swReports.acStatusToCheck"),
            match: (r) => r.note === null },
          { id: "rev", label: t("swReports.acStatusReviewed"),
            match: (r) => r.note?.mark === "reviewed" },
          { id: "exp", label: t("swReports.acSegExpected"), match: (r) =>
            r.note?.mark === "expected" },
        ]}
        columns={[
          { key: "who", label: t("swReports.shPerson"), render: (r) => r.name },
          { key: "rule", label: t("swReports.acColCheck"),
            render: (r) => r.ruleLabel },
          { key: "what", label: t("swReports.acColFound"), render: (r) => (
            <span className={s.sentence}>
              <span>{r.what}</span>
              {r.figures.length > 0 && (
                <span className={s.figs}>
                  {r.figures.map((f) => (
                    <span key={f.label}>{f.label}{" "}
                      <Money value={f.value} size="sm" tween={false}
                        signed={f.signed === true} /></span>
                  ))}
                </span>
              )}
            </span>) },
          { key: "st", label: t("swReports.shStatus"), render: (r) => (
            <StatusChip tone={toneOf(r)} quiet>{statusOf(r, t)}</StatusChip>
          ) },
        ]}
        rowActions={(r) => (
          <RowDecision open={r.note === null} mine={mine}
            waitingFor={t("swReports.acWaitingFor")}
            yes={{ label: t("swReports.acStatusReviewed"),
              run: () => mark(r, "reviewed") }}
            no={{ label: t("swReports.acSegExpected"),
              run: () => mark(r, "expected") }}
            {...(mine ? { undo: () => unmark(r) } : {})} />
        )}
        empty={t("swReports.acEmpty")} />
      <div className={s.wrap}>
        <Card informational>
        <div className={s.scroll} tabIndex={0} role="region"
          aria-label={t("swReports.acRules")}>
          <table className={s.table}>
            <caption className={s.basis}>
              {t("swReports.acRulesCaption")}</caption>
            <thead>
              <tr>
                <th scope="col">{t("swReports.acColCheck")}</th>
                <th scope="col">{t("swReports.acThAsks")}</th>
                <th scope="col">{t("swReports.acThSample")}</th>
                <th scope="col" data-end="true">{t("swReports.acThFound")}</th>
              </tr>
            </thead>
            <tbody>
              {report.rules.map((r) => (
                <tr key={r.id}>
                  <th scope="row">{r.label}</th>
                  <td>{r.asks}</td>
                  <td>{mask(r.sample)}</td>
                  <td data-end="true">
                    {r.count === 0 ? t("swReports.acNothingFound")
                      : r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={s.foot}>
          <p className={s.basis}>{report.basis}</p>
          {rows.filter((r) => r.note !== null).map((r) => (
            <p key={r.id} className={s.basis}>
              {markedText(r.name, r.note!)}</p>
          ))}
        </div>
        </Card>
      </div>
    </>
  );
}
