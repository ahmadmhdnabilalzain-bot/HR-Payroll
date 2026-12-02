import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  DECLINE_REASON_MAX,
  DECLINE_REASON_MIN,
  cleanReason,
  isDeclineReason,
  reasonLength,
} from "../demo/decline-reason";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Sheet } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";

/**
 * The sheet that asks why a leave request is declined. Nothing is
 * declined until "Decline request" is pressed with a reason of 3 to 200
 * characters; Enter in the field submits when it is valid; Escape and
 * Cancel close it with no change. The field takes focus on open.
 */
export function DeclineSheet(p: {
  open: boolean;
  /** Whose request it is, for the title and the hint. */
  name: string;
  onCancel(): void;
  onDecline(reason: string): void;
}) {
  const { t } = useLocale();
  const [text, setText] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const valid = isDeclineReason(text);
  const n = reasonLength(text);
  useEffect(() => {
    if (!p.open) return;
    setText("");
    field.current?.focus();
  }, [p.open]);
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (valid) p.onDecline(cleanReason(text));
  };
  const hint = n === 0 ? t("timeoff.declineReasonHint", { name: p.name })
    : n < DECLINE_REASON_MIN ? t("timeoff.declineReasonShort")
      : n > DECLINE_REASON_MAX ? t("timeoff.declineReasonLong")
        : t("timeoff.declineReasonHint", { name: p.name });
  return (
    <Sheet open={p.open} title={t("timeoff.declineTitle",
      { name: p.name })} onClose={p.onCancel}>
      <form className={tpl.form} onSubmit={submit} noValidate>
        <label className={tpl.field}>
          <span>{t("timeoff.declineReasonLabel")}</span>
          <input ref={field} type="text" value={text} autoComplete="off"
            aria-describedby={hintId} aria-invalid={n > 0 && !valid}
            onChange={(e) => setText(e.target.value)} />
        </label>
        <small id={hintId}>{hint}</small>
        <div className={tpl.formActions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={p.onCancel}>{t("timeoff.declineCancel")}</button>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!valid}>{t("timeoff.declineSubmit")}</button>
        </div>
      </form>
    </Sheet>
  );
}
