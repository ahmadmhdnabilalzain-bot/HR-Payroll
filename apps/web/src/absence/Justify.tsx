import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { RedFlag } from "../hrflags/RedFlag";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { mayRecord } from "./actions";
import { KIND_WORD, proofNeeded, spanDays } from "./rules";
import type { AbsenceKind, AbsenceRecord } from "./state";
import s from "./absence.module.css";

/** What an unauthorised absence can turn out to have been. */
const KINDS: readonly AbsenceKind[] = ["sick", "annual", "parental",
  "bereavement", "study", "maternity"];

/**
 * A justification for an unauthorised absence (24bk). The record is
 * unpaid and shown in red beside the person's name until HR records
 * what it was; recording it turns it into that leave (sick leave waits
 * for its proof) and the flag clears. Only HR; the words stay with
 * the record and out of the audit line.
 */
export function Justify(p: { record: AbsenceRecord }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<AbsenceKind>("sick");
  const [text, setText] = useState("");
  const r = p.record;
  if (r.kind !== "unauthorised" || r.voided) return null;
  const female = data.people.person(r.employeeId)?.gender === "female";
  const days = spanDays(kind, r.startDate, r.endDate, state);
  return (
    <span className={s.resolve}>
      <RedFlag>{t("flags.wUnjustified")}</RedFlag>
      {mayRecord(state) && !open && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setOpen(true)}>{t("absence.justifyTitle")}
        </button>)}
      {mayRecord(state) && open && (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          if (text.trim() === "" || days < 1) return;
          dispatch({ type: "absence-justify", id: r.id, kind, days,
            proofNeeded: proofNeeded(kind, r.startDate, state),
            justification: text, by: personFor(data, state.role),
            on: data.people.asOf });
          toast.show(t("absence.justifySaved"));
          setOpen(false);
        }}>
          <p className={s.quiet}>{t("absence.justifyLede")}</p>
          <label className={s.field}>{t("absence.justifyKind")}
            <select value={kind} onChange={(e) =>
              setKind(e.target.value as AbsenceKind)}>
              {KINDS.filter((k) => k !== "maternity" || female)
                .map((k) => <option key={k} value={k}>
                  {KIND_WORD[k]}</option>)}
            </select></label>
          <label className={s.field}>{t("absence.justifyText")}
            <input value={text} required
              onChange={(e) => setText(e.target.value)} /></label>
          <button type="submit" disabled={text.trim() === ""}
            className={`${b.btn} ${b.primary}`}>
            {t("absence.justifySave")}</button>
        </form>)}
    </span>
  );
}
