import { useEffect, useRef, useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { beginWork, WORK_END, WORK_START } from "./work";
import s from "./ProgressLine.module.css";

/** Wait before the line shows, so a quick save never flashes it. */
const GRACE_MS = 60;

/**
 * The thin progress line at the top of the window (24cr): ink, 2 px,
 * drawn within 100 ms of work starting (a save, a page still on its
 * way) and gone when the last piece of work ends. It sits over the
 * page and takes no clicks; it never holds a figure back. Reduced
 * motion: the same line, still, at half ink.
 */
export function ProgressLine() {
  const { t } = useLocale();
  const count = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const clear = (): void => {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
    };
    const start = (): void => {
      count.current += 1;
      if (count.current === 1) {
        clear();
        timer.current = setTimeout(() => setOn(true), GRACE_MS);
      }
    };
    const end = (): void => {
      count.current = Math.max(0, count.current - 1);
      if (count.current === 0) {
        clear();
        setOn(false);
      }
    };
    window.addEventListener(WORK_START, start);
    window.addEventListener(WORK_END, end);
    return () => {
      window.removeEventListener(WORK_START, start);
      window.removeEventListener(WORK_END, end);
      clear();
    };
  }, []);
  return (
    <div className={s["line"]} data-on={on ? "true" : undefined}
      role="progressbar" aria-label={t("kit.loading")}
      aria-hidden={on ? undefined : true} />
  );
}

/**
 * Put it in a Suspense fallback: the line shows while the fallback
 * does, and says nothing itself.
 */
export function Pending() {
  useEffect(() => beginWork(), []);
  return null;
}
