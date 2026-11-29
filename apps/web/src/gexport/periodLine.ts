import { formatDate } from "../i18n/format";
import { exportedOn, type GexEvent } from "./model";
import { say } from "./words";

/** "Exported on 29 Nov 2026" for a month exported whole, else null. */
export function exportedLine(log: readonly GexEvent[], period: string,
  lang: "en" | "ar"): string | null {
  const on = exportedOn(log, period);
  return on === null ? null
    : say(lang, "x.exportedOn", { date: formatDate(on, lang) });
}
