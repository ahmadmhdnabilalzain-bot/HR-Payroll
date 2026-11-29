import { useEffect, useMemo, useState } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useSessionClock } from "./clock";
import { clockTime, ensureSince, readSince } from "./since";
import { sessionSettings } from "./settings";
import s from "./session.module.css";

/** How often the page looks at the clock again. */
const LOOK_MS = 30_000;

/**
 * The quiet reminder: after a long stretch signed in (8 hours unless
 * the tenant says otherwise), one line in the shell, which can be
 * dismissed. It comes back at the next sign-in, not on a reload.
 */
export function LongSessionNotice() {
  const { state } = useDemo();
  const { lang, t } = useLocale();
  const cfg = useMemo(() => sessionSettings(), []);
  const clock = useSessionClock();
  const on = state.signedIn && cfg.enabled && clock !== null;
  const [now, setNow] = useState<number | null>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (clock === null || !on) return undefined;
    ensureSince(clock.now());
    const look = (): void => setNow(clock.now());
    look();
    const h = setInterval(look, LOOK_MS);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(h);
      document.removeEventListener("visibilitychange", look);
    };
  }, [on, clock]);
  const since = readSince();
  if (!on || gone || since === null || now === null) return null;
  if (now - since < cfg.longSessionMs) return null;
  return (
    <div className={s.notice} role="status"
      aria-label={t("shell.sinceLabel")}>
      <span>{t("shell.sinceNotice",
        { time: clockTime(since, lang) })}</span>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => setGone(true)}>
        {t("shell.sinceDismiss")}
      </button>
    </div>
  );
}
