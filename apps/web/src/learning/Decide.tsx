import { useState } from "react";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { canDecide } from "./access";
import { useLearnDo } from "./actions";
import { Refusal } from "./bits";
import { checkDecide, type Problem } from "./check";
import { useLearning } from "./store";
import s from "./learning.module.css";

/**
 * Confirm or decline one completion, in place. It shows what the person
 * sent (when, the score, the file's name) so the choice is made on the
 * evidence, and a decline needs a reason the person can act on. Nobody
 * decides their own: the buttons are not drawn for the person.
 */
export function Decide(p: { personId: string; courseId: string }) {
  const { t, lang } = useLocale();
  const { view, viewer } = useLearning();
  const act = useLearnDo();
  const [why, setWhy] = useState(false);
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const e = view.enrol(p.personId, p.courseId);
  const course = view.course(p.courseId);
  if (e === undefined || course === undefined || e.state !== "review" ||
    e.claim === null) return null;
  const go = (decision: "confirm" | "decline"): void => {
    const bad = checkDecide(viewer, view, p.personId, p.courseId, decision,
      note);
    setProblem(bad);
    if (bad !== null) return;
    act({ kind: "decide", personId: p.personId, courseId: p.courseId,
      decision, note }, decision === "confirm" ? "learning.toastConfirmed"
      : "learning.toastDeclined", { course: course.title[lang] });
  };
  return (
    <div className={s.block} data-testid="decide">
      <p className={s.sub}>{t("learning.claimLine", {
        day: formatDate(e.claim.on, lang),
        score: e.claim.score === null ? "–" : e.claim.score,
        file: e.claim.proof })}
      {e.claim.note === "" ? "" : ` ${e.claim.note}`}</p>
      {canDecide(viewer, p.personId) ? (
        <>
          {why && (
            <div className={s.field}>
              <label className={s.label} htmlFor={`dc-${p.courseId}-${
                p.personId}`}>{t("learning.declineReason")}</label>
              <textarea id={`dc-${p.courseId}-${p.personId}`}
                className={s.area} value={note}
                onChange={(x) => setNote(x.target.value)} />
            </div>)}
          <Refusal problem={problem} />
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => go("confirm")}>{t("learning.confirm")}
            </button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => (why ? go("decline") : setWhy(true))}>
              {why ? t("learning.declineDo") : t("learning.decline")}
            </button>
          </div>
        </>) : <p className={s.muted}>{t("learning.notYoursToConfirm")}</p>}
    </div>
  );
}
