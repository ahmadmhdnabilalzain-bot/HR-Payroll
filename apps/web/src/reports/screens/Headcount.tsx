import { headsWithJoiners, joinersOf } from "../../demo/people-overlay";
import { useDemo } from "../../demo/state";
import { ReportPage, type Cell } from "../../ui/templates";
import { deptHrefByName } from "../dash/itemSeam";
import { turnoverText as turnover, useReportCrumbs } from "../fmt";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import { useReportsSource } from "../load";
import type { DeptHeads } from "../types";

const list = (names: string[], t: T): string => names.length === 0
  ? t("swReports.hcNobody") : names.join(", ");

/** Headcount and turnover for the year so far, by department. */
export function Headcount() {
  const src = useReportsSource();
  const crumbs = useReportCrumbs();
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const joiners = joinersOf(data, state);
  const heads = headsWithJoiners(src.departments, src.heads, joiners);
  const total = heads.total;
  const joinerNames = joiners.map((j) => j.upcoming
    ? t("swReports.hcStarts", { name: j.name,
      date: formatDate(j.startOn, lang) }) : j.name);
  const last = src.departments.length;
  const line = (d: DeptHeads): Cell[] => [d.name, d.start, d.joined,
    d.departed, d.now, turnover(d)];
  const rows = heads.rows.map(line);
  return (
    <ReportPage framed crumbs={crumbs} title={t("swReports.hcTitle")}
      period={t("swReports.hcPeriod")}
      figure={{ label: t("swReports.hcFigure"), value: src.turnover,
        explanation: src.explain["turnover:total"] }}
      explain={(r, c) => r !== last ? undefined : c === 4
        ? src.explain["headcount:now"] : c === 5
          ? src.explain["turnover:total"] : undefined}
      columns={[{ label: t("swReports.shDepartment") },
        { label: t("swReports.hcJan"), end: true },
        { label: t("swReports.hcJoined"), end: true },
        { label: t("swReports.hcLeft"), end: true },
        { label: t("swReports.hcNow"), end: true },
        { label: t("swReports.hcTurnover"), end: true }]}
      rows={rows} total={line(total)}
      rowHref={(r) => deptHrefByName(data.departments(),
        src.departments[r]?.name ?? "")}
      csvName="headcount-turnover-2026.csv"
      note={t("swReports.hcNote", {
        joined: list([...src.joiners, ...joinerNames], t),
        rest: list(src.leavers, t) })} />
  );
}
