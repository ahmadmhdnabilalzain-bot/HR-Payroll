import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { ReportPage } from "../../ui/templates";
import { useMoney } from "../fmt";
import { useCostSource } from "./load";

/** X07: gratuity liability by department, with the company total. */
export function GratuityLiabilityScreen() {
  const src = useCostSource();
  const { m } = useMoney();
  const { t } = useLocale();
  const g = src.gratuity;
  const rows = g.byDepartment.map((d) => {
    const mine = g.rows.filter((r) => r.departmentId === d.departmentId);
    const counted = mine.filter((r) => r.amount !== null).length;
    const left = mine.length - counted;
    return [d.departmentText,
      t("swReports.lbPeople", { count: counted }),
      left === 0 ? t("swReports.shNone")
        : t("swReports.lbNotCounted", { count: left }),
      counted === 0 ? t("swReports.lbNoneCounted") : m(d.amount)];
  });
  rows.push([t("swReports.shTotal"),
    t("swReports.lbPeople", { count: g.counts.paid }),
    t("swReports.lbNotCounted", { count: g.counts["not-eligible"] +
      g.counts["not-applicable"] }), m(g.total)]);
  const max = g.byDepartment.reduce((a, d) => d.amount > a ? d.amount : a,
    0n);
  const bars = [...g.byDepartment.map((d) => max === 0n ? 0
    : Number(d.amount * 1000n / max)), 0];
  const left = g.settlement.map((x) =>
    t("swReports.lbLeft", { name: x.name }));
  return (
    <ReportPage title={t("swReports.lbTitle")}
      period={t("swReports.lbAsOf", { asOf: src.asOfText })}
      figure={{ label: t("swReports.gpEstimate"), value: (
        <Money value={g.total} size="lg" tween={false} />),
      explanation: src.totalExplain }}
      explain={(r, c) => c !== 3 ? undefined : r === g.byDepartment.length
        ? src.totalExplain
        : src.deptExplain[g.byDepartment[r]?.departmentId ?? ""]}
      columns={[{ label: t("swReports.shDepartment") },
        { label: t("swReports.lbColCounted") },
        { label: t("swReports.lbColNotCounted") },
        { label: t("swReports.gpColProvision"), end: true }]}
      rows={rows} bars={bars} csvName="gratuity-liability-2026-10-27.csv"
      note={[g.basis, ...left].join(" ")} />
  );
}
