import type { ReactNode } from "react";
import {
  APPR_STAGES,
  apprNextStage,
  apprShiftDates,
  type ApprCycleSpec,
} from "../../demo/data/appraisal-rules";
import { formatDate, formatNumber } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { RecordTabs } from "../../ui/templates";
import { Outside, growthHref, useMe } from "../team/common";
import { fill } from "../team/words";
import { mayRunCycles } from "./access";
import { NineBoxTab } from "../../review360/NineBoxTab";
import { CalibrationTab } from "./CalibrationTab";
import { cycleViews, reviewViews, type CycleView } from "./model";
import { OutcomesTab } from "./OutcomesTab";
import { OverviewTab } from "./OverviewTab";
import { ReportsTab } from "./ReportsTab";
import { reminderFor } from "./record";
import { ReviewsTab } from "./ReviewsTab";
import { SetupTab } from "./SetupTab";
import { lateOf, progressOf } from "./progress";
import { W } from "./words";
import s from "./appraisal.module.css";

const TABS = ["overview", "reviews", "calibration", "nine-box", "outcomes",
  "reports", "setup"] as const;

const stageWord = (c: CycleView): string => c.stage === "draft"
  ? "Draft" : c.closed ? "Results shared"
    : APPR_STAGES.find((x) => x.id === c.stage)?.label ?? "";

/** A copy of a cycle for next year: dates a year on, draft, no reviews. */

/**
 * The cycle lede in both languages. The numbers go in by placeholder so
 * each language can put them where its own sentence needs them.
 * NEEDS NATIVE REVIEW: the Arabic was written by Claude and has not
 * been checked by a native speaker.
 */
const LEDE = {
  draft: {
    en: "A draft: nobody sees it until HR publishes it.",
    ar: "مسودة: لا يراها أحد حتى تنشرها الموارد البشرية.",
  },
  progress: {
    en: "{self} of {eligible} self reviews in, {manager} manager " +
      "reviews sent to calibration.",
    ar: "{self} من {eligible} تقييمات ذاتية مستلمة، و{manager} " +
      "تقييمات من المديرين أُرسلت إلى المعايرة.",
  },
} as const;

export function copyOf(from: ApprCycleSpec, taken: readonly string[])
  : ApprCycleSpec {
  const year = Number(from.periodEnd.slice(0, 4)) + 1;
  const name = from.name.replace(/\d{4}/, String(year));
  let id = `cyc-${year}-${from.kind}`;
  while (taken.includes(id)) id += "-b";
  const shift = (iso: string): string => `${Number(iso.slice(0, 4)) + 1}${
    iso.slice(4)}`;
  return { ...from, id, name, published: false, stage: "self",
    locked: false, sharedOn: null, fromCycleId: from.id,
    periodStart: shift(from.periodStart), periodEnd: shift(from.periodEnd),
    joinedBy: shift(from.joinedBy), dates: apprShiftDates(from.dates, 365) };
}

/**
 * `#/people/growth/appraisals/<cycle>/<tab>`: one cycle as a record,
 * for HR and the General manager. Overview (stages and who is late),
 * Reviews, Calibration, Outcomes, Reports and Setup. The open cycle
 * is the default.
 */
export function Cycle(p: { cycleId?: string | undefined;
  tab?: string | undefined }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const me = useMe();
  if (!mayRunCycles(state.role)) return <Outside />;
  const all = cycleViews(data, state);
  const c = all.find((x) => x.spec.id === p.cycleId) ??
    all.find((x) => x.spec.id === "cyc-2026") ?? all[0];
  if (c === undefined) return <Outside />;
  const rows = reviewViews(data, state, c.spec.id);
  const prog = progressOf(rows);
  const day = data.people.asOf;
  const late = lateOf(data, c, rows, day);
  const tab = (TABS as readonly string[]).includes(p.tab ?? "")
    ? p.tab! : "overview";
  const isHr = state.role === "hr";
  const waiting = rows.filter((r) => !r.selfSent);
  const reminder = state.reminders[c.spec.id];
  const early = c.stage === "self" || c.stage === "manager";
  const next = c.stage === "draft" || c.stage === "calibration" ||
    c.stage === "signoff" || c.stage === "shared" ? null
    : apprNextStage(c.stage);
  const nextInfo = APPR_STAGES.find((x) => x.id === next);
  const remind = (): void => {
    const recs = waiting.map((r) => reminderFor(state, c.spec.id, r.id,
      r.employeeId, me.id, day));
    dispatch({ type: "team-remind", cycleId: c.spec.id, byId: me.id,
      on: day });
    dispatch({ type: "appr-remind", reminders: recs.map((x, i) =>
      ({ ...x, id: `${x.id}-${String(i)}` })) });
    const ids = recs.map((x, i) => `${x.id}-${String(i)}`);
    toast.show(fill(waiting.length === 1 ? "Reminder sent to 1 person"
      : "Reminder sent to {n} people", { n: waiting.length }), () => {
      dispatch({ type: "team-unremind", cycleId: c.spec.id });
      dispatch({ type: "appr-remind-undo", ids });
    });
  };
  const wrap = (body: ReactNode): ReactNode => (
    <div className={s.stack}>
      <nav className={s.cycleNav} aria-label={W.cycle}>
        {all.map((x) => (
          <a key={x.spec.id} href={growthHref("appraisals", x.spec.id, tab)}
            aria-current={x.spec.id === c.spec.id ? "page" : undefined}>
            {x.spec.name}</a>))}
      </nav>
      {body}
    </div>
  );
  const tabs = [
    { id: "overview", label: W.overview, render: () => wrap(
      <OverviewTab c={c} rows={rows} late={late} />) },
    { id: "reviews", label: W.reviews, render: () => wrap(
      <ReviewsTab c={c} rows={rows} late={late} />) },
    { id: "calibration", label: W.calibration, render: () => wrap(
      <CalibrationTab c={c} rows={rows} />) },
    { id: "nine-box", label: "Nine-box", render: () => wrap(
      <NineBoxTab apprCycleId={c.spec.id} />) },
    { id: "outcomes", label: W.outcomes, render: () => wrap(
      <OutcomesTab c={c} rows={rows} />) },
    { id: "reports", label: W.reports, render: () => wrap(
      <ReportsTab c={c} rows={rows} late={late} />) },
    { id: "setup", label: W.setup, render: () => wrap(
      <SetupTab key={c.spec.id} c={c} />) },
  ];
  const history = state.auditAdded.filter((e) =>
    e.subject.kind === "appraisal-cycle" && e.subject.id === c.spec.id)
    .map((e) => ({ when: formatDate(e.on, lang), what: e.summary }));
  return (
    <RecordTabs title={c.spec.name} lede={c.stage === "draft"
      ? LEDE.draft[lang]
      : fill(LEDE.progress[lang], {
        self: formatNumber(prog.selfSent, lang),
        eligible: formatNumber(prog.eligible, lang),
        manager: formatNumber(prog.managerSent, lang) })}
    status={{ word: stageWord(c), tone: "neutral" }}
    stats={[{ label: W.selfIn, value: `${prog.selfSent} of ${
      prog.eligible}` },
    { label: W.mgrIn, value: `${prog.managerSent} of ${prog.eligible}` },
    { label: W.late, value: String(late.length) }]}
    next={c.stage === "draft" ? "Set the dates and the scope, then publish."
      : late.length > 0 ? `${late.length} steps are late. Remind the ` +
        "people who owe them." : APPR_STAGES.find((x) =>
        x.id === c.stage)?.plain ?? ""}
    history={history}
    tab={tab} onTab={(id) => { location.hash = growthHref("appraisals",
      c.spec.id, id); }}
    tabs={tabs}
    actions={(
      <>
        {isHr && c.stage !== "draft" && early && reminder === undefined &&
          waiting.length > 0 && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={remind}>{waiting.length === 1 ? W.remindOne
              : fill(W.remind, { n: waiting.length })}</button>)}
        {reminder !== undefined && (
          <span className={s.muted}>
            {fill(W.remindedOn, { date: formatDate(reminder.on, lang),
              name: data.people.person(reminder.byId)?.name.en ?? "" })}
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => {
                dispatch({ type: "team-unremind", cycleId: c.spec.id });
                dispatch({ type: "appr-remind-undo", ids: state
                  .apprReminders.filter((x) => x.cycleId === c.spec.id &&
                    x.kind === "manual" && x.reviewId !== null &&
                    x.byId === reminder.byId && x.on === reminder.on)
                  .map((x) => x.id) });
              }}>{W.undo}</button>
          </span>)}
        {isHr && next !== null && nextInfo !== undefined && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              dispatch({ type: "appr-stage", cycleId: c.spec.id,
                stage: next });
              toast.show(fill(W.stageToast, { stage: nextInfo.label }),
                () => dispatch({ type: "appr-stage-undo",
                  cycleId: c.spec.id }));
            }}>{fill(W.stageOpen, { stage: nextInfo.label })}</button>)}
        {isHr && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              const spec = copyOf(c.spec, all.map((x) => x.spec.id));
              dispatch({ type: "appr-cycle-save", spec });
              toast.show(fill(W.newToast, { name: spec.name }), () =>
                dispatch({ type: "appr-cycle-remove", id: spec.id }));
              location.hash = growthHref("appraisals", spec.id, "setup");
            }}>{W.newFrom}</button>)}
      </>)} />
  );
}
