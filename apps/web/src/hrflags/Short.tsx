import { useState } from "react";
import { hm } from "../absence/classify";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { shortDaysOf } from "./flags";
import { shortItemId } from "./notes";
import { shortKey } from "./state";
import s from "./flags.module.css";

/** HR's answer on one short day: justified clears the flag with no
 * pay effect; not justified stays flagged and counts as the client's
 * policy says (with none set, no deduction). */
export function ShortFix(p: { employeeId: string; date: string }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  if (state.role !== "hr" || state.readOnly) {
    return <p className={s.muted}>{t("flags.hrDecides")}</p>;
  }
  const note = state.shortNotes[shortKey(p.employeeId, p.date)];
  const answer = (status: "justified" | "not-justified",
    reason: string): void => {
    dispatch({ type: "hrf-short-decide", employeeId: p.employeeId,
      date: p.date, status, reason, by: personFor(data, state.role),
      on: data.people.asOf, role: state.role });
    toast.show(t(status === "justified" ? "flags.markedJustified"
      : "flags.markedNot"));
  };
  return (
    <div className={s.form}>
      <p className={s.note}>{note === undefined || note.reason === ""
        ? t("flags.noReason") : `${t("flags.theirWords")} ${note.reason}`}
      </p>
      {note?.fileName != null && (
        <p className={s.muted}>{t("flags.fileSent", {
          name: note.fileName })}</p>)}
      <DeclineReason reason={note?.decision?.status === "not-justified"
        ? note.decision.reason : null} />
      <div className={s.stack}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => answer("justified", "")}>
          {t("flags.justified")}</button>
        <DeclineControl label={t("flags.notJustified")}
          title={t("flags.notJustifiedTitle")}
          submitLabel={t("flags.notJustifiedSubmit")}
          className={`${b.btn} ${b.secondary}`}
          onDecline={(reason) => answer("not-justified", reason)} />
      </div>
      <p className={s.muted}>{t("flags.policyNote")}</p>
    </div>
  );
}

function WriteForm(p: { employeeId: string; date: string;
  onDone(): void }) {
  const { t } = useLocale();
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<string | null>(null);
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      if (reason.trim() === "") return;
      dispatch({ type: "hrf-short-reason", employeeId: p.employeeId,
        date: p.date, reason, fileName: file, on: data.people.asOf });
      toast.show(t("flags.sent"));
      p.onDone();
    }}>
      <label>{t("flags.reasonLabel", { date: p.date })}
        <textarea value={reason} required rows={3}
          onChange={(e) => setReason(e.target.value)} /></label>
      <label>{t("flags.attach")}
        <input type="file" onChange={(e) =>
          setFile(e.target.files?.[0]?.name ?? null)} /></label>
      <div className={s.stack}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={reason.trim() === ""}>{t("flags.sendToHr")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={p.onDone}>{t("flags.cancel")}</button>
      </div>
    </form>
  );
}

/** The employee's own Home card: days below the standard hours, with
 * 'Write to HR about this day'. Nothing shows when there are none. */
export function HoursBelow() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const [open, setOpen] = useState<string | null>(null);
  const me = personFor(data, state.role);
  const rows = shortDaysOf(data, state).get(me) ?? [];
  if (rows.length === 0) return null;
  return (
    <section className={s.panel} aria-labelledby="below-title"
      data-testid="hours-below">
      <h2 id="below-title" className={s.panelTitle}>
        {t("flags.cardTitle")}</h2>
      <p className={s.muted}>{t("flags.cardLede")}</p>
      <ul className={s.list}>
        {rows.map((r) => {
          const note = state.shortNotes[shortKey(me, r.date)];
          return (
            <li key={r.date}>
              <div className={s.row}>
                <span className={s.name}>{r.date}</span>
                <span>{t("flags.belowLine", { worked: hm(r.worked),
                  standard: hm(r.standard) })}</span>
                {note === undefined ? (
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => setOpen(r.date)}>
                    {t("flags.writeToHr")}</button>
                ) : (
                  <a href={itemHref("shortfall", shortItemId(me, r.date))}>
                    {t(note.decision === null ? "flags.waitingHr"
                      : "flags.hrAnswered")}</a>)}
              </div>
              <DeclineReason className={s.muted} reason={note?.decision
                ?.status === "not-justified" ? note.decision.reason : null} />
              {open === r.date && (
                <WriteForm employeeId={me} date={r.date}
                  onDone={() => setOpen(null)} />)}
            </li>);
        })}
      </ul>
    </section>
  );
}
