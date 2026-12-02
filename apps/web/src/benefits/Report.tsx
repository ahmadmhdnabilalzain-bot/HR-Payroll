import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, StatTile } from "../ui/kit";
import { Money } from "../ui/Money";
import { Empty, PageHead } from "../ui/templates";
import { filsOf } from "./amount";
import { benefitReport, yearOf } from "./catalogue";
import s from "./benefits.module.css";
import { useBenWords } from "./words";

/** `#/benefits/report`: one row per catalogue line for this year. Every
 * figure is drawn by <Money> (masked while amounts are hidden); a
 * benefit with no value says "No value", not zero. */
export function ReportPage() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const w = useBenWords();
  const year = yearOf(data.people.asOf);
  const grades = new Map<string, number>();
  for (const x of data.people.people()) {
    const g = data.grades.of(x.id);
    if (g !== null) grades.set(x.id, g.grade);
  }
  const rep = benefitReport(state.benItems, state.benRecords, grades, year);
  return (
    <div>
      <PageHead title={w("reportTitle")} lede={w("reportLede",
        { year })} />
      {rep.rows.length === 0 ? <Empty title={w("noItems")} /> : (
        <>
          <div className={s.stats}>
            <StatTile flat label={w("total")}
              value={<Money value={filsOf(rep.totalFils)} size="md" />} />
          </div>
          <Card as="section" informational pad="md">
            <div className={s.scroll} role="region" tabIndex={0}
              aria-label={w("reportTitle")}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th scope="col">{w("colName")}</th>
                    <th scope="col">{w("colEligible")}</th>
                    <th scope="col">{w("colRequested")}</th>
                    <th scope="col">{w("colSigned")}</th>
                    <th scope="col">{w("colCost")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rep.rows.map((r) => (
                    <tr key={r.code}>
                      <td>{lang === "ar" ? r.nameAr : r.name}</td>
                      <td>{r.eligible}</td>
                      <td>{r.requested}</td>
                      <td>{r.signed}</td>
                      <td>{r.hasValue ? <Money value={filsOf(r.costFils)}
                        size="md" /> : w("noValue")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <p className={s.meta}>{w("whyFigure", { year })}</p>
        </>
      )}
      <p className={s.meta}>{w("demoNote")}</p>
    </div>
  );
}
