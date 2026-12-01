import type { Fils } from "@payroll/engine";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { ReportPage } from "../../ui/templates";
import { useMoney } from "../fmt";
import { overUnder } from "./CostBudget";
import { usePlanningSource } from "./load";

/** X35: the plan against actual, and the estimate for the rest of 2026. */
export function ForecastScreen() {
  const { t } = useLocale();
  const src = usePlanningSource();
  const b = src.budget;
  const { m, signed } = useMoney();
  const changes = (i: number): string => {
    const step = b.bridge[i - 10];
    if (step === undefined) return "";
    return step.drivers.map((d) => `${d.label} ${signed(d.amount)}` +
      ` (${d.people.join(", ")})`).join("; ");
  };
  const rows = b.total.months.map((x, i) => {
    const meta = b.months[i]!;
    return [x.label, x.kind === "estimate" ? t("swReports.cbuEstimate")
      : meta.paid ? t("swReports.fcActualPaid")
        : t("swReports.fcActualWaiting"),
    { fils: x.budget }, { fils: x.amount },
    overUnder(x.difference as Fils, m, t), changes(i)];
  });
  const end = (b.total.yearEnd - b.total.budgetYear) as Fils;
  return (
    <ReportPage title={t("swReports.fcTitle")}
      period={t("swReports.fcPeriod")}
      figure={{ label: t("swReports.fcFigure",
        { change: overUnder(end, m, t) }),
      value: <Money value={b.total.yearEnd} size="lg" tween={false} /> }}
      columns={[{ label: t("swReports.shMonth") },
        { label: t("swReports.shState") },
        { label: t("swReports.fcColPlan"), end: true },
        { label: t("swReports.shActualOrEst"), end: true },
        { label: t("swReports.shOverUnder"), end: true },
        { label: t("swReports.fcColChanges") }]}
      rows={rows} csvName="payroll-forecast-2026.csv"
      note={b.forecastNote + " " + b.basis} framed />
  );
}
