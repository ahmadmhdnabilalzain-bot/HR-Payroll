import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { canAssignAny, canSeePerson } from "./access";
import { lhref, LearnNav, Section, Strip, useExplainCtx } from "./bits";
import { Decide } from "./Decide";
import { enrolFigure, expiringFigure, rateFigure } from "./explain";
import { EnrolLine } from "./lines";
import { NotOpen } from "./NotOpen";
import { expiringRows, mineOf, pathProgress, tallyOf } from "./select";
import { useLearning } from "./store";
import s from "./learning.module.css";

/**
 * `#/learning/person/<id>`: one person's learning, for someone who may
 * see it (the person, their manager, HR, the General manager). Anyone
 * else gets "not available", the same as a person who is not there.
 */
export function PersonPage(p: { id: string }) {
  const { t, lang } = useLocale();
  const { view, viewer } = useLearning();
  const who = view.person(p.id);
  const c = useExplainCtx(who?.name[lang] ?? "");
  if (who === undefined || !canSeePerson(viewer, p.id)) {
    return <NotOpen missing />;
  }
  const rows = mineOf(view, p.id);
  const x = tallyOf(view, rows);
  const certs = view.certs.filter((k) => k.personId === p.id);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="lh-h">
      <PageHead id="lh-h" title={t("learning.personTitle",
        { name: who.name[lang] })} lede={who.role[lang]}
      back={{ label: t("learning.title"), href: lhref() }}
      actions={canAssignAny(viewer) && p.id !== viewer.me ? (
        <a className={`${b.btn} ${b.secondary}`}
          href={lhref("assign")}>{t("learning.assign")}</a>) : undefined} />
      <LearnNav />
      <Strip items={[
        { label: t("learning.fig_total"), value: x.total,
          explain: enrolFigure(c, "total", rows) },
        { label: t("learning.fig_rate"), value: `${String(x.rate)}%`,
          explain: rateFigure(c, rows) },
        { label: t("learning.fig_overdue"), value: x.overdue,
          explain: enrolFigure(c, "overdue", rows) },
        { label: t("learning.fig_expiring", { days: 90 }),
          value: expiringRows(view, rows, 90).length,
          explain: expiringFigure(c, 90, rows) }]} />
      <Section id="lh-list" title={t("learning.coursesTitle")}>
        <ul className={s.list} data-testid="person-list">
          {rows.map((e) => (
            <li key={e.id}>
              <ul className={s.list}><EnrolLine e={e} /></ul>
              {e.state === "review" && <Decide personId={e.personId}
                courseId={e.courseId} />}
            </li>))}
        </ul>
      </Section>
      <Section id="lh-paths" title={t("learning.pathsTitle")}>
        <ul className={s.list}>
          {view.paths.map((pa) => pathProgress(view, p.id, pa))
            .filter((pp) => pp.started).map((pp) => (
              <li key={pp.path.id} className={s.line}>
                <a href={lhref("path", pp.path.id)}>
                  {pp.path.title[lang]}</a>
                <span className={s.end}>{t("learning.pathYou",
                  { a: pp.done, b: pp.total })}</span>
              </li>))}
        </ul>
      </Section>
      <Section id="lh-certs" title={t("learning.certsTitle")}>
        {certs.length === 0 ? <p className={s.muted}>
          {t("learning.certsNone")}</p> : (
          <ul className={s.list}>
            {certs.map((k) => (
              <li key={k.id} className={s.line}>
                <span className={s.main}>{k.title}
                  <span className={s.sub}>{`${t("learning.issuedOn")} ${
                    formatDate(k.issuedOn, lang)}`}</span></span>
                <span className={s.end}>{k.expiresOn === null
                  ? t("learning.noLapse") : `${t("learning.lapsesOn")} ${
                    formatDate(k.expiresOn, lang)}`}</span>
              </li>))}
          </ul>)}
      </Section>
      <PageFoot />
    </section>
  );
}
