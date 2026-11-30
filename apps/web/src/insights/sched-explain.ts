import { count, text, type Explanation, type ExplainRule }
  from "../components/explain/types";
import { PRODUCT_NAME } from "../brand";
import { formatDate, formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { weekStart } from "./calc";
import type { DataKind } from "./model";
import { DEMO_END, type SchedEvent } from "./sched";
import { say, type WordKey } from "./words";

/**
 * The working behind the two figures of the schedule page: the rows
 * loaded (added up week by week, so the drawer's sum check holds) and
 * the day loaded through (read from the runs). Same rows as the screen.
 */
const rule = (lang: Lang, key: WordKey): ExplainRule => ({
  text: say(lang, key), status: "convention", statusLabel: null,
  citation: say(lang, "x.cite", { product: PRODUCT_NAME[lang] }) });

const kindWord = (k: DataKind, lang: Lang): string =>
  say(lang, `i.kind.${k}` as WordKey);

export function explainRows(kind: DataKind, rows: readonly { date: string }[],
  through: string | null, lang: Lang): Explanation {
  const byWeek = new Map<string, number>();
  for (const r of rows) {
    const w = weekStart(r.date);
    byWeek.set(w, (byWeek.get(w) ?? 0) + 1);
  }
  const weeks = [...byWeek.entries()].sort(([a], [b]) => a < b ? -1 : 1);
  const n = (v: number): string => formatNumber(v, lang);
  const shown = through ?? DEMO_END;
  return { id: `sched:rows:${kind}`,
    title: say(lang, "sc.x.rows.title", { kind: kindWord(kind, lang) }),
    subject: say(lang, "r.src.demo"),
    summary: say(lang, "sc.x.rows.summary"),
    result: { label: say(lang, "sc.col.rows"),
      value: count(rows.length, n(rows.length)) },
    inputs: [{ label: say(lang, "sc.col.rows"),
      value: count(rows.length, n(rows.length)),
      from: say(lang, "sc.x.rows.from", { date: formatDate(shown, lang) }) }],
    rules: [rule(lang, "sc.x.rows.rule")],
    steps: [...weeks.map(([w, c]) => ({
      text: say(lang, "f.week", { date: formatDate(w, lang) }),
      value: count(c, n(c)), op: "add" as const })),
    { text: say(lang, "x.step.total"),
      value: count(rows.length, n(rows.length)), op: "total" as const }],
    notComputed: [say(lang, "sc.x.rows.not"), say(lang, "x.not.people")],
    scope: say(lang, "x.scope") };
}

export function explainThrough(kind: DataKind, log: readonly SchedEvent[],
  through: string | null, lang: Lang): Explanation {
  const runs = log.filter((e) => e.kind === "run" && e.data === kind);
  const shown = through === null ? "-" : formatDate(through, lang);
  return { id: `sched:through:${kind}`,
    title: say(lang, "sc.x.through.title", { kind: kindWord(kind, lang) }),
    subject: say(lang, "r.src.demo"),
    summary: say(lang, "sc.x.through.summary"),
    result: { label: say(lang, "sc.col.through"), value: text(shown) },
    inputs: [{ label: say(lang, "sc.x.through.input"),
      value: count(runs.length, formatNumber(runs.length, lang)),
      from: say(lang, "sc.x.from") }],
    rules: [rule(lang, "sc.x.rows.rule")],
    steps: runs.length === 0
      ? [{ text: say(lang, "sc.x.through.whole"), value: text(shown) }]
      : runs.map((e) => ({ text: say(lang, "sc.x.through.run", {
        on: formatDate(e.on, lang), through: e.kind === "run"
          ? formatDate(e.through, lang) : "" }),
      value: text(e.kind === "run" ? formatDate(e.through, lang) : "") })),
    notComputed: [say(lang, "x.not.people")],
    scope: say(lang, "x.scope") };
}
