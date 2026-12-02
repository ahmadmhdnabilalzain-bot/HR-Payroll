import { useState } from "react";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { StatusChip, type KitTone } from "../ui/kit";
import { AlarmClock, BadgeCheck, CalendarDays, FileCheck2,
  ListChecks } from "../ui/kit/icons";
import { lhref, LearnNav, useExplainCtx } from "./bits";
import { CompleteForm } from "./CompleteForm";
import { enrolFigure, expiringFigure } from "./explain";
import { keyOf, type Enrol } from "./model";
import { NotOpen } from "./NotOpen";
import { expiringRows, type Health, healthOf, mineOf, pathProgress,
  tallyOf } from "./select";
import { useLearning } from "./store";
import { Block, Figures, RowList } from "./v2parts";
import v from "./v2.module.css";

/** The tint of each health word (the word always comes with it). */
const HEALTH: Record<Health, KitTone> = { valid: "positive",
  expiring: "attention", expired: "critical", review: "neutral",
  overdue: "critical", open: "neutral" };

function Row(p: { e: Enrol; open: boolean; onOpen(): void;
  onDone(): void }) {
  const { t, lang } = useLocale();
  const { view } = useLearning();
  const course = view.course(p.e.courseId);
  const h = healthOf(view, p.e);
  const todo = p.e.state === "assigned" || p.e.state === "declined";
  const day = p.e.state === "completed" ? p.e.expiresOn : p.e.dueOn;
  return (
    <li className={v.item}>
      <div className={v.row}>
        <span className={v.main}>
          <a className={v.link} href={itemHref("learning", keyOf(
            p.e.personId, p.e.courseId))}>{course?.title[lang] ??
            p.e.courseId}</a>
          <span className={v.sub}>
            {course?.mandatory ? t("learning.required")
              : t("learning.optional")}
            {day === null ? "" : ` · ${t(p.e.state === "completed"
              ? "learning.lapsesOn" : "learning.dueOn")} ${
              formatDate(day, lang)}`}
            {p.e.state === "review" && p.e.claim !== null
              ? ` · ${t("learning.proofSent", { name: p.e.claim.proof })}`
              : ""}</span>
          {p.e.state === "declined" && (
            <span className={v.sub} data-testid="decline-note">
              {t("learning.declinedBecause", { note: p.e.declineNote })}
            </span>)}
        </span>
        <span className={v.end}>
          <StatusChip tone={HEALTH[h]}>{t(`learning.h_${h}`)}</StatusChip>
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
    <section className={tpl.page} aria-labelledby="lm-h">
      <PageHead id="lm-h" title={t("learning.mineTitle")}
        lede={t("learning.mineLede")} />
      <LearnNav />
      <Figures items={[
        { label: t("learning.fig_total"), value: x.total,
          icon: ListChecks, explain: enrolFigure(c, "total", rows) },
        { label: t("learning.fig_overdue"), value: x.overdue,
          icon: AlarmClock, explain: enrolFigure(c, "overdue", rows) },
        { label: t("learning.fig_review"), value: x.review,
          icon: FileCheck2, explain: enrolFigure(c, "review", rows) },
        { label: t("learning.fig_valid"), value: x.valid,
          icon: BadgeCheck, explain: enrolFigure(c, "valid", rows) },
        { label: t("learning.fig_expiring", { days: 90 }),
          value: expiringRows(view, rows, 90).length,
          icon: CalendarDays,
          explain: expiringFigure(c, 90, rows) }]} />
      <Block id="lm-todo" title={t("learning.toDoTitle")}>
        {todo.length === 0 ? <Empty compact art="done"
          title={t("learning.toDoNone")} />
          : <RowList testId="mine-todo">{draw(todo, "t")}</RowList>}
        <a href={lhref("catalogue")}>{t("learning.browse")}</a>
      </Block>
      <Block id="lm-wait" title={t("learning.waitTitle")}>
        {wait.length === 0 ? <Empty compact art="inbox"
          title={t("learning.waitNone")} />
          : <RowList testId="mine-wait">{draw(wait, "w")}</RowList>}
      </Block>
      <Block id="lm-done" title={t("learning.doneTitle")}>
        {done.length === 0 ? <p className={v.muted}>
          {t("learning.doneNone")}</p>
          : <RowList testId="mine-done">{draw(done, "d")}</RowList>}
      </Block>
      <Block id="lm-paths" title={t("learning.pathsTitle")}>
        <RowList>
          {view.paths.map((pa) => pathProgress(view, viewer.me, pa))
            .filter((pp) => pp.started).map((pp) => (
              <li key={pp.path.id} className={v.item}>
                <div className={v.row}>
                  <a className={v.link} href={lhref("path", pp.path.id)}>
                    {pp.path.title[lang]}</a>
                  <span className={v.end}>{t("learning.pathYou",
                    { a: pp.done, b: pp.total })}</span>
                </div>
              </li>))}
        </RowList>
      </Block>
      <PageFoot />
    </section>
  );
}
