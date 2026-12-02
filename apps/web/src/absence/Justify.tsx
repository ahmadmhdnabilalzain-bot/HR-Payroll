import { useState, type ReactNode } from "react";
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
  /* Nothing is pre-chosen: the kind starts on its placeholder. */
  const [kind, setKind] = useState<AbsenceKind | "">("");
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const r = p.record;
  if (r.kind !== "unauthorised" || r.voided) return null;
  const female = data.people.person(r.employeeId)?.gender === "female";
  const days = kind === "" ? 0 : spanDays(kind, r.startDate, r.endDate,
    state);
  const kindOff = kind === "";
  const textOff = text.trim() === "";
  return (
    <span className={s.resolve}>
      <RedFlag>{t("flags.wUnjustified")}</RedFlag>
      {mayRecord(state) && !open && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setOpen(true)}>{t("absence.justifyTitle")}
        </button>)}
      {mayRecord(state) && open && (
        <form className={s.form} noValidate onSubmit={(e) => {
          e.preventDefault();
          if (textOff || kindOff || days < 1) {
            setTried(true);
            return;
          }
          const chosen = kind as AbsenceKind;
          dispatch({ type: "absence-justify", id: r.id, kind: chosen, days,
            proofNeeded: proofNeeded(chosen, r.startDate, state),
            justification: text, by: personFor(data, state.role),
            on: data.people.asOf });
          toast.show(t("absence.justifySaved"));
          setTried(false);
          setOpen(false);
        }}>
          <p className={s.quiet}>{t("absence.justifyLede")}</p>
          <label className={s.field}>{t("absence.justifyKind")}
            <select value={kind} onChange={(e) =>
              setKind(e.target.value as AbsenceKind)}>
              <option value="" disabled>{t("fixPick.absKind")}</option>
              {KINDS.filter((k) => k !== "maternity" || female)
                .map((k) => <option key={k} value={k}>
                  {KIND_WORD[k]}</option>)}
            </select></label>
          {tried && kindOff && <p className={s.quiet} role="alert">
            {t("fixPick.absKind")}</p>}
          <label className={s.field}>{t("absence.justifyText")}
            <input value={text} required
              onChange={(e) => setText(e.target.value)} /></label>
          {tried && textOff && <p className={s.quiet} role="alert">
            {t("fixPick.absText")}</p>}
          <button type="submit" aria-disabled={kindOff || textOff || undefined}
            className={`${b.btn} ${b.primary}`}>
            {t("absence.justifySave")}</button>
        </form>)}
    </span>
  );
}
