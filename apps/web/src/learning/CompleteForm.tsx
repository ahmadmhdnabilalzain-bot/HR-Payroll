import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useLearnDo } from "./actions";
import { ProofPicker, Refusal } from "./bits";
import { checkClaim, type Problem } from "./check";
import { useLearning } from "./store";
import { Card } from "../ui/kit";
import s from "./learning.module.css";

/**
 * "I have completed this": the person says when, gives the score when
 * the course has a pass mark, and attaches proof (a file name or the
 * sample document; nothing is uploaded in the demo). It goes to a
 * manager or HR to confirm or decline. Below the pass mark it is
 * refused here, with the mark in the sentence.
 */
export function CompleteForm(p: { courseId: string; onDone(): void }) {
  const { t, lang } = useLocale();
  const { view, viewer } = useLearning();
  const act = useLearnDo();
  const course = view.course(p.courseId);
  const [on, setOn] = useState(view.asOf);
  const [score, setScore] = useState("");
  const [proof, setProof] = useState("");
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  if (course === undefined) return null;
  const send = (): void => {
    const input = { courseId: p.courseId, completedOn: on, proof,
      score: course.passMark === null || score === "" ? null
        : Number(score) };
    const bad = checkClaim(viewer, view, input);
    setProblem(bad);
    if (bad !== null) return;
    act({ kind: "claim", ...input, note }, "learning.toastSent",
      { course: course.title[lang] });
    p.onDone();
  };
  return (
    <Card variant="flat" pad="md">
    <form className={s.form} aria-label={t("learning.completeFor",
      { course: course.title[lang] })}
    onSubmit={(e) => { e.preventDefault(); send(); }}>
      <div className={s.field}>
        <label className={s.label} htmlFor={`cf-on-${p.courseId}`}>
          {t("learning.completedOn")}</label>
        <input id={`cf-on-${p.courseId}`} type="date" className={s.input}
          value={on} max={view.asOf} onChange={(e) => setOn(e.target.value)}
        />
      </div>
      {course.passMark !== null && (
        <div className={s.field}>
          <label className={s.label} htmlFor={`cf-sc-${p.courseId}`}>
            {t("learning.scoreLabel", { mark: course.passMark })}</label>
          <input id={`cf-sc-${p.courseId}`} type="number" min={0}
            max={100} inputMode="numeric" className={s.input} value={score}
            onChange={(e) => setScore(e.target.value)} />
        </div>)}
      <ProofPicker name={proof} onName={setProof}
        label={t("learning.proofLabel")} sample={`${p.courseId.slice(2)}-` +
          "completion-sample.pdf"} />
      <div className={s.field}>
        <label className={s.label} htmlFor={`cf-nt-${p.courseId}`}>
          {t("learning.noteLabel")}</label>
        <textarea id={`cf-nt-${p.courseId}`} className={s.area}
          value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <Refusal problem={problem} />
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {t("learning.sendForConfirm")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={p.onDone}>{t("learning.cancel")}</button>
      </div>
    </form>
    </Card>
  );
}
