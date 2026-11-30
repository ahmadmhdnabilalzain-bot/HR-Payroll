import { indicatorBar } from "@payroll/time-client/clock";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, sessionOf } from "./model";
import { useClockActions, WORDS } from "./useClock";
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

/** The one-tap clock on a phone, on every page: the next action. */
export function PhoneClock() {
  const { state } = useDemo();
  const c = useClockActions();
  const next = c.kinds[0];
  if (state.readOnly || next === undefined) return <>{c.sheets}</>;
  return (
    <div className={s.phone}>
      <button type="button" className={s.phoneBtn}
        onClick={() => c.begin(next)}>{WORDS[next]}</button>
      {c.sheets}
    </div>
  );
}
