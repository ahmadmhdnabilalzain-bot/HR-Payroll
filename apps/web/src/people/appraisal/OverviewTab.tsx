import { useLocale } from "../../i18n/LocaleProvider";
import { Avatar } from "../../ui/Avatar";
import { useState } from "react";
import {
  APPR_STAGES,
  apprStageIndex,
  type ApprLate,
  type ApprStageDates,
  type ApprStageId,
} from "../../demo/data/appraisal-rules";
import { addDays, daysBetween } from "@payroll/engine";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { growthHref, shortDay } from "../team/common";
import { fill } from "../team/words";
import { mayRunCycles } from "./access";
import { scopeText, type CycleView, type ReviewView } from "./model";
import { Meter, Panel } from "./pieces";
import { lateOf, progressOf } from "./progress";
import { reminderFor } from "./record";
import { W } from "./words";
import s from "./appraisal.module.css";

const DATE_OF: Record<ApprStageId, keyof ApprStageDates> = {
  self: "selfDue", manager: "managerDue", calibration: "calibrationDue",
  signoff: "signoffDue", shared: "sharedOn" };

const LATE_WORD = { self: "swPeopleRest.ovLateSelf",
  manager: "swPeopleRest.ovLateManager",
  calibration: "swPeopleRest.ovLateCalibration",
  signoff: "swPeopleRest.ovLateSignoff" } as const;

/** Stages, progress, who is late and the reminder rule. */
export function OverviewTab(p: { c: CycleView; rows: ReviewView[];
  late: ApprLate[] }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [preview, setPreview] = useState("");
  const { c, rows } = p;
  const day = data.people.asOf;
  const lookAt = preview === "" ? day : preview;
  const prog = progressOf(rows);
  const now = c.stage === "draft" ? -1 : apprStageIndex(c.stage);
  const late = lookAt === day ? p.late : lateOf(data, c, rows, lookAt);
  const nameOf = (id: string): string =>
    data.people.person(id)?.name.en ?? id;
  const dates = c.spec.dates;
  const options: [string, string][] = [["", `${W.today}, ${shortDay(day)}`],
    ...(["selfDue", "managerDue", "calibrationDue"] as const).map((k):
    [string, string] => {
      const iso = addDays(dates[k], 1);
      return [iso, t("swPeopleRest.ovDayAfter", { date: shortDay(iso),
        what: t(k === "selfDue" ? "swPeopleRest.ovDueSelf"
          : k === "managerDue" ? "swPeopleRest.ovDueManager"
            : "swPeopleRest.ovDueCalibration") })];
    })];
  const firstSelf = rows.filter((r) => !r.selfSent);
  const due = dates.selfDue >= day && firstSelf.length > 0;
  const canSend = lookAt === day && late.length > 0 &&
    mayRunCycles(state.role);
  const sendRule = (): void => {
    const recs = late.map((l, i) => ({ ...reminderFor(state, c.spec.id,
      l.reviewId, l.ownerId, "auto", day, l.kind), id: `ar-rule-${
      String(state.apprReminders.length)}-${String(i)}` }));
    dispatch({ type: "appr-remind", reminders: recs });
    toast.show(fill(W.ruleDone, { n: recs.length }), () => dispatch({
      type: "appr-remind-undo", ids: recs.map((x) => x.id) }));
  };
  return (
    <div className={s.stack}>
      <Panel title={t("swPeopleRest.ovStages")}>
        <ol className={s.steps}>
          {APPR_STAGES.map((st, i) => {
            const d = dates[DATE_OF[st.id]];
            const mode = i < now ? "done" : i === now ? "now" : "next";
            return (
              <li key={st.id} className={s.step} data-state={mode}
                aria-current={mode === "now" ? "step" : undefined}>
                <span className={s.dot} aria-hidden="true" />
                <span>
                  <span className={s.stepName}>{st.label}</span>
                  <span className={s.stepWho}> {W.ownerOf[st.owner]}.
                    {" "}{st.plain}</span>
                </span>
                <span className={s.stepDate}>
                  {mode === "now" ? `${W.stageNow}, ` : mode === "done"
                    ? `${W.stageDone}, ` : ""}{shortDay(d)}</span>
              </li>);
          })}
        </ol>
      </Panel>
      <Panel title={W.progress} informational>
        <Meter label={W.selfIn} value={prog.selfSent} of={prog.eligible} />
        <Meter label={W.mgrIn} value={prog.managerSent}
          of={prog.eligible} />
        <p className={s.muted}>{scopeText(data, c.spec)}.</p>
      </Panel>
      <Panel title={t("swPeopleRest.ovWhoLate")} label={W.late}>
        <div className={s.field}>
          <label htmlFor="pv">{W.preview}</label>
          <select id="pv" value={preview}
            onChange={(e) => setPreview(e.target.value)}>
            {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          {preview !== "" && <span className={s.muted}>{W.previewNote}
          </span>}
        </div>
        {late.length === 0 ? (
          <p>{W.lateNone}{due ? ` ${fill(W.nextDue, { n: firstSelf.length,
            date: shortDay(dates.selfDue), days: t("swPeopleRest.ovDays",
              { count: daysBetween(day,
              dates.selfDue) }) })}` : ""}</p>
        ) : (
          <ul className={s.rows}>
            {late.map((l) => (
              <li key={`${l.kind}-${l.reviewId ?? "cycle"}-${l.ownerId}`}
                className={s.row}>
                <Avatar id={l.ownerId} name={nameOf(l.ownerId)} size={32} />
                <a className={s.rowMain} href={l.reviewId === null
                  ? growthHref("appraisals", c.spec.id, "calibration")
                  : hrefOf("people", "appraisal", l.reviewId)}>
                  {nameOf(l.ownerId)}: {t(LATE_WORD[l.kind])}
                  <small>{t("swPeopleRest.ovLateLine", { count: l.daysLate,
                    date: shortDay(l.dueOn),
                    name: nameOf(l.escalateTo) })}</small>
                </a>
              </li>))}
          </ul>)}
        <p className={s.muted}>{W.lateBlurb}</p>
      </Panel>
      <Panel title={W.rule}>
        <p>{state.apprAuto ? W.ruleOn : W.ruleOff}</p>
        <div className={s.actions}>
          {mayRunCycles(state.role) && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              aria-pressed={state.apprAuto} onClick={() => {
                dispatch({ type: "appr-auto", on: !state.apprAuto });
                toast.show(state.apprAuto ? "Rule turned off."
                  : "Rule turned on.", () => dispatch({ type: "appr-auto",
                  on: state.apprAuto }));
              }}>{W.ruleTurn} {state.apprAuto ? "off" : "on"}</button>)}
          {canSend && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={sendRule}>{fill(W.runRule,
                { n: late.length })}</button>)}
        </div>
      </Panel>
    </div>
  );
}
