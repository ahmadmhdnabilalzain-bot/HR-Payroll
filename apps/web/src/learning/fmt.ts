import type { T } from "../i18n/t";
import type { Course } from "./types";

/** "45 min", "2 h", "1 h 30 min". */
export function durationText(t: T, minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return t("learning.durMin", { m });
  return m === 0 ? t("learning.durHour", { h })
    : t("learning.durHourMin", { h, m });
}

export const validityText = (t: T, c: Course): string =>
  c.validityMonths === null ? t("learning.noLapse")
    : t("learning.validMonths", { count: c.validityMonths });

export const passText = (t: T, c: Course): string =>
  c.passMark === null ? t("learning.notScored")
    : t("learning.passMark", { n: c.passMark });
