import { useState } from "react";
import type { DemoData } from "../../demo/data/types";
import type { ProbationEvaluationView } from "../../demo/data/team-types";
import type { ProbationRecord } from "../../demo/team-state";
import { hrefOf } from "../../demo/route";
import { useDemo, type DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { cycleViews, reviewViews, STATUS_WORD, type ReviewView }
  from "../../people/appraisal/model";
import { ratingWords } from "../../people/appraisal/pieces";
import {
  reviewsToDo,
  teamRateNow,
  waitingOnEmployee,
} from "../../people/appraisal/progress";
import { shortDay, Status, type Tone } from "../../people/team/common";
import s from "../../people/team/team.module.css";
import b from "../../ui/button.module.css";
import { LinkItem } from "../../ui/RowLink";
import { useToast } from "../../ui/Toast";
import { ApprovalForm, FilterList } from "../../ui/templates";
import { useLocale } from "../../i18n/LocaleProvider";
import { REVIEWS_AR } from "../board/words-ar";
import { fill, X } from "./words";

const W = X.grow;
const SCORES = ["attendance", "quality", "teamwork", "learning"] as const;
const TONE = (r: ReviewView): Tone => r.cycle.closed ? "ok"
  : r.selfSent && !r.managerSent ? "warn" : "plain";

/**
 * E11, Team probation and appraisal (manager): the appraisals of the
 * people who report to the viewer in the open cycle, and anyone in the
 * team still on probation. A probation evaluation goes to the General
 * manager through the same record HR's Probation screen reads. Ratings
 * stay with the appraisal cycle: nothing is rated here.
 */
/**
 * The page's rows and counts, read the same way Home's "Reviews due"
 * card reads them: `rateNow` is the Home count (reviews to rate now),
 * `toDo` the rows marked to rate, `waiting` the reviews the employee has
 * not started (shown as waiting on them, not counted as the manager's).
 */
export function teamReviewCounts(data: DemoData, state: DemoState) {
  const me = personFor(data, state.role);
  const team = new Set(data.people.people().filter((p) =>
    p.approverId === me).map((p) => p.id));
  const cycle = cycleViews(data, state).find((c) =>
    c.spec.id === "cyc-2026" && c.stage !== "draft");
  const rows = cycle === undefined ? []
    : reviewViews(data, state, cycle.spec.id)
      .filter((r) => team.has(r.employeeId));
  return { team, cycle, rows,
    rateNow: reviewsToDo(data, state, "team"),
    toDo: rows.filter(teamRateNow).length,
    waiting: rows.filter(waitingOnEmployee).length };
}

export function TeamReviews() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { lang } = useLocale();
  const [form, setForm] = useState<ProbationEvaluationView | null>(null);
  const me = personFor(data, state.role);
  const { team, cycle, rows, rateNow: rateNowCount } =
    teamReviewCounts(data, state);
  const probation = data.team.probation().filter((x) =>
    x.status === "in-progress" && team.has(x.employeeId));
  const { gmId } = data.people.personas();
  const gmName = data.people.person(gmId)?.name.en ?? "";
  const myName = data.people.person(me)?.name.en ?? "";
  const recordOf = (x: ProbationEvaluationView): ProbationRecord | undefined =>
    state.probationRecords[x.id]?.withdrawn === true ? undefined
      : state.probationRecords[x.id];
  // The same count Home's "Reviews due" card shows (reviewsToDo, team):
  // reviews to rate now. Reviews the employee has not started are shown
  // as waiting on them and are not counted here.
  const rateNow = fill(lang === "ar" ? REVIEWS_AR.rateNow : W.rateNow,
    { n: rateNowCount });
  const cycleLine = cycle === undefined ? W.lede : `${W.lede} ${fill(W.cycle,
    { name: cycle.spec.name })}. ${fill(W.managerDue,
    { date: shortDay(cycle.spec.dates.managerDue) })}.`;
  return (
    <>
      <FilterList title={W.title}
        lede={`${cycleLine} ${rateNow}.`}
        rows={rows} rowKey={(r) => r.id}
        searchText={(r) => `${r.name} ${r.title}`}
        rowHref={(r) => hrefOf("people", "appraisal", r.id)}
        segments={[
          { id: "all", label: W.all, match: () => true },
          { id: "todo", label: W.needs, match: (r) => teamRateNow(r) },
        ]}
        columns={[
          { key: "p", label: W.person, render: (r) => (
            <span className={s.name}>
              <span>{r.name}</span>
              <span className={s.sub}>{r.title}</span>
            </span>) },
          { key: "s", label: W.appraisal, render: (r) => (
            <Status tone={TONE(r)}>{teamRateNow(r) ? W.mgrTodo
              : waitingOnEmployee(r) ? W.waitOnEmployee
                : STATUS_WORD[r.status]}</Status>) },
          { key: "r", label: W.ratingCol, render: (r) =>
            r.managerRating !== null ? ratingWords(r.managerRating)
              : r.suggestion.rating !== null && r.selfSent
                ? `Suggested ${r.suggestion.rating}` : "-" },
        ]}
        empty={team.size === 0 ? W.teamEmpty : W.emptyApp} />
      <section className={s.after} aria-labelledby="grow-prob">
        <h2 id="grow-prob" className={s.sectionTitle}>{W.probation}</h2>
        <ul className={s.group}>
          {probation.length === 0 && (
            <li><span className={s.line}><span className={s.lineMain}>
              {W.noProbation}</span></span></li>)}
          {probation.map((x) => {
            const r = recordOf(x);
            return (
              <LinkItem key={x.id}
                href={hrefOf("people", x.employeeId)}><span
                className={s.line}>
                <span className={s.lineMain}>
                  <a href={hrefOf("people", x.employeeId)}>
                    {x.employeeName}</a>
                  <small>{fill(W.onProbation,
                    { date: x.probationEnd.display })}</small>
                  <Status tone={r === undefined ? "open" : "warn"}>
                    {r === undefined ? x.statusText : fill(W.waitingHr,
                      { name: gmName })}</Status>
                </span>
                {r === undefined ? (
                  <button type="button"
                    className={`${b.btn} ${b.secondary} ${s.tall}`}
                    aria-label={`${W.evaluate}: ${x.employeeName}`}
                    onClick={() => setForm(x)}>{W.evaluate}</button>) : (
                  <button type="button"
                    className={`${b.btn} ${b.quiet} ${s.tall}`}
                    onClick={() => {
                      dispatch({ type: "team-probation-withdraw",
                        id: x.id });
                      toast.show(W.withdrawn);
                    }}>{W.withdraw}</button>)}
              </span></LinkItem>);
          })}
        </ul>
      </section>
      {form !== null && (
        <ApprovalForm open title={fill(W.formTitle, { name:
          form.employeeName })} maker={myName} checker={gmName}
        submitLabel={W.submit} onClose={() => setForm(null)}
        fields={[
          ...SCORES.map((k, i) => ({ key: k, label: W[k],
            kind: "select" as const, required: true, initial: "3",
            options: ["1", "2", "3", "4", "5"].map((v) =>
              ({ value: v, label: v })),
            ...(i === 0 ? { help: W.scoreHelp } : {}) })),
          { key: "suggest", label: W.suggest, kind: "select",
            initial: "confirm", options: [
              { value: "confirm", label: W.suggestConfirm },
              { value: "extend", label: W.suggestAgain }] },
          { key: "note", label: W.note, kind: "textarea" },
        ]}
        onSubmit={(v) => {
          const n = (k: string): number => Number(v[k]);
          dispatch({ type: "team-probation-send", draft: {
            evaluationId: form.id, employeeId: form.employeeId,
            scores: { attendance: n("attendance"), quality: n("quality"),
              teamwork: n("teamwork"), learning: n("learning") },
            suggestion: v["suggest"] === "extend" ? "extend" : "confirm",
            note: v["note"] ?? "", sentById: me, sentOn: data.people.asOf,
            checkerId: gmId } });
          toast.show(fill(W.sentToast, { name: gmName }));
          return null;
        }} />)}
    </>
  );
}
