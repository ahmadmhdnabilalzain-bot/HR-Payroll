import type { Fils } from "@payroll/engine";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { ReportPage } from "../../ui/templates";
import { useMoney } from "../fmt";
import { useCostSource } from "./load";

/** X04: October gross and the employer cost the engine computes. */
export function EmployerCostScreen() {
  const src = useCostSource();
  const { m } = useMoney();
  const { t } = useLocale();
  const k = src.cost;
  const dept = new Map(k.byDepartment.map((d) =>
    [d.departmentId, d.departmentText]));
  const rows = k.rows.map((r) => {
    const name = dept.get(r.departmentId) ?? "";
    if (r.employer.status === "not-computed") {
      return [r.name, name, m(r.gross), t("swReports.ecNotComputed"),
        t("swReports.ecGrossOnly")];
    }
    const a = r.employer.amount;
    return [r.name, name, m(r.gross),
      a === 0n ? t("swReports.ecNothing") : m(a),
      m((r.gross + a) as Fils)];
  });
  rows.push([t("swReports.ecTotalPartial"), "", m(k.gross),
    k.employerComputed === 0n ? t("swReports.ecNothing")
      : m(k.employerComputed),
    m(k.partialTotal)]);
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
      rows={rows} csvName="employer-cost-2026-10.csv" note={k.caveat} />
  );
}
