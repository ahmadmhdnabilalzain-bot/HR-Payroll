import { useState } from "react";
import { apprMay } from "../../demo/data/appraisal-rules";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { Sheet } from "../../ui/templates";
import { shortDay } from "../team/common";
import { today, type ReviewView } from "./model";
import { ratingWords } from "./pieces";
import { SelfSummary } from "./SelfForm";
import s from "./appraisal.module.css";

/** The shared result: rating, the manager's words, both sets of ratings. */
export function ResultCard(p: { r: ReviewView }) {
  const { r } = p;
  const comment = r.final?.comment ?? r.managerForm.comment;
  const hasMgr = Object.keys(r.managerForm.ratings).length > 0;
  return (
    <div className={s.block}>
      <div className={s.suggest}>
        <strong>Your result: {ratingWords(r.finalRating)}</strong>
        <span className={s.compAsks}>Shared on {shortDay(
          r.cycle.sharedOn ?? "")}.</span>
      </div>
      <div className={s.field}>
        <span className="label">What your manager wrote</span>
        <p>{comment === "" ? "No comment." : comment}</p>
      </div>
      {hasMgr && r.template.competencies.map((c) => (
        <div key={c.id} className={s.compRow}>
          <strong>{c.title}</strong>
          <div className={s.pair}>
            <div className={s.pairCell}>
              <span className={s.pairLabel}>You</span>
              <span>{ratingWords(r.selfForm.ratings[c.id])}</span>
            </div>
            <div className={s.pairCell}>
              <span className={s.pairLabel}>Your manager</span>
              <span>{ratingWords(r.managerForm.ratings[c.id])}</span>
            </div>
          </div>
        </div>))}
      {!hasMgr && r.selfSent && <SelfSummary r={r} />}
    </div>
  );
}

/**
 * Acknowledge the shared result with one tap, or say "I disagree" with
 * a note that goes to HR. Either can be taken back.
 */
export function Acknowledge(p: { r: ReviewView }) {
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const { r } = p;
  const day = today(data);
  const may = apprMay("acknowledge", { stage: r.cycle.stage,
    locked: r.cycle.locked, selfSubmitted: r.selfSent,
    managerSubmitted: r.managerSent });
  if (r.ack !== null) {
    return (
      <div className={s.block}>
        <p>{r.ack.kind === "ack"
          ? `You acknowledged this result on ${shortDay(r.ack.on)}.`
          : `You said you disagree on ${shortDay(r.ack.on)}. HR has your ` +
            "note and will talk to you."}</p>
        {r.ack.kind === "disagree" && <p className={s.compAsks}>
          Your note: {r.ack.note}</p>}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => dispatch({ type: "appr-ack-undo",
              reviewId: r.id })}>Take back my answer</button>
        </div>
      </div>
    );
  }
  if (!may.ok) return null;
  return (
    <div className={s.block}>
      <p className={s.muted}>One tap tells HR you have read your result.
        If you disagree, say why and HR will follow up.</p>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => {
            dispatch({ type: "appr-ack", reviewId: r.id,
              ack: { kind: "ack", note: "", on: day } });
            toast.show("Thank you. Your answer is recorded.", () =>
              dispatch({ type: "appr-ack-undo", reviewId: r.id }));
          }}>Acknowledge</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setOpen(true)}>I disagree</button>
      </div>
      <Sheet open={open} title="I disagree with my result"
        onClose={() => setOpen(false)}>
        <form className={s.block} onSubmit={(e) => {
          e.preventDefault();
          if (note.trim() === "") return;
          dispatch({ type: "appr-ack", reviewId: r.id,
            ack: { kind: "disagree", note: note.trim(), on: day } });
          setOpen(false);
          toast.show("Your note went to HR.", () => dispatch({
            type: "appr-ack-undo", reviewId: r.id }));
        }}>
          <div className={s.field}>
            <label htmlFor="dis">What do you disagree with?</label>
            <textarea id="dis" value={note}
              onChange={(e) => setNote(e.target.value)} />
          </div>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={note.trim() === ""}>Send to HR</button>
        </form>
      </Sheet>
    </div>
  );
}
