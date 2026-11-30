import type { DemoData } from "../demo/data/types";
import { formatDate } from "../i18n/format";
import type { Lang } from "../i18n/types";

/** "Khalid Al Nuaimi, General manager". */
export function whoIs(d: DemoData, id: string): string {
  const e = d.employee(id);
  return `${e.name.en}, ${e.role.en}`;
}

/** "27 October", with the year only outside 2026 (as the data does). */
export function dayMonth(iso: string, lang: Lang): string {
  const full = formatDate(iso, lang);
  return iso.startsWith("2026-") ? full.replace(/\s*2026$/, "") : full;
}
