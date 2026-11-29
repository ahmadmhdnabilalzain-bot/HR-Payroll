import { useState } from "react";
import {
  apprDraft,
  apprMay,
  apprPace,
  apprSuggest,
  APPR_BLANK_MANAGER,
  type ApprManagerForm,
} from "../../demo/data/appraisal-rules";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { today, type ReviewView } from "./model";
import { RatingPicker, ratingWords } from "./pieces";
import s from "./appraisal.module.css";

/** The suggested rating and where it comes from, as a small card. */
export function SuggestCard(p: { basis: readonly string[];
  rating: number | null; onUse?: (() => void) | undefined }) {
  return (
    <div className={s.suggest} data-suggest="">
      <strong>{p.rating === null ? "No suggested rating yet"
        : `Suggested rating: ${ratingWords(p.rating)}`}</strong>
      <ul className={s.basis}>
        {p.basis.map((x) => <li key={x}>{x}</li>)}
      </ul>
      {p.onUse !== undefined && p.rating !== null && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={p.onUse}>Use {p.rating}</button>
        </div>)}
    </div>
  );
}

/**
 * The manager's review beside the self review. The suggested rating is
 * worked out live from the goals and the competencies chosen, with its
 * basis shown; the comment can be drafted from the person's wins and
 * their at-risk goals. The manager edits both and decides the rating.
 */
export function ManagerPanel(p: { r: ReviewView; canEdit: boolean }) {
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const { r } = p;
  const day = today(data);
  const pace = apprPace(r.cycle.spec.periodStart, day);
  const [form, setForm] = useState<ApprManagerForm>(() =>
    r.managerStarted ? r.managerForm : APPR_BLANK_MANAGER);
  const may = apprMay("manager-edit", { stage: r.cycle.stage,
    locked: r.cycle.locked, selfSubmitted: r.selfSent,
    managerSubmitted: r.managerSent });
  const shown = r.managerSent ? r.managerForm : form;
  const live = apprSuggest({ goals: r.goals, template: r.template,
    competencyRatings: Object.keys(shown.ratings).length > 0
      ? shown.ratings : r.selfForm.ratings,
    competencyBy: Object.keys(shown.ratings).length > 0 ? "manager"
      : "self", pace });
  const editable = p.canEdit && may.ok && !r.managerSent;
  const set = (patch: Partial<ApprManagerForm>): void =>
    setForm((f) => ({ ...f, ...patch }));
  const complete = form.rating !== null && form.comment.trim() !== "";
  return (
    <div className={s.block}>
      <SuggestCard basis={live.basis} rating={live.rating}
        onUse={editable ? () => set({ rating: live.rating }) : undefined} />
      <div className={s.compRow}>
        <div className={s.pair}>
          <span className={s.pairLabel}>Self review</span>
          <span className={s.pairLabel}>Your rating</span>
        </div>
      </div>
      {r.template.competencies.map((c) => (
        <div key={c.id} className={s.compRow}>
          <strong>{c.title}</strong>
          <div className={s.pair}>
            <div className={s.pairCell}>
              <span>{ratingWords(r.selfForm.ratings[c.id])}</span>
              {(r.selfForm.comments[c.id] ?? "") !== "" &&
                <span className={s.compAsks}>{r.selfForm.comments[c.id]}
                </span>}
            </div>
            <div className={s.pairCell}>
              {editable
                ? <RatingPicker label={`${c.title}, your rating`}
                  value={shown.ratings[c.id]}
                  onChange={(n) => set({ ratings: { ...form.ratings,
                    [c.id]: n } })} />
                : <span>{ratingWords(shown.ratings[c.id])}</span>}
            </div>
          </div>
        </div>
      ))}
      <div className={s.field}>
        <span className="label">What the person wrote</span>
        <p style={{ whiteSpace: "pre-line" }}>
          {r.selfForm.achievements || "Nothing yet."}</p>
      </div>
      <div className={s.field}>
        <span className="label">Overall rating</span>
        {editable
          ? <RatingPicker label="Overall rating" value={form.rating}
            onChange={(n) => set({ rating: n })} />
          : <span>{ratingWords(shown.rating)}</span>}
      </div>
      <div className={s.field}>
        <label htmlFor="mc">Comment for {r.name} (shared with them
          after calibration)</label>
        <textarea id="mc" value={shown.comment} disabled={!editable}
          onChange={(e) => set({ comment: e.target.value })} />
        {editable && (
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => set({ comment: apprDraft(r.name, r.goals,
                pace).text })}>Draft from their goals</button>
          </div>)}
      </div>
      <div className={s.field}>
        <label htmlFor="mn">Private notes (never shown to {r.name})</label>
        <textarea id="mn" value={shown.notes} disabled={!editable}
          onChange={(e) => set({ notes: e.target.value })} />
      </div>
      {editable && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              dispatch({ type: "appr-mgr-save", reviewId: r.id, form });
              toast.show("Draft saved.");
            }}>Save draft</button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!complete} onClick={() => {
              dispatch({ type: "appr-mgr-send", reviewId: r.id, form,
                on: day });
              toast.show("Sent to calibration.", () => dispatch({
                type: "appr-mgr-reopen", reviewId: r.id, form }));
            }}>Send to calibration</button>
        </div>)}
      {editable && !complete &&
        <p className={s.muted}>Choose a rating and write a comment to send.
        </p>}
      {r.managerSent && may.ok && p.canEdit && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              dispatch({ type: "appr-mgr-reopen", reviewId: r.id,
                form: r.managerForm });
              setForm(r.managerForm);
            }}>Take back to change</button>
        </div>)}
      {!may.ok && p.canEdit && <p className={s.muted}>{may.why}</p>}
    </div>
  );
}
