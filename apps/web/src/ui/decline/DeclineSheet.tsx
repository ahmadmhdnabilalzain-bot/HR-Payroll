import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  DECLINE_REASON_MAX,
  DECLINE_REASON_MIN,
  cleanReason,
  isDeclineReason,
  reasonLength,
} from "../../demo/decline-reason";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../button.module.css";
import { Sheet } from "../templates";
import tpl from "../templates/templates.module.css";

/**
 * The one sheet that asks why a request is declined, sent back or
 * rejected. Nothing is decided until the submit button is pressed with a
 * reason of 3 to 200 characters; Enter in the field submits when it is
 * valid; Escape and Cancel close it with no change. The field takes
 * focus on open. The title and the submit label come from the page that
 * owns the action (its own verb), so this sheet never says "decline"
 * for a page that says "send back".
 */
export function DeclineSheet(p: {
  open: boolean;
  /** The sheet's title, already translated with the page's verb. */
  title: string;
  /** The submit button's label, already translated with the same verb. */
  submitLabel: string;
  /** A note above the field, for example that one reason covers a batch. */
  note?: string | undefined;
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
  const hint = n === 0 ? t("decline.hint")
    : n < DECLINE_REASON_MIN ? t("decline.short")
      : n > DECLINE_REASON_MAX ? t("decline.long")
        : t("decline.hint");
  return (
    <Sheet open={p.open} title={p.title} onClose={p.onCancel}>
      <form className={tpl.form} onSubmit={submit} noValidate>
        {p.note !== undefined && <p>{p.note}</p>}
        <label className={tpl.field}>
          <span>{t("decline.reasonLabel")}</span>
          <input ref={field} type="text" value={text} autoComplete="off"
            aria-describedby={hintId} aria-invalid={n > 0 && !valid}
            onChange={(e) => setText(e.target.value)} />
        </label>
        <small id={hintId}>{hint}</small>
        <div className={tpl.formActions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={p.onCancel}>{t("decline.cancel")}</button>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!valid}>{p.submitLabel}</button>
        </div>
      </form>
    </Sheet>
  );
}
