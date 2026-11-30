import { Explainable } from "../components/explain";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { canAssignAny } from "./access";
import { Bar, HealthPill, lhref, LearnNav, Section, useExplainCtx }
  from "./bits";
import { pathFigure } from "./explain";
import { durationText } from "./fmt";
import { NotOpen } from "./NotOpen";
import { healthOf, onPath, pathProgress } from "./select";
import { useLearning } from "./store";
import s from "./learning.module.css";

/**
 * `#/learning/path/<id>`: the courses of a path in the order they are
 * taken, the viewer's own state on each, and, for HR and managers, how
 * far each person they may see has got.
 */
export function PathPage(p: { id: string }) {
  const { t, lang } = useLocale();
  const { view, viewer, ids } = useLearning();
  const c = useExplainCtx(t("learning.subjectMe"));
  const path = view.path(p.id);
  if (path === undefined) return <NotOpen missing />;
  const mine = pathProgress(view, viewer.me, path);
  const people = onPath(view, ids, path).filter((x) =>
    x.personId !== viewer.me);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="lq-h">
      <PageHead id="lq-h" title={path.title[lang]}
        lede={path.about[lang]}
        back={{ label: t("learning.pathsTitle"), href: lhref("paths") }}
        actions={canAssignAny(viewer) ? (
          <a className={`${b.btn} ${b.primary}`}
            href={lhref("assign", "path", path.id)}>
            {t("learning.assignPath")}</a>) : undefined} />
      <LearnNav />
      <Section id="lq-steps" title={t("learning.pathOrder")}>
        <ol className={s.list}>
          {path.courseIds.map((id, i) => {
            const course = view.course(id);
            const e = view.enrol(viewer.me, id);
            return (
              <li key={id} className={s.line}>
                <span className={s.main}>
                  <a href={lhref("course", id)}>{`${String(i + 1)}. ${
                    course?.title[lang] ?? id}`}</a>
                  <span className={s.sub}>{course === undefined ? ""
                    : durationText(t, course.minutes)}</span>
                </span>
                <span className={s.end}>{e === undefined
                  ? t("learning.notAssigned")
                  : <HealthPill h={healthOf(view, e)} />}</span>
              </li>);
          })}
        </ol>
        {mine.started && (
          <p><Explainable explanation={pathFigure(c, path.id, viewer.me,
            mine.inDate)}>{t("learning.pathYou", { a: mine.done,
            b: mine.total })}</Explainable></p>)}
      </Section>
      {people.length > 0 && (
        <Section id="lq-people" title={t("learning.pathPeopleTitle")}>
          <ul className={s.list} data-testid="path-people">
            {people.map((x) => (
              <li key={x.personId} className={s.line}>
                <a href={lhref("person", x.personId)}>
                  {view.person(x.personId)?.name[lang]}</a>
                <span className={s.end}>
                  <Bar pct={Math.round(100 * x.done / x.total)}
                    label={t("learning.pathYou", { a: x.done,
                      b: x.total })} />
                  {t("learning.pathYou", { a: x.done, b: x.total })}
                </span>
              </li>))}
          </ul>
        </Section>)}
      <PageFoot />
    </section>
  );
}
