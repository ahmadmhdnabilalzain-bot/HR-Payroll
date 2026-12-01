import { type FormEvent, useState } from "react";
import { useDemo } from "../../demo/state";
import { Button } from "../../ui/Button";
import { useLocale } from "../../i18n/LocaleProvider";
import s from "./pip.module.css";
import { isIsoDay } from "./schedule";
import type { Who } from "./rules";
import type { PipOutcome } from "./state";
import { pick, OUTCOME, W } from "./words";

/** The acting person's id and seat, and the demo's day. */
export interface Ctx { planId: number; who: Who; asOf: string }

/** The small forms on a plan's page. Each one sends one action; the
 * reducer decides whether the change is allowed. */

export function GoalForm(p: Ctx) {
  const { lang } = useLocale();
  const { dispatch } = useDemo();
  const [title, setTitle] = useState("");
  const [measure, setMeasure] = useState("");
  const [due, setDue] = useState("");
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (title.trim() === "" || measure.trim() === "" ||
      !isIsoDay(due)) return;
    dispatch({ type: "pip-goal-add", planId: p.planId, title, measure,
      due, by: p.who.by, role: p.who.role, at: p.asOf });
    setTitle(""); setMeasure(""); setDue("");
  };
  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <label className={s.field}>{pick(W.goalTitle, lang)}
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className={s.field}>{pick(W.goalMeasure, lang)}
        <input value={measure} onChange={(e) =>
          setMeasure(e.target.value)} />
      </label>
      <label className={s.field}>{pick(W.goalDue, lang)}
        <input type="date" value={due} onChange={(e) =>
          setDue(e.target.value)} />
      </label>
      <div><Button type="submit" variant="secondary">
        {pick(W.goalSave, lang)}</Button></div>
    </form>
  );
}

export function ReviewForm(p: Ctx & { reviewId: number }) {
  const { lang } = useLocale();
  const { dispatch } = useDemo();
  const [heldOn, setHeldOn] = useState("");
  const [note, setNote] = useState("");
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (!isIsoDay(heldOn) || heldOn > p.asOf) return;
    dispatch({ type: "pip-review-save", planId: p.planId,
      reviewId: p.reviewId, heldOn, note, by: p.who.by, role: p.who.role,
      at: p.asOf });
  };
  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <label className={s.field}>{pick(W.revHeld, lang)}
        <input type="date" max={p.asOf} value={heldOn} onChange={(e) =>
          setHeldOn(e.target.value)} />
      </label>
      <label className={s.field}>{pick(W.revNote, lang)}
        <textarea rows={3} value={note} onChange={(e) =>
          setNote(e.target.value)} />
      </label>
      <div><Button type="submit" variant="secondary">
        {pick(W.revSave, lang)}</Button></div>
    </form>
  );
}

export function ReplyForm(p: Ctx) {
  const { lang } = useLocale();
  const { dispatch } = useDemo();
  const [text, setText] = useState("");
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (text.trim() === "") return;
    dispatch({ type: "pip-reply", planId: p.planId, text,
      by: p.who.by, role: p.who.role, at: p.asOf });
  };
  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <label className={s.field}>{pick(W.replyLabel, lang)}
        <textarea rows={5} value={text} onChange={(e) =>
          setText(e.target.value)} />
      </label>
      <div><Button type="submit" variant="primary">
        {pick(W.replySend, lang)}</Button></div>
    </form>
  );
}

export function CloseForm(p: Ctx) {
  const { lang } = useLocale();
  const { dispatch } = useDemo();
  const [outcome, setOutcome] = useState<PipOutcome>("met");
  const [note, setNote] = useState("");
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (note.trim() === "") return;
    dispatch({ type: "pip-close", planId: p.planId, outcome, note,
      by: p.who.by, role: p.who.role, at: p.asOf });
  };
  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <label className={s.field}>{pick(W.outcome, lang)}
        <select value={outcome} onChange={(e) =>
          setOutcome(e.target.value as PipOutcome)}>
          {(Object.keys(OUTCOME) as PipOutcome[]).map((k) => (
            <option key={k} value={k}>{pick(OUTCOME[k], lang)}</option>
          ))}
        </select>
      </label>
      <label className={s.field}>{pick(W.outcomeNote, lang)}
        <textarea rows={4} value={note} onChange={(e) =>
          setNote(e.target.value)} />
      </label>
      <div><Button type="submit" variant="primary">
        {pick(W.outcomeSave, lang)}</Button></div>
    </form>
  );
}
