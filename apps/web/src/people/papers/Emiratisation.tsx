import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { ReportPage } from "../../ui/templates";
import s from "./papers.module.css";
import { usePapers } from "./usePapers";

/** P45: headcount by nationality only. No target, rate or status. */
export function Emiratisation() {
  const p = usePapers();
  const { t } = useLocale();
  const n = p.data.papers.nationalities();
  const max = Math.max(1, ...n.rows.map((r) => r.count));
  return (
    <ReportPage title={t("swRequests.emTitle")}
      period={t("swRequests.emPeriod",
        { date: formatDate(n.asOf, p.lang) })}
      figure={{ label: t("swRequests.emFigure"),
        value: <span className={s.big}>
          {t("swRequests.emOf", { n: n.uaeNationals,
            total: n.headcount })}</span> }}
      columns={[{ label: t("swRequests.colNationality") },
        { label: t("swRequests.emColPeople"), end: true }]}
      rows={[...n.rows.map((r) => [r.name, String(r.count)]),
        [t("swRequests.emTotal"), String(n.headcount)]]}
      bars={[...n.rows.map((r) => Math.round(r.count * 1000 / max)), 0]}
      note={t("swRequests.emNote", { text: n.headcountText,
        label: n.label })}
      csvName="headcount-by-nationality.csv" />
  );
}
