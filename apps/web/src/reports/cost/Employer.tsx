import type { Fils } from "@payroll/engine";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { ReportPage, type Cell } from "../../ui/templates";
import { useCostSource } from "./load";

/** X04: October gross and the employer cost the engine computes. */
export function EmployerCostScreen() {
  const { t } = useLocale();
  const src = useCostSource();
  const k = src.cost;
  const dept = new Map(k.byDepartment.map((d) =>
    [d.departmentId, d.departmentText]));
  const rows: Cell[][] = k.rows.map((r) => {
    const name = dept.get(r.departmentId) ?? "";
    if (r.employer.status === "not-computed") {
      return [r.name, name, { fils: r.gross },
        t("swReports.ecNotComputed"), t("swReports.ecGrossOnly")];
    }
    const a = r.employer.amount;
    return [r.name, name, { fils: r.gross },
      a === 0n ? t("swReports.ecNothing") : { fils: a },
      { fils: (r.gross + a) as Fils }];
  });
  rows.push([t("swReports.ecTotalPartial"), "", { fils: k.gross },
    k.employerComputed === 0n ? t("swReports.ecNothing")
      : { fils: k.employerComputed },
    { fils: k.partialTotal }]);
  return (
    <ReportPage title={t("swReports.ecTitle")} period={k.period}
      figure={{ label: t("swReports.ecFigure"),
        value: <Money value={k.partialTotal} size="lg" tween={false} />,
        explanation: src.costExplain }}
      explain={(r, c) => r === k.rows.length && c === 4 ? src.costExplain
        : undefined}
      columns={[{ label: t("swReports.shPerson") },
        { label: t("swReports.shDepartment") },
        { label: t("swReports.shGross"), end: true },
        { label: t("swReports.ecTitle"), end: true },
        { label: t("swReports.shTotal"), end: true }]}
      rows={rows} csvName="employer-cost-2026-10.csv" note={k.caveat}
      framed />
  );
}
