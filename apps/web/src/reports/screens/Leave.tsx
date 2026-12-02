import { useLocale } from "../../i18n/LocaleProvider";
import { dayCountVars } from "../../people/words";
import { ReportPage } from "../../ui/templates";
import { useReportCrumbs } from "../fmt";
import { useReportsSource } from "../load";

/** Days as everywhere else: "22½", or a dash for none. */
const n = (d: number): string => dayCountVars(d, "en").n;
const days = (d: number): string => d === 0 ? "-" : n(d);

/** Leave and absence this year: who has taken or is waiting on days. */
export function Leave() {
  const src = useReportsSource();
  const crumbs = useReportCrumbs();
  const { t } = useLocale();
  const rows = src.leave.map((x) => [x.name, x.department,
    n(x.annualLeft), days(x.annualTaken), days(x.sickDays),
    days(x.unpaidDays), days(x.waitingDays)]);
  return (
    <ReportPage framed crumbs={crumbs} title={t("swReports.lvTitle")}
      period={t("swReports.lvPeriod")}
      figure={{ label: t("swReports.lvFigure"),
        value: t("swReports.lvDays", { n: n(src.annualLeftTotal) }),
        explanation: src.explain["leave:annual-left"] }}
      columns={[{ label: t("swReports.shPerson") },
        { label: t("swReports.shDepartment") },
        { label: t("swReports.lvAnnualLeft"), end: true },
        { label: t("swReports.lvAnnualTaken"), end: true },
        { label: t("swReports.lvSick"), end: true },
        { label: t("swReports.lvUnpaid"), end: true },
        { label: t("swReports.lvWaiting"), end: true }]}
      rows={rows} csvName="leave-and-absence-2026.csv"
      note={t("swReports.lvNote", { others: src.leaveOthers })} />
  );
}
