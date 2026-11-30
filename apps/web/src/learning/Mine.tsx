import { useState } from "react";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { HealthPill, lhref, LearnNav, Section, Strip, useExplainCtx }
  from "./bits";
import { CompleteForm } from "./CompleteForm";
import { enrolFigure, expiringFigure } from "./explain";
import { keyOf, type Enrol } from "./model";
import { NotOpen } from "./NotOpen";
import { expiringRows, healthOf, mineOf, pathProgress, tallyOf }
  from "./select";
import { useLearning } from "./store";
import s from "./learning.module.css";

function Row(p: { e: Enrol; open: boolean; onOpen(): void;
  onDone(): void }) {
  const { t, lang } = useLocale();
  const { view } = useLearning();
  const course = view.course(p.e.courseId);
  const h = healthOf(view, p.e);
  const todo = p.e.state === "assigned" || p.e.state === "declined";
  const day = p.e.state === "completed" ? p.e.expiresOn : p.e.dueOn;
  return (
    <li>
      <div className={s.line}>
        <span className={s.main}>
          <a href={itemHref("learning", keyOf(p.e.personId,
            p.e.courseId))}>{course?.title[lang] ?? p.e.courseId}</a>
          <span className={s.sub}>
            {course?.mandatory ? t("learning.required")
              : t("learning.optional")}
            {day === null ? "" : ` · ${t(p.e.state === "completed"
              ? "learning.lapsesOn" : "learning.dueOn")} ${
              formatDate(day, lang)}`}
            {p.e.state === "review" && p.e.claim !== null
              ? ` · ${t("learning.proofSent", { name: p.e.claim.proof })}`
              : ""}</span>
          {p.e.state === "declined" && (
            <span className={s.sub} data-testid="decline-note">
              {t("learning.declinedBecause", { note: p.e.declineNote })}
            </span>)}
        </span>
        <span className={s.end}>
          <HealthPill h={h} />
          {todo && !p.open && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              aria-label={t("learning.completeFor", { course:
                course?.title[lang] ?? "" })} onClick={p.onOpen}>
              {t("learning.markComplete")}</button>)}
        </span>
      </div>
      {todo && p.open && <CompleteForm courseId={p.e.courseId}
        onDone={p.onDone} />}
    </li>
  );
}

/**
 * `#/learning/mine`: My learning. What is assigned to the person (and
 * what they enrolled on), with "Mark complete" and proof, what waits
 * for a manager or HR to confirm, what is complete and when it lapses,
 * and how far along each learning path they are.
 */
export function Mine() {
  const { t, lang } = useLocale();
  const { view, viewer } = useLearning();
  const c = useExplainCtx(t("learning.subjectMe"));
  const [open, setOpen] = useState<string | null>(null);
  if (viewer.role === "it") return <NotOpen />;
  const rows = mineOf(view, viewer.me);
  const x = tallyOf(view, rows);
  const group = (f: (e: Enrol) => boolean): Enrol[] => rows.filter(f);
  const todo = group((e) => e.state === "assigned" || e.state === "declined");
  const wait = group((e) => e.state === "review");
  const done = group((e) => e.state === "completed");
  const draw = (list: Enrol[], id: string) => list.map((e) => (
    <Row key={e.id} e={e} open={open === id + e.id}
      onOpen={() => setOpen(id + e.id)} onDone={() => setOpen(null)} />));
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="lm-h">
      <PageHead id="lm-h" title={t("learning.mineTitle")}
        lede={t("learning.mineLede")} />
      <LearnNav />
      <Strip items={[
        { label: t("learning.fig_total"), value: x.total,
          explain: enrolFigure(c, "total", rows) },
        { label: t("learning.fig_overdue"), value: x.overdue,
          explain: enrolFigure(c, "overdue", rows) },
        { label: t("learning.fig_review"), value: x.review,
          explain: enrolFigure(c, "review", rows) },
        { label: t("learning.fig_valid"), value: x.valid,
          explain: enrolFigure(c, "valid", rows) },
        { label: t("learning.fig_expiring", { days: 90 }),
          value: expiringRows(view, rows, 90).length,
          explain: expiringFigure(c, 90, rows) }]} />
      <Section id="lm-todo" title={t("learning.toDoTitle")}>
        {todo.length === 0 ? <p className={s.muted}>
          {t("learning.toDoNone")}</p>
          : <ul className={s.list} data-testid="mine-todo">
            {draw(todo, "t")}</ul>}
        <a href={lhref("catalogue")}>{t("learning.browse")}</a>
      </Section>
      <Section id="lm-wait" title={t("learning.waitTitle")}>
        {wait.length === 0 ? <Empty compact
          title={t("learning.waitNone")} />
          : <ul className={s.list} data-testid="mine-wait">
            {draw(wait, "w")}</ul>}
      </Section>
      <Section id="lm-done" title={t("learning.doneTitle")}>
        {done.length === 0 ? <p className={s.muted}>
          {t("learning.doneNone")}</p>
          : <ul className={s.list} data-testid="mine-done">
            {draw(done, "d")}</ul>}
      </Section>
      <Section id="lm-paths" title={t("learning.pathsTitle")}>
        <ul className={s.list}>
          {view.paths.map((pa) => pathProgress(view, viewer.me, pa))
            .filter((pp) => pp.started).map((pp) => (
              <li key={pp.path.id} className={s.line}>
                <a href={lhref("path", pp.path.id)}>
                  {pp.path.title[lang]}</a>
                <span className={s.end}>{t("learning.pathYou",
                  { a: pp.done, b: pp.total })}</span>
              </li>))}
        </ul>
      </Section>
      <PageFoot />
    </section>
  );
}
