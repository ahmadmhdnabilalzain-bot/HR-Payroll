import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import type { NoteRow } from "../kernel/define";
import { evaluateAll, isCurrent, valueText, watchText, addDays,
  type Fired } from "./alerts-calc";
import { loadSocial, loadWebsite } from "./data";
import { rulesOf, SEATS, type Rule } from "./rules";
import { can } from "./seats";
import { seedNameIn as ruleNameIn } from "./seed-names";
import { say } from "./words";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];
const dayText = (iso: string): string =>
  `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}`;

const DAY = 86400000;
const stamp = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)),
  Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const agoText = (iso: string, asOf: string): string => {
  const n = Math.round((stamp(asOf) - stamp(iso)) / DAY);
  return n <= 0 ? "Today" : n === 1 ? "Yesterday" : `${n} days ago`;
};

/** May this seat see what the rule watches (its data and, for spend,
 * the money)? */
const seesRule = (s: DemoState, rule: Rule): boolean =>
  can(s, rule.data) && (rule.metric !== "spend" || can(s, "spend"));

/** One inbox row for a crossing. No person, no spend amount. */
export function alertRow(rule: Rule, f: Fired, me: string, asOf: string)
  : NoteRow {
  const en = (k: Parameters<typeof say>[1], v = {}): string =>
    say("en", k, v);
  const ar = (k: Parameters<typeof say>[1], v = {}): string =>
    say("ar", k, v);
  const body = (lang: "en" | "ar"): string => {
    const t = lang === "en" ? en : ar;
    const watch = watchText(rule, lang);
    return rule.metric === "spend"
      ? t("al.n.bodyM", { watch, week: f.weekStart })
      : t("al.n.body", { watch, week: f.weekStart,
        value: valueText(rule.metric, f.value, lang) });
  };
  const end = addDays(f.weekStart, 6);
  const at = end > asOf ? asOf : end;
  return { id: `insights:${f.ruleSeq}:${f.weekStart}`, assigneeId: me,
    read: false, level: "info",
    title: en("al.n.title", { name: ruleNameIn(rule.name, "en") }),
    body: body("en"),
    createdOn: { iso: at, display: dayText(at) },
    agoText: agoText(at, asOf),
    source: { kind: "insights", id: `${f.ruleSeq}:${f.weekStart}` },
    target: "#/insights/alerts", href: "#/insights/alerts",
    ar: { title: ar("al.n.title", { name: ruleNameIn(rule.name, "ar") }),
      text: body("ar") } };
}

/**
 * The inbox rows of the alert rules: one for each rule that crossed in
 * the last complete week of its data, for each notified seat that is the
 * signed-in role and may see that data. With no rules there are none, so
 * the default story does not move. In-app only: nothing is sent.
 */
export function alertNotes(d: DemoData, s: DemoState)
  : readonly NoteRow[] {
  const rules = rulesOf(s.insRules).filter((r) => r.enabled &&
    SEATS.some((x) => x === s.role) &&
    r.notify.some((x) => x === s.role) && seesRule(s, r));
  if (rules.length === 0) return [];
  const web = loadWebsite(s.insLog)?.rows ?? [];
  const soc = loadSocial(s.insLog)?.rows ?? [];
  const ev = evaluateAll(rules, web, soc);
  const me = personFor(d, s.role);
  const asOf = d.payCalendar().asOf;
  return ev.fired.flatMap((f) => {
    const rule = rules.find((r) => r.seq === f.ruleSeq);
    return rule !== undefined && isCurrent(f, rule, ev)
      ? [alertRow(rule, f, me, asOf)] : [];
  });
}
