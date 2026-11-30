import { useLocale } from "../i18n/LocaleProvider";
import { PageFoot, PageHead } from "../ui/templates";
import { LearnNav, lhref, Strip, useExplainCtx } from "./bits";
import { Decide } from "./Decide";
import { enrolFigure } from "./explain";
import { EnrolLine } from "./lines";
import { NotOpen } from "./NotOpen";
import { reviewRows, rowsFor } from "./select";
import { useLearning } from "./store";
import s from "./learning.module.css";

/**
 * `#/learning/review`: completions waiting to be confirmed. HR and the
 * General manager see everyone's; a manager sees their team's. Each is
 * confirmed or declined in place, with the proof in front of the
 * decider. This list is its own: it is never part of HR's "Waiting for
 * a decision".
 */
export function Review() {
  const { t } = useLocale();
  const { view, viewer, ids } = useLearning();
  const c = useExplainCtx(t(viewer.role === "manager"
    ? "learning.subjectTeam" : "learning.subjectCompany"));
  if (viewer.role === "employee" || viewer.role === "it") {
    return <NotOpen />;
  }
  const rows = rowsFor(view, ids);
  const wait = reviewRows(view, rows);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="lr-h">
      <PageHead id="lr-h" title={t("learning.reviewTitle")}
        lede={t("learning.reviewLede")}
        back={{ label: t("learning.title"), href: lhref() }} />
      <LearnNav />
      <Strip items={[{ label: t("learning.fig_review"),
        value: wait.length, explain: enrolFigure(c, "review", rows) }]} />
      {wait.length === 0 ? <p className={s.muted} data-testid="review-none">
        {t("learning.reviewNone")}</p> : (
        <ul className={s.list} data-testid="review-list">
          {wait.map((e) => (
            <li key={e.id}>
              <ul className={s.list}><EnrolLine e={e} /></ul>
              <Decide personId={e.personId} courseId={e.courseId} />
            </li>))}
        </ul>)}
      <PageFoot />
    </section>
  );
}
