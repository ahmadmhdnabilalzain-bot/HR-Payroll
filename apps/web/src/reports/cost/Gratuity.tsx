import { Explainable } from "../../components/explain";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { FilterList } from "../../ui/templates";
import { Card, StatTile } from "../../ui/kit";
import { HandCoins } from "../../ui/kit/icons";
import type { PdfDoc } from "../../pdf";
import { useCostSource } from "./load";
import type { CostSource } from "./source";
import s from "./cost.module.css";

type Row = CostSource["gratuity"]["rows"][number];
const COUNTED = (r: Row): boolean => r.amount !== null;

/** R33: gratuity per person as of the demo day, and the company total. */
export function GratuityProvisionScreen() {
  const src = useCostSource();
  const { t } = useLocale();
  const g = src.gratuity;
  return (
    <>
      <FilterList title={t("swReports.gpTitle")}
        lede={g.display.counts}
        meta={(
          <section className={s.summary}
            aria-label={t("swReports.gpTotalAria")}>
            <StatTile icon={HandCoins}
              label={t("swReports.gpEstimateAsOf",
                { asOf: src.asOfText })}
              value={(
                <Explainable explanation={src.totalExplain}>
                  <Money value={g.total} size="lg" />
                </Explainable>
              )} />
            <Card pad="md" informational className={s.notes}>
              <p className={s.basis}>{g.basis}</p>
              {g.settlement.map((x) => (
                <p key={x.employeeId} className={s.basis}>
                  {t("swReports.gpLeft", { name: x.name })}
                </p>
              ))}
            </Card>
          </section>
        )}
        rows={g.rows} rowKey={(r) => r.employeeId}
        searchText={(r) => `${r.name} ${r.departmentText} ${r.jobText}`}
        segments={[
          { id: "all", label: t("swReports.gpSegEveryone"),
            match: () => true },
          { id: "counted", label: t("swReports.gpSegCounted"),
            match: COUNTED },
          { id: "not-eligible", label: t("swReports.gpSegNotEligible"),
            match: (r) => r.outcome === "not-eligible" },
          { id: "national", label: t("swReports.gpSegNational"),
            match: (r) => r.outcome === "not-applicable" },
        ]}
        columns={[
          { key: "who", label: t("swReports.shPerson"), render: (r) => r.name },
          { key: "dept", label: t("swReports.shDepartment"),
            render: (r) => r.departmentText },
          { key: "svc", label: t("swReports.gpColService"),
            render: (r) => r.display.service },
          { key: "amt", label: t("swReports.gpColProvision"), end: true,
            render: (r) =>
            r.amount === null
              ? <span className={s.muted}>{r.display.amount}</span>
              : (
                <Explainable explanation={src.explain[r.employeeId]}>
                  <Money value={r.amount} size="sm" tween={false} />
                </Explainable>) },
        ]}
        pdf={(shown): PdfDoc => ({ kind: "report",
          title: t("swReports.gpTitle"), subtitle: g.display.counts,
          sections: [{ kvs: [[t("swReports.gpEstimateAsOf",
            { asOf: src.asOfText }), { fils: g.total }]],
          paragraphs: [g.basis] },
          { table: { columns: [t("swReports.shPerson"),
            t("swReports.shDepartment"), t("swReports.gpColService"),
            t("swReports.gpColProvision")],
            rows: shown.map((r) => [r.name, r.departmentText,
            r.display.service, r.amount === null ? r.display.amount
              : { fils: r.amount }]), align: ["start", "start", "start",
            "end"] } }] })}
        empty={t("swReports.gpEmpty")} />
    </>
  );
}
