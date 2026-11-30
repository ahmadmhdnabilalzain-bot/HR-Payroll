import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { KeyValues, PageFoot, PageHead } from "../ui/templates";
import { canAssignAny } from "./access";
import { lhref, LearnNav, Section, Strip, useExplainCtx } from "./bits";
import { enrolFigure } from "./explain";
import { durationText, passText, validityText } from "./fmt";
import { EnrolLine } from "./lines";
import { NotOpen } from "./NotOpen";
import { healthOf, rowsFor, tallyOf } from "./select";
import { useEnrolMe } from "./SelfEnrol";
import { useLearning } from "./store";
import s from "./learning.module.css";

/**
 * `#/learning/course/<id>`: one course, how it is taken, and who has
 * done it among the people the viewer may see (an employee sees their
 * own line only). A manager sees the team, HR and the General manager
 * everyone.
 */
export function CoursePage(p: { id: string }) {
  const { t, lang } = useLocale();
  const { view, viewer, ids } = useLearning();
  const c = useExplainCtx(t("learning.subjectCourse"));
  const enrol = useEnrolMe();
  const course = view.course(p.id);
  if (course === undefined) return <NotOpen missing />;
  const rows = rowsFor(view, ids).filter((e) => e.courseId === p.id);
  const x = tallyOf(view, rows);
  const mine = view.enrol(viewer.me, p.id);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="lc-h">
      <PageHead id="lc-h" title={course.title[lang]}
        lede={`${course.category[lang]} · ${course.provider}`}
        back={{ label: t("learning.catalogueTitle"),
          href: lhref("catalogue") }}
        actions={canAssignAny(viewer) ? (
          <a className={`${b.btn} ${b.primary}`}
            href={lhref("assign", p.id)}>{t("learning.assign")}</a>)
          : enrol(course)} />
      <LearnNav />
      <KeyValues items={[
        { label: t("learning.colKind"), value: course.mandatory
          ? t("learning.required") : t("learning.optional") },
        { label: t("learning.colDuration"),
          value: durationText(t, course.minutes) },
        { label: t("learning.colValidity"),
          value: validityText(t, course) },
        { label: t("learning.colPass"), value: passText(t, course) },
        { label: t("learning.colProvider"), value: course.provider },
        ...(mine === undefined ? [] : [{ label: t("learning.yourState"),
          value: t(`learning.h_${healthOf(view, mine)}`) }])]} />
      {rows.length > 0 && (
        <Strip items={[
          { label: t("learning.fig_total"), value: x.total,
            explain: enrolFigure(c, "total", rows) },
          { label: t("learning.fig_valid"), value: x.valid,
            explain: enrolFigure(c, "valid", rows) },
          { label: t("learning.fig_overdue"), value: x.overdue,
            explain: enrolFigure(c, "overdue", rows) }]} />)}
      <Section id="lc-people" title={t("learning.peopleOnCourse")}>
        {rows.length === 0 ? <p className={s.muted}>
          {t("learning.nobodyOnCourse")}</p> : (
          <ul className={s.list}>
            {rows.map((e) => <EnrolLine key={e.id} e={e} />)}
          </ul>)}
      </Section>
      <PageFoot />
    </section>
  );
}
