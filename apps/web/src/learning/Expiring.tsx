import { useState } from "react";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { canAssignAny } from "./access";
import { useLearnDo } from "./actions";
import { LearnNav, lhref, Refusal, Section, Strip, useExplainCtx }
  from "./bits";
import { checkNudge, type Problem } from "./check";
import { expiringFigure } from "./explain";
import { NotOpen } from "./NotOpen";
import { expiringCerts, expiringRows, rowsFor, WINDOWS, type Expiring }
  from "./select";
import { useLearning } from "./store";
import s from "./learning.module.css";

function Row(p: { x: Expiring }) {
  const { t, lang } = useLocale();
  const { view, viewer } = useLearning();
  const act = useLearnDo();
  const [problem, setProblem] = useState<Problem | null>(null);
  const e = p.x.enrol;
  const sent = view.nudges.find((n) => n.personId === e.personId &&
    n.courseId === e.courseId);
  const remind = (): void => {
    const bad = checkNudge(viewer, view, e.personId, e.courseId);
    setProblem(bad);
    if (bad === null) {
      act({ kind: "nudge", personId: e.personId, courseId: e.courseId },
        "learning.toastNudged", { course: p.x.course.title[lang] });
    }
  };
  return (
    <li>
      <div className={s.line}>
        <span className={s.main}>
          <a href={lhref("person", e.personId)}>
            {view.person(e.personId)?.name[lang]}</a>
          <span className={s.sub}>{p.x.course.title[lang]}
            {` · ${t("learning.lapsesOn")} ${formatDate(p.x.until, lang)}`}
          </span>
        </span>
        <span className={s.end}>
          <span>{p.x.days < 0 ? t("learning.lapsedAgo", { count: -p.x.days })
            : t("learning.daysLeft", { count: p.x.days })}</span>
          {sent !== undefined && <span data-testid="nudge-sent">
            {t("learning.nudgeQueued", { day: formatDate(sent.on, lang) })}
          </span>}
          {e.personId !== viewer.me && !viewer.readOnly && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={remind} aria-label={t("learning.remindFor", {
                name: view.person(e.personId)?.name[lang] ?? "" })}>
              {t("learning.remind")}</button>)}
          {p.x.days < 0 && canAssignAny(viewer) && (
            <a className={`${b.btn} ${b.secondary}`}
              href={lhref("assign", e.courseId)}>
              {t("learning.assignAgain")}</a>)}
        </span>
      </div>
      <Refusal problem={problem} />
    </li>
  );
}

/**
 * `#/learning/expiring`: required trainings that lapse within 30, 60 or
 * 90 days of the demo's today (or already have), soonest first, and
 * certificates on file that lapse in the same window. "Send reminder"
 * queues a note to the person's in-app inbox (nothing leaves the
 * demo) and is written to the audit trail.
 */
export function ExpiringPage() {
  const { t, lang } = useLocale();
  const { view, viewer, ids } = useLearning();
  const c = useExplainCtx(t(viewer.role === "manager"
    ? "learning.subjectTeam" : "learning.subjectCompany"));
  const [win, setWin] = useState<number>(30);
  if (viewer.role === "employee" || viewer.role === "it") {
    return <NotOpen />;
  }
  const rows = rowsFor(view, ids);
  const list = expiringRows(view, rows, win);
  const certs = expiringCerts(view, ids, win);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="le-h">
      <PageHead id="le-h" title={t("learning.expiringTitle")}
        lede={t("learning.expiringLede")}
        back={{ label: t("learning.title"), href: lhref() }} />
      <LearnNav />
      <Strip items={WINDOWS.map((w) => ({ label: t("learning.fig_expiring",
        { days: w }), value: expiringRows(view, rows, w).length,
      explain: expiringFigure(c, w, rows) }))} />
      <div role="group" aria-label={t("learning.window")} className={s.row}>
        {WINDOWS.map((w) => (
          <button key={w} type="button" aria-pressed={win === w}
            className={`${b.btn} ${win === w ? b.primary : b.secondary}`}
            onClick={() => setWin(w)}>
            {t("learning.withinDays", { days: w })}</button>))}
      </div>
      <Section id="le-list"
        title={t("learning.expiringListTitle")}>
        {list.length === 0 ? <p className={s.muted}>
          {t("learning.expiringNone")}</p> : (
          <ul className={s.list} data-testid="expiring-list">
            {list.map((x) => <Row key={x.enrol.id} x={x} />)}
          </ul>)}
      </Section>
      <Section id="le-certs" title={t("learning.certsLapsingTitle")}>
        {certs.length === 0 ? <p className={s.muted}>
          {t("learning.certsLapsingNone")}</p> : (
          <ul className={s.list}>
            {certs.map(({ cert, days }) => (
              <li key={cert.id} className={s.line}>
                <span className={s.main}>
                  <a href={lhref("person", cert.personId)}>
                    {view.person(cert.personId)?.name[lang]}</a>
                  <span className={s.sub}>{cert.title}</span>
                </span>
                <span className={s.end}>{days < 0
                  ? t("learning.lapsedAgo", { count: -days })
                  : t("learning.daysLeft", { count: days })}</span>
              </li>))}
          </ul>)}
      </Section>
      <PageFoot />
    </section>
  );
}
