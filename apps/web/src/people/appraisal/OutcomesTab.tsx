import { useLocale } from "../../i18n/LocaleProvider";
import { addDays } from "@payroll/engine";
import { hrefOf } from "../../demo/route";
import { nextTaskId } from "../../demo/tasks-state";
import { useDemo } from "../../demo/state";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { useToast } from "../../ui/Toast";
import { useMe } from "../team/common";
import { fill } from "../team/words";
import { type CycleView, type ReviewView } from "./model";
import { candidates, type Candidate } from "./progress";
import { W } from "./words";
import s from "./appraisal.module.css";

const KINDS = ["grade", "pay", "development", "probation"] as const;

/**
 * Outcomes: what the standing ratings suggest HR looks at. Proposals
 * only: turning one into a task asks the General manager (or HR, when
 * the General manager is the one asking) to sign it off. Nothing here
 * touches pay, grade or the bonus and commission data.
 */
export function OutcomesTab(p: { c: CycleView; rows: ReviewView[] }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = useMe();
  const { c } = p;
  const { hrId, gmId } = data.people.personas();
  const day = data.people.asOf;
  const live = !c.spec.locked;
  const list = live ? candidates(data, c, p.rows) : [];
  const ready = c.locked;
  const to = state.role === "gm" ? hrId : gmId;
  const make = (x: Candidate): void => {
    const taskId = nextTaskId(state);
    dispatch({ type: "task-assign", draft: {
      title: `Sign off: ${x.proposal.title.toLowerCase()} for ` +
        x.review.name, assigneeId: to, assignerId: me.id,
      dueDate: addDays(day, 7), linkedTo: { type: "person",
        id: x.review.employeeId }, createdBy: me.id, createdOn: day,
      note: "A proposal after the appraisal. Nothing changes until it is " +
        "signed off." } });
    dispatch({ type: "appr-proposal", rec: { key: x.key,
      decision: "task", byId: me.id, on: day, taskId } });
    toast.show(fill(W.taskMade, { name: data.people.person(to)?.name.en
      ?? "" }), () => {
      dispatch({ type: "task-unassign", id: taskId });
      dispatch({ type: "appr-proposal-undo", key: x.key });
    });
  };
  const decline = (x: Candidate, reason: string): void => {
    dispatch({ type: "appr-proposal-decline", rec: { key: x.key,
      decision: "declined", byId: me.id, on: day, reason } });
    toast.show(W.declined, () => dispatch({ type: "appr-proposal-undo",
      key: x.key }));
  };
  const undo = (key: string, taskId?: string): void => {
    if (taskId !== undefined) dispatch({ type: "task-unassign",
      id: taskId });
    dispatch({ type: "appr-proposal-undo", key });
  };
  return (
    <div className={s.stack}>
      <p>{W.proposalsLede}</p>
      {!live && <p className={s.muted}>{t("swPeopleRest.outClosed")}</p>}
      {live && !ready && <p className={s.muted}>{t(
        "swPeopleRest.outRatingsMove")}</p>}
      {live && list.length === 0 && <p>{W.noProposals}</p>}
      {KINDS.map((k) => {
        const mine = list.filter((x) => x.proposal.kind === k);
        if (mine.length === 0) return null;
        return (
          <section key={k} className={s.block} aria-label={W.kind[k]}>
            <h2 className={s.blockTitle}>{W.kind[k]}, {mine.length}</h2>
            <ul className={s.rows}>
              {mine.map((x) => {
                const rec = state.apprProposals[x.key];
                return (
                  <li key={x.key} className={s.row}>
                    <a className={s.rowMain} href={hrefOf("people",
                      "appraisal", x.review.id)}>
                      {x.review.name}, {x.review.gradeCode}
                      <small>{x.proposal.basis}</small>
                    </a>
                    {x.proposal.indicative !== null && (
                      <span>{W.indicative}: <Money
                        value={x.proposal.indicative} size="sm"
                        tween={false} /></span>)}
                    {rec === undefined ? (
                      <span className={s.rowActions}>
                        <button type="button"
                          className={`${b.btn} ${b.secondary}`}
                          disabled={!ready} aria-label={`${W.toTask}: ${
                            x.review.name}, ${W.kind[k]}`}
                          onClick={() => make(x)}>{W.toTask}</button>
                        <DeclineControl label={W.decline}
                          title={W.decline} submitLabel={W.decline}
                          className={`${b.btn} ${b.quiet}`}
                          onDecline={(why) => decline(x, why)} />
                      </span>) : (
                      <span className={s.rowActions}>
                        <span>{rec.decision === "task" ? W.taskDone
                          : W.declinedWord}</span>
                        <DeclineReason reason={rec.reason ?? null} />
                        <button type="button"
                          className={`${b.btn} ${b.quiet}`}
                          onClick={() => undo(x.key, rec.taskId)}>
                          {t("swPeopleRest.outUndo")}</button>
                      </span>)}
                  </li>);
              })}
            </ul>
          </section>);
      })}
    </div>
  );
}
