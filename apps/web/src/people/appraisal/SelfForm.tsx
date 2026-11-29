import { useState } from "react";
import {
  apprMay,
  apprPace,
  apprPrefillSelf,
  type ApprSelfForm,
} from "../../demo/data/appraisal-rules";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { today, type ReviewView } from "./model";
import { RatingPicker, ratingWords } from "./pieces";
import s from "./appraisal.module.css";

/** Courses a person may ask for (a short list; HR adds to it in Setup). */
export const COURSES = ["Excel for reporting", "Customer conversations",
  "Risk and controls refresher", "Leading a small team",
  "Presenting to managers"];

/** The self review as sent, read only. */
export function SelfSummary(p: { r: ReviewView }) {
  const f = p.r.selfForm;
  return (
    <div className={s.block}>
      {p.r.template.competencies.map((c) => (
        <div key={c.id} className={s.compRow}>
          <div className={s.compHead}>
            <strong>{c.title}</strong>
            <span>{ratingWords(f.ratings[c.id])}</span>
          </div>
          {(f.comments[c.id] ?? "") !== "" && <p>{f.comments[c.id]}</p>}
        </div>
      ))}
      <div className={s.field}>
        <span className="label">Achievements</span>
        <p style={{ whiteSpace: "pre-line" }}>{f.achievements || "None."}</p>
      </div>
      <div className={s.field}>
        <span className="label">What I would like to develop</span>
        <p>{f.wishes || "None."}</p>
      </div>
      <div className={s.field}>
        <span className="label">Training requests</span>
        <p>{f.training.length === 0 ? "None." : f.training.join(", ")}</p>
      </div>
    </div>
  );
}

/**
 * The self review. Achievements arrive already drafted from the
 * person's own goals and KPI results (nothing is retyped); they rate
 * each competency, comment where they want to, ask for training, save a
 * draft and send. A sent review can be taken back until the manager has
 * sent theirs.
 */
export function SelfForm(p: { r: ReviewView }) {
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const { r } = p;
  const day = today(data);
  const pace = apprPace(r.cycle.spec.periodStart, day);
  const [form, setForm] = useState<ApprSelfForm>(() => r.selfStarted
    ? r.selfForm : apprPrefillSelf(r.goals, pace));
  const may = apprMay("self-edit", { stage: r.cycle.stage,
    locked: r.cycle.locked, selfSubmitted: r.selfSent,
    managerSubmitted: r.managerSent });
  if (r.selfSent) {
    return (
      <div className={s.block}>
        <SelfSummary r={r} />
        {may.ok && (
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "appr-self-reopen", reviewId: r.id,
                  form: r.selfForm });
                setForm(r.selfForm);
                toast.show("Your self review is back with you to change.");
              }}>Take back to change</button>
          </div>)}
        {!may.ok && <p className={s.muted}>{may.why}</p>}
      </div>
    );
  }
  if (!may.ok) return <p className={s.muted}>{may.why}</p>;
  const all = r.template.competencies.every((c) =>
    form.ratings[c.id] !== undefined);
  const set = (patch: Partial<ApprSelfForm>): void =>
    setForm((f) => ({ ...f, ...patch }));
  return (
    <form className={s.block} onSubmit={(e) => {
      e.preventDefault();
      if (!all) return;
      dispatch({ type: "appr-self-send", reviewId: r.id, form, on: day });
      toast.show("Self review sent to your manager.", () => dispatch({
        type: "appr-self-reopen", reviewId: r.id, form }));
    }}>
      <p className={s.muted}>Your goals and KPI results are already in
        the achievements below. Edit them if you want to.</p>
      {r.template.competencies.map((c) => (
        <div key={c.id} className={s.compRow}>
          <div className={s.compHead}>
            <strong>{c.title}</strong>
            <RatingPicker label={c.title} value={form.ratings[c.id]}
              onChange={(n) => set({ ratings: { ...form.ratings,
                [c.id]: n } })} />
          </div>
          <span className={s.compAsks}>{c.asks}</span>
          <div className={s.field}>
            <label htmlFor={`c-${c.id}`}>Comment (optional)</label>
            <input id={`c-${c.id}`} value={form.comments[c.id] ?? ""}
              onChange={(e) => set({ comments: { ...form.comments,
                [c.id]: e.target.value } })} />
          </div>
        </div>
      ))}
      <div className={s.field}>
        <label htmlFor="ach">Achievements this year</label>
        <textarea id="ach" value={form.achievements}
          onChange={(e) => set({ achievements: e.target.value })} />
      </div>
      <div className={s.field}>
        <label htmlFor="wish">What I would like to develop</label>
        <textarea id="wish" value={form.wishes}
          onChange={(e) => set({ wishes: e.target.value })} />
      </div>
      <fieldset className={s.field}>
        <legend className="label">Training I would like to ask for</legend>
        {COURSES.map((c) => (
          <label key={c} className={s.compAsks}>
            <input type="checkbox" checked={form.training.includes(c)}
              style={{ inlineSize: "auto", minBlockSize: 0,
                marginInlineEnd: 8 }}
              onChange={(e) => set({ training: e.target.checked
                ? [...form.training, c]
                : form.training.filter((x) => x !== c) })} />{c}
          </label>))}
      </fieldset>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            dispatch({ type: "appr-self-save", reviewId: r.id, form });
            toast.show("Draft saved.");
          }}>Save draft</button>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={!all}>Send for review</button>
      </div>
      {!all && <p className={s.muted}>Rate every competency to send.</p>}
    </form>
  );
}
