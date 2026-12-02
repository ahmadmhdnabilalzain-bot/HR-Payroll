import { useId, useState, type FormEvent } from "react";
import { useOptionalDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../Button";
import { amountsHidden, MONEY_MASK } from "../mask";
import b from "../button.module.css";
import { Sheet } from "./Sheet";
import s from "./templates.module.css";
import { trackWork } from "../work";

export type FieldKind = "text" | "number" | "date" | "select" | "textarea";

export interface FormField {
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  options?: { value: string; label: string }[];
  help?: string;
  /** Help that depends on the other values (wins over `help`). */
  helpFor?(values: FormValues): string;
  initial?: string;
  /** A money field: shows the mask, read-only, while amounts hide. */
  money?: true;
}

export type FormValues = Record<string, string>;

/** A line the sheet shows before sending, and the submit label it
 * changes to (for example "Replace it" when the item is already waiting). */
export interface FormNotice {
  text: string;
  submitLabel: string;
}

/**
 * FA, form with approval: a side sheet whose submit sends the request
 * to the approvals inbox with the maker and checker named. `onSubmit`
 * returns an error sentence, or null when the request was recorded
 * (the builder dispatches its own store action there); it may return
 * a promise, and while that is pending the button shows its working
 * word ("Sending...") and does nothing.
 */
export function ApprovalForm(p: {
  open: boolean;
  title: string;
  fields: FormField[];
  maker: string;
  checker: string;
  /** Replaces the "Prepared by, decides" line (a chain of steps). */
  route?: string;
  submitLabel: string;
  /** Read from the current values; shows a line before sending. */
  notice?(values: FormValues): FormNotice | null;
  onSubmit(values: FormValues): string | null | Promise<string | null>;
  onClose(): void;
}) {
  const { t } = useLocale();
  const demo = useOptionalDemo();
  const hidden = demo !== null && amountsHidden(demo.state);
  const id = useId();
  const [values, setValues] = useState<FormValues>(() =>
    Object.fromEntries(p.fields.map((f) => [f.key, f.initial ?? ""])));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    const missing = p.fields.find((f) => f.required === true &&
      (values[f.key] ?? "").trim() === "");
    if (missing !== undefined) {
      setError(t(hidden && missing.money === true ? "tpl.amountsHidden"
        : "tpl.required", { field: missing.label }));
      return;
    }
    const done = (err: string | null): void => {
      setSaving(false);
      if (err === null) p.onClose();
      else setError(err);
    };
    const out = p.onSubmit(values);
    if (typeof out === "string" || out === null) {
      done(out);
      return;
    }
    setSaving(true);
    void trackWork(out).then(done, () => done(t("tpl.saveFailed")));
  };
  const notice = p.notice?.(values) ?? null;
  const set = (k: string, v: string): void => {
    setValues({ ...values, [k]: v });
    setError(null);
  };
  return (
    <Sheet open={p.open} title={p.title} onClose={p.onClose}>
      <form className={s.form} onSubmit={submit} noValidate>
        {p.fields.map((f) => (
          <label key={f.key} className={s.field}>
            <span>{f.label}</span>
            {f.kind === "select" ? (
              <select value={values[f.key]} required={f.required}
                onChange={(e) => set(f.key, e.target.value)}>
                {(f.options ?? []).map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : f.kind === "textarea" ? (
              <textarea value={values[f.key]} rows={3}
                onChange={(e) => set(f.key, e.target.value)} />
            ) : (
              <input type={f.money === true && hidden ? "text" : f.kind}
                value={f.money === true && hidden ? MONEY_MASK
                  : values[f.key]}
                readOnly={f.money === true && hidden}
                required={f.required}
                onChange={(e) => set(f.key, e.target.value)} />
            )}
            {f.helpFor !== undefined ? <small>{f.helpFor(values)}</small>
              : f.help !== undefined && <small>{f.help}</small>}
          </label>
        ))}
        <p className={s.route} id={`${id}-route`}>
          {p.route ?? t("tpl.makerChecker", { maker: p.maker,
            checker: p.checker })}
        </p>
        {notice !== null && <p className={s.notice} role="status">
          {notice.text}</p>}
        {error !== null && <p className={s.error} role="alert">{error}</p>}
        <div className={s.formActions}>
          <Button type="submit" variant="primary" loading={saving}
            working={`${t("tpl.saving")}…`}
            aria-describedby={`${id}-route`}>
            {notice?.submitLabel ?? p.submitLabel}</Button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={p.onClose}>{t("tpl.cancel")}</button>
        </div>
      </form>
    </Sheet>
  );
}
