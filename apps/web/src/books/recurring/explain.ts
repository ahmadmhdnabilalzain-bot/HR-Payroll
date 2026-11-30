import { fils, recurDateWork, type RecurTemplate } from "@payroll/engine";
import type { Explanation } from "../../components/explain/types";
import type { Say } from "./words";

/** The total of a template's debits, in fils (it equals the credits). */
export const recurTotal = (t: RecurTemplate): bigint =>
  t.lines.reduce((n, l) => n + l.debit, 0n);

/**
 * Why the next run has this date and these amounts: the rule that
 * produced the date (a clamp is said), and each line as saved. Text
 * arrives in the reader's language through `say`; money stays fils.
 */
export function recurExplain(t: RecurTemplate, period: string,
  say: Say, acct: (code: string) => string, dateText: string)
  : Explanation {
  const w = recurDateWork(t, period);
  const ruleText = t.dayRule === "last" ? say("x.ruleLast")
    : say("x.ruleDay", { n: t.dayRule });
  const total = recurTotal(t);
  const fromT = say("x.fromTemplate");
  return {
    id: `recurring:${t.id}:${period}`,
    title: say("x.title"),
    subject: t.name,
    summary: say("x.summary", { name: t.name, period, date: dateText }),
    result: { label: say("x.result"),
      value: { kind: "money", fils: fils(total) } },
    inputs: [
      { label: say("x.freq"), from: fromT,
        value: { kind: "text", text: say(`freq.${t.frequency}`) } },
      { label: say("x.period"), from: fromT,
        value: { kind: "text", text: period } },
      { label: say("x.rule"), from: fromT,
        value: { kind: "text", text: t.dayRule === "last" ? say("day.last")
          : say("day.n", { n: t.dayRule }) } },
      { label: say("x.date"), from: fromT,
        value: { kind: "text", text: dateText } }],
    rules: [
      { text: ruleText, status: "convention", statusLabel: null,
        citation: null },
      ...(w.clamped ? [{ text: say("x.ruleClamp", { n: w.asked ?? 0,
        day: w.day }), status: "convention" as const, statusLabel: null,
      citation: null }] : []),
      { text: say("x.rulePeriod"), status: "convention", statusLabel: null,
        citation: null }],
    steps: [
      ...t.lines.filter((l) => l.debit > 0n).map((l) => ({
        text: say("x.line", { account: acct(l.account),
          side: say("x.dr") }),
        value: { kind: "money" as const, fils: fils(l.debit) },
        op: "add" as const })),
      { text: say("x.total"),
        value: { kind: "money", fils: fils(total) }, op: "total" }],
    notComputed: [], scope: say("x.scope") };
}

