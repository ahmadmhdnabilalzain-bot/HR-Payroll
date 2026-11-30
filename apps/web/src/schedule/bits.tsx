import { useCallback } from "react";
import { formatDate, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useDemo } from "../demo/state";
import { areaTitle, type Row } from "./derive";
import type { Recipient, Schedule } from "./model";
import { useSay } from "./words";

/** The small text helpers the screens share (words, dates, sizes). */
export function useFmt() {
  const { lang } = useLocale();
  const { data } = useDemo();
  const say = useSay();
  const when = useCallback((iso: string): string =>
    `${formatDate(iso.slice(0, 10), lang)} ${iso.slice(11, 16)}`,
  [lang]);
  const freq = useCallback((s: Schedule): string => s.freq === "daily"
    ? say("fq.daily", { time: s.time }) : s.freq === "weekly"
      ? say("fq.weekly", { time: s.time,
        weekday: say(`day.${s.weekday}` as "day.0") })
      : say("fq.monthly", { time: s.time, day: formatNumber(s.day, lang) }),
  [say, lang]);
  const role = useCallback((r: string): string =>
    say(`role.${r}` as "role.hr"), [say]);
  const who = useCallback((r: Recipient): string => r.kind === "role"
    ? say("who.role", { name: role(r.role) })
    : data.people.person(r.id)?.name[lang] ?? r.id, [say, role, data, lang]);
  const people = useCallback((rs: readonly Recipient[]): string =>
    rs.map(who).join(", "), [who]);
  const size = useCallback((bytes: number): string => bytes < 1024
    ? say("size.b", { n: formatNumber(bytes, lang) })
    : say("size.kb", { n: (Math.round(bytes / 102.4) / 10)
      .toFixed(1) }), [say, lang]);
  const report = useCallback((r: Pick<Row, "areaId" | "viewName">):
    string => r.viewName !== null
    ? say("view.of", { name: r.viewName })
    : r.areaId === null ? say("view.gone")
      : areaTitle(r.areaId, lang), [say, lang]);
  const owner = useCallback((id: string): string =>
    data.people.person(id)?.name[lang] ?? id, [data, lang]);
  return { say, lang, when, freq, role, who, people, size, report,
    owner };
}
