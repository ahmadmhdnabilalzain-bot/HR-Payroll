import { fils } from "@payroll/engine";
import { Money } from "../../ui/Money";
import { ReportPage, type Cell } from "../../ui/templates";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { usePlanningSource } from "./load";
import { Card } from "../../ui/kit";
import s from "./planning.module.css";

/** P68: seats, vacancies and leavers against the 2027 budget. */
export function WorkforceScreen() {
  const { t } = useLocale();
  const src = usePlanningSource();
  const w = src.workforce;
  const { state } = useDemo();

  const merit = (dept: string): bigint => state.planBatches.flatMap((x) =>
    x.items).filter((i) => i.departmentId === dept)
    .reduce((n, i) => n + (i.to - i.from) * 12n, 0n);
  const all = w.rows.reduce((n, r) => n + merit(r.departmentId), 0n);
  const mer = (v: bigint): Cell => v === 0n ? t("swReports.wfNoneYet")
    : { fils: fils(v) };
  const rows: Cell[][] = w.rows.map((r) => [r.departmentText, String(r.seats),
    String(r.filled), String(r.vacant), String(r.onHold), String(r.now),
    String(r.yearEnd), r.gap === 0 ? t("swReports.shNone") : String(r.gap),
    { fils: r.budget.total }, mer(merit(r.departmentId))]);
  const tot = w.totals;
  rows.push([t("swReports.wfWhole"), String(tot.seats), String(tot.filled),
    String(tot.vacant), String(tot.onHold), String(tot.now),
    String(tot.yearEnd), String(w.rows.reduce((n, r) => n + r.gap, 0)),
    { fils: tot.budget }, mer(all)]);
  return (
    <>
      <ReportPage title={t("swReports.wfTitle")}
        period={t("swReports.wfPeriod", { year: w.year,
          asOf: w.asOfText })}
        figure={{ label: t("swReports.wfFigure", { year: w.year }),
          value: <Money value={tot.budget} size="lg" tween={false} /> }}
        columns={[{ label: t("swReports.shDepartment") },
          { label: t("swReports.wfSeats"), end: true },
          { label: t("swReports.wfFilled"), end: true },
          { label: t("swReports.wfVacant"), end: true },
          { label: t("swReports.wfOnHold"), end: true },
          { label: t("swReports.wfNow"), end: true },
          { label: t("swReports.wfExpected"), end: true },
          { label: t("swReports.wfToFill"), end: true },
          { label: t("swReports.wfBudget", { year: w.year }), end: true },
          { label: t("swReports.wfIncreases"), end: true }]}
        rows={rows} csvName="workforce-plan-2027.csv" note={w.basis}
        framed />
      <Card as="section" pad="md" className={s.block} informational>
        <div className={s.notes}>
        {w.leavers.map((l) => (
          <p key={l.name} className={s.basis}>
            {t("swReports.wfLeaver", { name: l.name,
              dept: l.departmentText, day: l.lastDay,
              seat: l.seatText })}</p>
        ))}
        {w.joiners.map((j) => (
          <p key={j.name} className={s.basis}>
            {t("swReports.wfJoiner", { name: j.name,
              dept: j.departmentText, joins: j.joins })}</p>
        ))}
        <p className={s.basis}>
          {t("swReports.wfUnpriced", { count: tot.unpriced })}
        </p>
        </div>
      </Card>
    </>
  );
}
