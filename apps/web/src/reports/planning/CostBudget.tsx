import type { Fils } from "@payroll/engine";
import type { BudgetRow } from "./source";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import { Money } from "../../ui/Money";
import { ReportPage } from "../../ui/templates";
import { hrefOf } from "../../demo/route";
import { useMoney } from "../fmt";
import type { ViewProps } from "../../views";
import { usePlanningSource } from "./load";
import s from "./planning.module.css";

/** "AED 4.00 over", "AED 4.00 under" or "On budget". */
export function overUnder(d: Fils, m: (f: Fils) => string, t: T): string {
  return d === 0n ? t("swReports.cbuOnBudget") : d > 0n
    ? t("swReports.cbuOver", { amount: m(d) })
    : t("swReports.cbuUnder", { amount: m(-d as Fils) });
}

/** X13: 2026 payroll against budget, by department and by month. */
export function CostBudgetScreen(p: ViewProps) {
  const { t } = useLocale();
  const src = usePlanningSource();
  const b = src.budget;
  const { m } = useMoney();
  const pick = p.rest[1];
  const one: BudgetRow | undefined = b.rows.find((r) =>
    r.departmentId === pick);
  const nav = (
    <nav className={s.links} aria-label={t("swReports.cbuNav")}>
      <a href={hrefOf("reports", "cost-budget")}
        aria-current={one === undefined ? "page" : undefined}>
        {t("swReports.cbuAll")}</a>
      {b.rows.map((r) => (
        <a key={r.departmentId} aria-current={one?.departmentId ===
          r.departmentId ? "page" : undefined}
        href={hrefOf("reports", "cost-budget", r.departmentId)}>
          {r.departmentText}</a>
      ))}
    </nav>
  );
  const note = b.basis + " " + b.forecastNote;
  if (one !== undefined) {
    const rows = one.months.map((x) => [x.label,
      x.kind === "actual" ? t("swReports.cbuActual")
        : t("swReports.cbuEstimate"), { fils: x.budget },
      { fils: x.amount },
      overUnder(x.difference as Fils, m, t)]);
    return (
        <ReportPage title={t("swReports.cbuTitleOne",
          { dept: one.departmentText })}
          meta={nav}
          period={t("swReports.cbuPeriodOne")}
          figure={{ label: t("swReports.cbuYearEndEst"),
            value: <Money value={one.yearEnd} size="lg" tween={false} /> }}
          columns={[{ label: t("swReports.shMonth") },
            { label: t("swReports.shState") },
            { label: t("swReports.cbuColBudget"), end: true },
            { label: t("swReports.shActualOrEst"), end: true },
            { label: t("swReports.shOverUnder"), end: true }]}
          rows={rows} note={note}
          csvName={`cost-budget-${one.departmentId}-2026.csv`} framed />
    );
  }
  const rows = [...b.rows, b.total].map((r) => {
    const toDate = (r.actualToDate - r.budgetToDate) as Fils;
    const end = (r.yearEnd - r.budgetYear) as Fils;
    return [r.departmentText, { fils: r.budgetYear },
      { fils: r.budgetToDate }, { fils: r.actualToDate },
      overUnder(toDate, m, t), { fils: r.yearEnd },
      overUnder(end, m, t)];
  });
  return (
      <ReportPage title={t("swReports.cbuTitle")}
        period={t("swReports.cbuPeriod")}
        meta={nav}
        figure={{ label: t("swReports.cbuActualPay"),
          value: <Money value={b.total.actualToDate} size="lg"
            tween={false} /> }}
        columns={[{ label: t("swReports.shDepartment") },
          { label: t("swReports.cbuColBudgetYear"), end: true },
          { label: t("swReports.cbuColBudgetTo"), end: true },
          { label: t("swReports.cbuColActualTo"), end: true },
          { label: t("swReports.shOverUnder"), end: true },
          { label: t("swReports.cbuColYearEnd"), end: true },
          { label: t("swReports.cbuColYearEndVs"), end: true }]}
        rows={rows} note={note} csvName="cost-budget-2026.csv" framed />
  );
}
