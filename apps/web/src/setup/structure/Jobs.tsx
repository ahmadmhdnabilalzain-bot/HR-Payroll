import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { RecordTabs } from "../../ui/templates";
import type { StructureData } from "./data";
import { Rows, useMaySeePay } from "./ui";

/** S01: the jobs in use and the pay grades behind them. */
export function Jobs(p: { d: StructureData }) {
  const { d } = p;
  const pay = useMaySeePay();
  const { t } = useLocale();
  const grade = (n: number) => d.grades.find((g) => g.grade === n)!;
  const people = d.jobs.reduce((n, j) => n + j.holderIds.length, 0);
  return (
    <RecordTabs title={t("swSetup.jbTitle")}
      lede={t("swSetup.jbLede")}
      stats={[{ label: t("swSetup.jbJobs"), value: String(d.jobs.length) },
        { label: t("swSetup.jbGrades"), value: String(d.grades.length) },
        { label: t("swSetup.jbPeopleInJob"), value: String(people) }]}
      tabs={[
        { id: "jobs", label: t("swSetup.jbJobs"), render: () => (
          <Rows label={t("swSetup.jbJobs")} rows={d.jobs.map((j) => ({ key:
            j.jobKey,
            title: j.title,
            help: t("swSetup.jbHelp", { dept: j.departmentText,
              grades: j.display.grades, headcount: j.display.headcount }),
            value: pay ? (
              <span>
                <Money value={grade(j.gradeMin).basicMin} size="sm" />
                {` ${t("swSetup.jbTo")} `}
                <Money value={grade(j.gradeMax).basicMax} size="sm" />
              </span>) : t("swSetup.jbNoPay") }))} />) },
        { id: "grades", label: t("swSetup.jbGrades"), render: () => (
          <Rows label={t("swSetup.jbGrades")} rows={d.grades.map((g) => ({
            key: String(g.grade), title: t("swSetup.jbGrade", { n: g.grade }),
            help: pay ? (
              <span>{g.display.headcount}. {t("swSetup.jbTransport")}{" "}
                <Money value={g.transport} size="sm" />{" "}
                {t("swSetup.jbAMonth")}</span>)
              : g.display.headcount,
            value: pay ? (
              <span>
                <Money value={g.basicMin} size="sm" />
                {` ${t("swSetup.jbTo")} `}
                <Money value={g.basicMax} size="sm" />
              </span>) : t("swSetup.jbNoPay") }))} />) },
      ]} />
  );
}
