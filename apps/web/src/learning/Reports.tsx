import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { DownloadDoc } from "../ui/DownloadDoc";
import { PageFoot, PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { AlarmClock, BarChart3, CalendarDays, Target } from "../ui/kit/icons";
import { LearnNav, lhref, useExplainCtx } from "./bits";
import { reportDoc } from "./doc";
import { enrolFigure, expiringFigure, rateFigure } from "./explain";
import { NotOpen } from "./NotOpen";
import { byCourse, byDepartment, expiringRows, overdueRows, rowsFor,
  tallyOf, type Tally } from "./select";
import { useLearning } from "./store";
import { Block, Figures, Person, RowList } from "./v2parts";
import v from "./v2.module.css";

function TallyHead() {
  const { t } = useLocale();
  return (
    <>
      <th scope="col">{t("learning.colEnrolments")}</th>
      <th scope="col">{t("learning.colInDate")}</th>
      <th scope="col">{t("learning.colReview")}</th>
      <th scope="col">{t("learning.colOverdue")}</th>
      <th scope="col">{t("learning.colLapsed")}</th>
      <th scope="col">{t("learning.colRate")}</th>
    </>
  );
}

function TallyCells(p: { x: Tally }) {
  return (
    <>
      <td>{p.x.total}</td><td>{p.x.valid}</td><td>{p.x.review}</td>
      <td>{p.x.overdue}</td><td>{p.x.expired}</td>
      <td>{`${String(p.x.rate)}%`}</td>
    </>
  );
}

/**
 * `#/learning/reports`: completion by course and by department, what is
 * overdue and what lapses within 90 days, over the people the viewer may
 * see. The PDF, CSV and Excel files are made from the same rows as the
 * tables. No cost or price anywhere: a course has none.
 */
export function Reports() {
  const { t, lang } = useLocale();
  const { view, viewer, ids } = useLearning();
  const team = viewer.role === "manager";
  const label = t(team ? "learning.subjectTeam" : "learning.subjectCompany");
  const c = useExplainCtx(label);
  if (viewer.role === "employee" || viewer.role === "it") {
    return <NotOpen />;
  }
  const rows = rowsFor(view, ids);
  const x = tallyOf(view, rows);
  const late = overdueRows(view, rows);
  const soon = expiringRows(view, rows, 90);
  return (
    <section className={tpl.page} aria-labelledby="lx-h">
      <PageHead id="lx-h" title={t("learning.reportTitle")}
        lede={t("learning.reportLede")}
        back={{ label: t("learning.title"), href: lhref() }}
        actions={<DownloadDoc filename="learning-report"
          doc={() => reportDoc({ t, lang, view, rows,
            scopeLabel: label })} />} />
      <LearnNav />
      <Figures items={[
        { label: t("learning.fig_total"), value: x.total,
          icon: BarChart3, explain: enrolFigure(c, "total", rows) },
        { label: t("learning.fig_rate"), value: `${String(x.rate)}%`,
          icon: Target, explain: rateFigure(c, rows) },
        { label: t("learning.fig_overdue"), value: x.overdue,
          icon: AlarmClock, explain: enrolFigure(c, "overdue", rows) },
        { label: t("learning.fig_expiring", { days: 90 }),
          value: soon.length, icon: CalendarDays,
          explain: expiringFigure(c, 90, rows) }]} />
      <Block id="lx-course" title={t("learning.byCourse")}>
        <div className={v.region} role="region" tabIndex={0}
          aria-labelledby="lx-course">
          <table className={v.table} data-testid="report-course">
            <caption className="visually-hidden">
              {t("learning.byCourse")}</caption>
            <thead><tr><th scope="col">{t("learning.colCourse")}</th>
              <TallyHead /></tr></thead>
            <tbody>
              {byCourse(view, rows).map((g) => (
                <tr key={g.key.id}>
                  <td><a href={lhref("course", g.key.id)}>
                    {g.key.title[lang]}</a></td>
                  <TallyCells x={g.tally} /></tr>))}
            </tbody>
          </table>
        </div>
      </Block>
      <Block id="lx-dept" title={t("learning.byDept")}>
        <div className={v.region} role="region" tabIndex={0}
          aria-labelledby="lx-dept">
          <table className={v.table} data-testid="report-dept">
            <caption className="visually-hidden">
              {t("learning.byDept")}</caption>
            <thead><tr><th scope="col">{t("learning.colDept")}</th>
              <TallyHead /></tr></thead>
            <tbody>
              {byDepartment(view, rows).map((g) => (
                <tr key={g.key}>
                  <td>{view.person(g.rows[0]?.personId ?? "")
                    ?.department[lang]}</td>
                  <TallyCells x={g.tally} /></tr>))}
            </tbody>
          </table>
        </div>
      </Block>
      <Block id="lx-late" title={t("learning.overdueTitle")}>
        {late.length === 0 ? <p className={v.muted}>
          {t("learning.overdueNone")}</p> : (
          <RowList>
            {late.map((e) => (
              <li key={e.id} className={v.item}>
                <div className={v.row}>
                  <Person id={e.personId} name={view.person(e.personId)
                    ?.name[lang] ?? ""} href={lhref("person", e.personId)} />
                  <span className={v.end}>{`${view.course(e.courseId)
                    ?.title[lang] ?? ""} · ${t("learning.dueOn")} ${
                    formatDate(e.dueOn ?? view.asOf, lang)}`}</span>
                </div>
              </li>))}
          </RowList>)}
      </Block>
      <Block id="lx-soon" title={t("learning.expiringTitle")}>
        {soon.length === 0 ? <p className={v.muted}>
          {t("learning.expiringNone")}</p> : (
          <RowList>
            {soon.map((r) => (
              <li key={r.enrol.id} className={v.item}>
                <div className={v.row}>
                  <Person id={r.enrol.personId} name={view.person(
                    r.enrol.personId)?.name[lang] ?? ""}
                  href={lhref("person", r.enrol.personId)} />
                  <span className={v.end}>{`${r.course.title[lang]} · ${
                    t("learning.lapsesOn")} ${formatDate(r.until, lang)}`}
                  </span>
                </div>
              </li>))}
          </RowList>)}
      </Block>
      <PageFoot />
    </section>
  );
}
