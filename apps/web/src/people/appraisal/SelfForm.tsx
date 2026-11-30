import { useLocale } from "../../i18n/LocaleProvider";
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
  const { t } = useLocale();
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
        <span className="label">{t("swPeopleRest.selfAchievements")}</span>
        <p style={{ whiteSpace: "pre-line" }}>{f.achievements
          || t("swPeopleRest.selfNone")}</p>
      </div>
      <div className={s.field}>
        <span className="label">{t("swPeopleRest.selfWishes")}</span>
        <p>{f.wishes || t("swPeopleRest.selfNone")}</p>
      </div>
      <div className={s.field}>
        <span className="label">{t("swPeopleRest.selfTrainingRequests")}</span>
        <p>{f.training.length === 0 ? t("swPeopleRest.selfNone")
          : f.training.join(", ")}</p>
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
  const { t } = useLocale();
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
                toast.show(t("swPeopleRest.selfBackWithYou"));
              }}>{t("swPeopleRest.mgrTakeBack")}</button>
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
      toast.show(t("swPeopleRest.selfSentToManager"), () => dispatch({
        type: "appr-self-reopen", reviewId: r.id, form }));
    }}>
      <p className={s.muted}>{t("swPeopleRest.selfPrefilled")}</p>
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
            <label htmlFor={`c-${c.id}`}>{t(
              "swPeopleRest.selfCommentOptional")}</label>
            <input id={`c-${c.id}`} value={form.comments[c.id] ?? ""}
              onChange={(e) => set({ comments: { ...form.comments,
                [c.id]: e.target.value } })} />
          </div>
        </div>
      ))}
      <div className={s.field}>
        <label htmlFor="ach">{t("swPeopleRest.selfAchievementsYear")}</label>
        <textarea id="ach" value={form.achievements}
          onChange={(e) => set({ achievements: e.target.value })} />
      </div>
      <div className={s.field}>
        <label htmlFor="wish">{t("swPeopleRest.selfWishes")}</label>
        <textarea id="wish" value={form.wishes}
          onChange={(e) => set({ wishes: e.target.value })} />
      </div>
      <fieldset className={s.field}>
        <legend className="label">{t("swPeopleRest.selfTrainingAsk")}</legend>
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
            toast.show(t("swPeopleRest.mgrDraftSaved"));
          }}>{t("swPeopleRest.mgrSaveDraft")}</button>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={!all}>{t("swPeopleRest.selfSendReview")}</button>
      </div>
      {!all && <p className={s.muted}>{t("swPeopleRest.selfRateAll")}</p>}
    </form>
  );
}
