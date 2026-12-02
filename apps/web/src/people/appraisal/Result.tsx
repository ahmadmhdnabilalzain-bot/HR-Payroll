import { useLocale } from "../../i18n/LocaleProvider";
import { useState } from "react";
import { apprMay } from "../../demo/data/appraisal-rules";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit/Card";
import { useToast } from "../../ui/Toast";
import { Sheet } from "../../ui/templates";
import { shortDay } from "../team/common";
import { today, type ReviewView } from "./model";
import { ratingWords } from "./pieces";
import { SelfSummary } from "./SelfForm";
import { PlanLink } from "../../talentx/devplan/Link";
import s from "./appraisal.module.css";

/** The shared result: rating, the manager's words, both sets of ratings. */
export function ResultCard(p: { r: ReviewView }) {
  const { t } = useLocale();
  const { r } = p;
  const comment = r.final?.comment ?? r.managerForm.comment;
  const hasMgr = Object.keys(r.managerForm.ratings).length > 0;
  return (
    <div className={s.block}>
      <Card as="div" variant="flat" informational pad="md">
        <div className={s.block}>
          <strong>{t("swPeopleRest.resYourResult",
            { rating: ratingWords(r.finalRating) })}</strong>
          <span className={s.compAsks}>{t("swPeopleRest.resSharedOn",
            { date: shortDay(r.cycle.sharedOn ?? "") })}</span>
        </div>
      </Card>
      <div className={s.field}>
        <span className="label">{t("swPeopleRest.resMgrWrote")}</span>
        <p>{comment === "" ? t("swPeopleRest.resNoComment") : comment}</p>
      </div>
      <PlanLink personId={r.employeeId} />
      {hasMgr && r.template.competencies.map((c) => (
        <div key={c.id} className={s.compRow}>
          <strong>{c.title}</strong>
          <div className={s.pair}>
            <div className={s.pairCell}>
              <span className={s.pairLabel}>{t("swPeopleRest.resYou")}</span>
              <span>{ratingWords(r.selfForm.ratings[c.id])}</span>
            </div>
            <div className={s.pairCell}>
              <span className={s.pairLabel}>{t(
                "swPeopleRest.resYourManager")}</span>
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
  const { t } = useLocale();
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
          ? t("swPeopleRest.resAckDone", { date: shortDay(r.ack.on) })
          : t("swPeopleRest.resDisagreeDone",
            { date: shortDay(r.ack.on) })}</p>
        {r.ack.kind === "disagree" && <p className={s.compAsks}>
          {t("swPeopleRest.resYourNote", { note: r.ack.note })}</p>}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => dispatch({ type: "appr-ack-undo",
              reviewId: r.id })}>{t("swPeopleRest.resTakeBack")}</button>
        </div>
      </div>
    );
  }
  if (!may.ok) return null;
  return (
    <div className={s.block}>
      <p className={s.muted}>{t("swPeopleRest.resOneTap")}</p>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => {
            dispatch({ type: "appr-ack", reviewId: r.id,
              ack: { kind: "ack", note: "", on: day } });
            toast.show(t("swPeopleRest.resThanks"), () =>
              dispatch({ type: "appr-ack-undo", reviewId: r.id }));
          }}>{t("swPeopleRest.resAcknowledge")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setOpen(true)}>{t("swPeopleRest.resDisagree")}</button>
      </div>
      <Sheet open={open} title={t("swPeopleRest.resDisagreeTitle")}
        onClose={() => setOpen(false)}>
        <form className={s.block} onSubmit={(e) => {
          e.preventDefault();
          if (note.trim() === "") return;
          dispatch({ type: "appr-ack", reviewId: r.id,
            ack: { kind: "disagree", note: note.trim(), on: day } });
          setOpen(false);
          toast.show(t("swPeopleRest.resNoteSent"), () => dispatch({
            type: "appr-ack-undo", reviewId: r.id }));
        }}>
          <div className={s.field}>
            <label htmlFor="dis">{t("swPeopleRest.resDisagreeWhat")}</label>
            <textarea id="dis" value={note}
              onChange={(e) => setNote(e.target.value)} />
          </div>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={note.trim() === ""}>{t("swPeopleRest.resSendHr")}</button>
        </form>
      </Sheet>
    </div>
  );
}
