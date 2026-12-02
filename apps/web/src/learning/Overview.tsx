import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { lhref, LearnNav, Section, Strip, useExplainCtx } from "./bits";
import { enrolFigure, expiringFigure, rateFigure } from "./explain";
import { EnrolLine } from "./lines";
import { TeamTable } from "./TeamTable";
import { expiringRows, overdueRows, reviewRows, rowsFor, tallyOf }
  from "./select";
import { useLearning } from "./store";
import { canAssignAny } from "./access";
import s from "./learning.module.css";

/**
 * `#/learning`: HR's and the General manager's company overview, and a
 * manager's team overview. First the figures (each opens its working),
 * then the three short lists that need a person: completions waiting
 * to be confirmed, what is overdue and what lapses within 30 days.
 */
export function Overview() {
  const { t } = useLocale();
  const { view, viewer, ids } = useLearning();
  const team = viewer.role === "manager";
  const c = useExplainCtx(t(team ? "learning.subjectTeam"
    : "learning.subjectCompany"));
  const rows = rowsFor(view, ids);
  const x = tallyOf(view, rows);
  const soon = expiringRows(view, rows, 30);
  const wait = reviewRows(view, rows);
  const late = overdueRows(view, rows);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="lo-h">
      <PageHead id="lo-h" title={t(team ? "learning.titleTeam"
        : "learning.title")} lede={t(team ? "learning.ledeTeam"
        : "learning.lede")} actions={canAssignAny(viewer) ? (
        <a className={`${b.btn} ${b.primary}`} href={lhref("assign")}>
          {t("learning.assign")}</a>) : undefined} />
      <LearnNav />
      <Strip items={[
        { label: t("learning.fig_people"), value: ids.size,
          href: lhref("reports") },
        { label: t("learning.fig_total"), value: x.total,
          explain: enrolFigure(c, "total", rows) },
        { label: t("learning.fig_rate"), value: `${String(x.rate)}%`,
          explain: rateFigure(c, rows) },
        { label: t("learning.fig_overdue"), value: x.overdue,
          explain: enrolFigure(c, "overdue", rows) },
        { label: t("learning.fig_review"), value: x.review,
          explain: enrolFigure(c, "review", rows) },
        { label: t("learning.fig_expiring", { days: 30 }),
          value: soon.length, explain: expiringFigure(c, 30, rows) }]} />
      <Section id="lo-wait" title={t("learning.reviewTitle")}>
        {wait.length === 0 ? <p className={s.muted}>
          {t("learning.reviewNone")}</p> : (
          <ul className={s.list} data-testid="overview-review">
            {wait.slice(0, 5).map((e) => <EnrolLine key={e.id} e={e} />)}
          </ul>)}
        <a href={lhref("review")}>{t("learning.seeAll")}</a>
      </Section>
      <Section id="lo-late" title={t("learning.overdueTitle")}>
        {late.length === 0 ? <p className={s.muted}>
          {t("learning.overdueNone")}</p> : (
          <ul className={s.list}>
            {late.slice(0, 5).map((e) => <EnrolLine key={e.id} e={e} />)}
          </ul>)}
        <a href={lhref("reports")}>{t("learning.seeReport")}</a>
      </Section>
      <Section id="lo-soon" title={t("learning.expiringTitle")}>
        {soon.length === 0 ? <p className={s.muted}>
          {t("learning.expiringNone")}</p> : (
          <ul className={s.list}>
            {soon.slice(0, 5).map((r) => <EnrolLine key={r.enrol.id}
              e={r.enrol} day={r.until} />)}
          </ul>)}
        <a href={lhref("expiring")}>{t("learning.seeAll")}</a>
      </Section>
      <TeamTable />
      <PageFoot />
    </section>
  );
}
