import { formatDate } from "../i18n/format";
import type { T } from "../i18n/t";
import type { Lang } from "../i18n/types";
import type { PdfDoc } from "../pdf/types";
import type { Enrol, LearnView } from "./model";
import { byCourse, byDepartment, expiringRows, overdueRows, tallyOf,
  WINDOWS } from "./select";

/**
 * The Learning report as data: one builder for the PDF, the CSV and the
 * Excel file (DownloadDoc reads the same PdfDoc), so the files and the
 * screen show the same figures. Built over the viewer's scope, so a
 * file never holds more than the screen may show. No amount appears:
 * a course has no cost.
 */
export interface DocCtx { t: T; lang: Lang; view: LearnView;
  rows: readonly Enrol[]; scopeLabel: string }

const pct = (n: number): string => `${String(n)}%`;

function tallyColumns(c: DocCtx): string[] {
  return [c.t("learning.colEnrolments"), c.t("learning.colInDate"),
    c.t("learning.colReview"), c.t("learning.colOverdue"),
    c.t("learning.colLapsed"), c.t("learning.colRate")];
}

const tallyCells = (x: ReturnType<typeof tallyOf>): (string | number)[] =>
  [x.total, x.valid, x.review, x.overdue, x.expired, pct(x.rate)];

export function reportDoc(c: DocCtx): PdfDoc {
  const { t, lang, view, rows } = c;
  const name = (id: string): string => view.person(id)?.name[lang] ?? id;
  const dept = (id: string): string => view.person(id)?.department[lang]
    ?? "";
  const day = (iso: string): string => formatDate(iso, lang);
  const title = (id: string): string => view.course(id)?.title[lang] ?? id;
  const all = tallyOf(view, rows);
  const soon = expiringRows(view, rows, 90);
  return { kind: "report", landscape: true,
    title: t("learning.reportTitle"), subtitle: c.scopeLabel,
    meta: [[t("learning.xAsOf"), day(view.asOf)],
      [t("learning.fig_total"), all.total],
      [t("learning.fig_rate"), pct(all.rate)],
      [t("learning.fig_overdue"), all.overdue],
      [t("learning.fig_expiring", { days: 90 }), soon.length]],
    sections: [
      { heading: t("learning.byCourse"), table: { columns: [
        t("learning.colCourse"), ...tallyColumns(c)],
      rows: byCourse(view, rows).map((g) => [g.key.title[lang],
        ...tallyCells(g.tally)]) } },
      { heading: t("learning.byDept"), table: { columns: [
        t("learning.colDept"), ...tallyColumns(c)],
      rows: byDepartment(view, rows).map((g) => [dept(g.rows[0]?.personId
        ?? ""), ...tallyCells(g.tally)]) } },
      { heading: t("learning.overdueTitle"), table: { columns: [
        t("learning.colPerson"), t("learning.colCourse"),
        t("learning.colDue")], rows: overdueRows(view, rows).map((e) =>
        [name(e.personId), title(e.courseId), day(e.dueOn ?? view.asOf)]) } },
      { heading: t("learning.expiringTitle"), table: { columns: [
        t("learning.colPerson"), t("learning.colCourse"),
        t("learning.colLapses"), t("learning.colDays")],
      rows: soon.map((x) => [name(x.enrol.personId), x.course.title[lang],
        day(x.until), x.days]) } },
      { heading: t("learning.aboutTitle"), paragraphs: [
        t("learning.aboutReport", { w: WINDOWS.join(", ") })] }],
  };
}
