import { useState, type ReactNode } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { MessageButton } from "../messages/MessageButton";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { mayRecord, recordDraft } from "./actions";
import { KIND_WORD, spanDays } from "./rules";
import type { AbsenceKind } from "./state";
import { StartCall } from "./StartCall";
import s from "./absence.module.css";

type Mode = "sick" | "other" | "unauthorised" | null;

/** Kinds HR may record the day as, besides sick leave. */
const OTHER: readonly AbsenceKind[] = ["annual", "unpaid", "parental",
  "bereavement", "study", "maternity"];

/**
 * What happened to an unexplained absence (24bb): contact the person
 * (message, call), then record the day as sick leave (proof awaited),
 * other leave, or an unauthorised absence (unpaid, with a reason), or
 * keep it open. Only HR acts; everyone else reads. Each action goes
 * through the store, so Home, the bell, the person, the pay run and
 * the trail follow.
 */
export function Resolve(p: { employeeId: string; date: string }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [mode, setMode] = useState<Mode>(null);
  const [until, setUntil] = useState(p.date);
  /* Nothing is pre-chosen: the kind of an "other" record starts empty. */
  const [kind, setKind] = useState<AbsenceKind | "">("");
  const [reason, setReason] = useState("");
  const name = data.people.person(p.employeeId)?.name.en ?? "";
  const female = data.people.person(p.employeeId)?.gender === "female";
  if (!mayRecord(state)) {
    return <p className={s.quiet}>{t("absence.hrDecides")}</p>;
  }
  /* A day count until a kind is chosen; save stays off until then. */
  const pick: AbsenceKind = mode === "sick" ? "sick" : mode === "unauthorised"
    ? "unauthorised" : kind === "" ? "annual" : kind;
  const days = spanDays(pick, p.date, until, state);
  const needReason = mode === "unauthorised" && reason.trim() === "";
  const bad = mode === null || until < p.date || days < 1 || needReason ||
    (mode === "other" && kind === "");
  const save = (): void => {
    if (bad) return;
    const draft = recordDraft(data, state, { employeeId: p.employeeId,
      kind: pick, startDate: p.date, endDate: until,
      reason: mode === "unauthorised" ? reason
        : t("absence.noShowReason"), fromNoShow: true });
    dispatch({ type: "absence-record", draft });
    toast.show(t(mode === "sick" ? "absence.savedSick"
      : "absence.saved", { name }));
    setMode(null);
    setKind("");
    setReason("");
  };
  const me = personFor(data, state.role);
  return (
    <div className={s.resolve}>
      <div className={s.actions}>
        <MessageButton personId={p.employeeId} />
        <StartCall personId={p.employeeId} />
      </div>
      <div className={s.actions} role="group"
        aria-label={t("absence.decide")}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-pressed={mode === "sick"}
          onClick={() => setMode("sick")}>{t("absence.actSick")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-pressed={mode === "other"}
          onClick={() => setMode("other")}>{t("absence.actOther")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-pressed={mode === "unauthorised"}
          onClick={() => setMode("unauthorised")}>
          {t("absence.actUnauth")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            dispatch({ type: "absence-keep-open",
              employeeId: p.employeeId, date: p.date, by: me,
              on: data.people.asOf });
            toast.show(t("absence.keptOpen", { name }));
          }}>{t("absence.actKeep")}</button>
      </div>
      {mode !== null && (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          save();
        }}>
          {mode === "sick" && (
            <p className={s.quiet}>{t("absence.sickNote")}</p>)}
          {mode === "other" && (
            <label className={s.field}>{t("absence.kind")}
              <select value={kind} onChange={(e) =>
                setKind(e.target.value as AbsenceKind)}>
                <option value="" disabled>{t("fixPick.absKind")}</option>
                {OTHER.filter((k) => k !== "maternity" || female)
                  .map((k) => <option key={k} value={k}>
                    {KIND_WORD[k]}</option>)}
              </select></label>)}
          {mode === "unauthorised" && (
            <label className={s.field}>{t("absence.reason")}
              <input value={reason} required
                onChange={(e) => setReason(e.target.value)} /></label>)}
          <label className={s.field}>{t("absence.until")}
            <input type="date" value={until} min={p.date}
              onChange={(e) => setUntil(e.target.value)} /></label>
          <p className={s.quiet} role="status">
            {t("absence.daysTaken", { count: days })}</p>
          <button type="submit" disabled={bad}
            className={`${b.btn} ${b.primary}`}>{t("absence.save")}</button>
        </form>)}
    </div>
  );
}
