import { useId, useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import type { OkrConfidence } from "../demo/data/okr-types";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { amountsHidden, MONEY_MASK, useMaskText } from "../ui/mask";
import { useOkrDo } from "./actions";
import { fmtValue } from "./fmt";
import type { Kr } from "./model";
import { CONF_KEY } from "./parts";
import s from "./okr.module.css";

const CHOICES: readonly OkrConfidence[] = ["on-track", "watch",
  "off-track"];

/** What a person most likely reports, from how the number stands. */
const suggest = (k: Kr): OkrConfidence => k.status === "at-risk"
  ? "watch" : k.confidence ?? "on-track";

/**
 * The weekly check-in: the new value (prefilled with the last one;
 * left out when a source feeds the key result), how confident the owner
 * is, and a line of comment. Saving is one tap; the toast can undo it.
 */
export function CheckInForm(p: { k: Kr; onSaved?: () => void }) {
  const { t } = useLocale();
  const run = useOkrDo();
  const mask = useMaskText();
  const hide = amountsHidden(useDemo().state) && p.k.unit === "money";
  const id = useId();
  const k = p.k;
  const [value, setValue] = useState(String(k.current));
  const [conf, setConf] = useState<OkrConfidence>(suggest(k));
  const [comment, setComment] = useState("");
  const n = Number(value);
  const bad = !k.live && (value.trim() === "" || Number.isNaN(n) || n < 0);
  const save = (): void => {
    run({ kind: "checkin", krId: k.id, value: k.live ? null : n,
      confidence: conf, comment: comment.trim() },
      t("swOkrOps.okrCiSaved"));
    setComment("");
    p.onSaved?.();
  };
  return (
    <form className={s.form}
      aria-label={t("swOkrOps.okrCiAria", { title: k.title })}
      onSubmit={(e) => { e.preventDefault(); if (!bad) save(); }}>
      {k.live ? (
        <p className={s.muted}>{t("swOkrOps.okrCiLive")}</p>
      ) : (
        <label className={s.field} htmlFor={`${id}-v`}>
          <span>{t("swOkrOps.okrCiWhere", {
            from: mask(fmtValue(k.unit, k.start)),
            to: mask(fmtValue(k.unit, k.target)) })}</span>
          <input id={`${id}-v`} className={s.input} inputMode="decimal"
            dir="ltr" readOnly={hide} value={hide ? MONEY_MASK : value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={bad} />
        </label>
      )}
      <fieldset className={s.choices}>
        <legend className={s.muted}>{t("swOkrOps.okrCiConfident")}</legend>
        {CHOICES.map((c) => (
          <label key={c} className={s.choice}>
            <input type="radio" name={`${id}-c`} checked={conf === c}
              onChange={() => setConf(c)} />{t(CONF_KEY[c])}
          </label>
        ))}
      </fieldset>
      <label className={s.field} htmlFor={`${id}-t`}>
        <span>{t("swOkrOps.okrCiLine")}</span>
        <textarea id={`${id}-t`} className={`${s.input} ${s.area}`}
          value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={bad}>{t("swOkrOps.okrCiSave")}</button>
      </div>
    </form>
  );
}
