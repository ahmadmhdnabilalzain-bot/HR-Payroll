import { fils } from "@payroll/engine";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { BarChart, ReportPage, type Cell } from "../../ui/templates";
import { hours, useMoney, useReportCrumbs } from "../fmt";
import { useReportsSource } from "../load";

/** Overtime cost by month, with who earned it in the latest month. */
export function Overtime() {
  const src = useReportsSource();
  const crumbs = useReportCrumbs();
  const { m } = useMoney();
  const { t } = useLocale();
  const rows: Cell[][] = src.months.map((x) => [x.label,
    x.overtimePeople === 0 ? t("swReports.shNone")
      : t("swReports.otPeople", { count: x.overtimePeople }),
    x.overtimeMinutes === 0 ? "-" : hours(x.overtimeMinutes),
    { fils: x.overtimeAmount }]);
  const total = fils(src.months.reduce((n, x) => n + x.overtimeAmount,
    0n));
  const last = src.months.at(-1)!.month;
  const who = src.overtime.filter((l) => l.month === last).map((l) =>
    t("swReports.otWho", { name: l.name, hours: hours(l.minutes),
      amount: m(l.amount) }));
  return (
    <ReportPage framed crumbs={crumbs}
      title={t("swReports.otTitle")}
      period={t("swReports.otPeriod", { from: src.months[0]!.label,
        to: src.months.at(-1)!.label })}
    figure={{ label: t("swReports.otFigure"),
      value: <Money value={total} tween={false} />,
      explanation: src.explain["overtime:total"] }}
    explain={(r, c) => c !== 3 ? undefined : r === src.months.length
      ? src.explain["overtime:total"]
      : src.explain[`overtime:${src.months[r]?.month ?? ""}`]}
    chart={<BarChart label={t("swReports.otChart")}
      data={src.months.map((x) => ({ label: x.label.slice(0, 3),
        value: x.overtimeAmount, focus: x.month === last }))} />}
    columns={[{ label: t("swReports.shMonth") },
      { label: t("swReports.otColPeople") },
      { label: t("swReports.otColHours"), end: true },
      { label: t("swReports.otColCost"), end: true }]}
    rows={rows} total={[t("swReports.shTotal"), "",
      hours(src.months.reduce((n, x) =>
      n + x.overtimeMinutes, 0)), { fils: total }]}
    csvName="overtime-cost-2026.csv"
    note={t("swReports.otNote", { month: src.months.at(-1)!.label,
      who: who.join("; ") })} />
  );
}
