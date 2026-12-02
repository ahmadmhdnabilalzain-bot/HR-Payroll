import { useEffect, useState } from "react";
import { indicatorBar } from "@payroll/time-client/clock";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, sessionOf } from "./model";
import { isTextEntry } from "./phoneBar";
import { useClockActions } from "./useClock";
import { ACTION_WORD } from "./words";
import s from "./clock.module.css";

/**
 * The bar that says tracking is on. It is drawn from the same rule the
 * store checks (indicatorBar): visible whenever tracking runs, with a
 * Pause beside it, and Resume while paused. Mounted once in the shell.
 */
export function IndicatorBar() {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const me = meOf(data, state);
  const bar = indicatorBar(sessionOf(data, state, me));
  if (!bar.visible || state.readOnly) return null;
  return (
    <div className={s.bar} role="status" aria-live="polite">
      <span>{bar.text}</span>
      <button type="button" className={s.barBtn} onClick={() => dispatch(
        { type: bar.action === "pause" ? "clock-pause" : "clock-resume",
          employeeId: me })}>
        {bar.action === "pause" ? t("swMisc.clockPause")
          : t("swMisc.clockResume")}</button>
    </div>
  );
}

/** True while a text field has focus (the on-screen keyboard is up). */
function useTextFocus(): boolean {
  const [typing, setTyping] = useState(() =>
    isTextEntry(document.activeElement));
  useEffect(() => {
    const onIn = (e: FocusEvent): void =>
      setTyping(isTextEntry(e.target as Element | null));
    const onOut = (e: FocusEvent): void =>
      setTyping(isTextEntry(e.relatedTarget as Element | null));
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);
  return typing;
}

/**
 * The one-tap clock on a phone: the next action, in the reader's
 * language. Shown only where the route allows it (phoneBar.ts); it steps
 * aside while a text field has focus. Its sheets stay mounted.
 */
export function PhoneClock() {
  const { state } = useDemo();
  const { t } = useLocale();
  const c = useClockActions();
  const typing = useTextFocus();
  const next = c.kinds[0];
  if (state.readOnly || next === undefined || typing) {
    return <>{c.sheets}</>;
  }
  return (
    <div className={s.phone} data-phone-clock="">
      <button type="button" className={s.phoneBtn}
        onClick={() => c.begin(next)}>{t(ACTION_WORD[next])}</button>
      {c.sheets}
    </div>
  );
}
