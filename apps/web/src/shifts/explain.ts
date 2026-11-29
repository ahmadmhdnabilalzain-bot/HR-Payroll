import type { Fils } from "@payroll/engine";
import type { Explanation, ExplainRule, ExplainStep }
  from "../components/explain";
import type { ExtraPay } from "../demo/data/shifts-types";

/** One person's rostered extra pay, with the words to name it. */
export interface ExtraEntry { name: string; extra: ExtraPay }

const hm = (m: number): string => `${String(Math.floor(m / 60))}h ` +
  `${String(m % 60).padStart(2, "0")}m`;

/**
 * "How was this worked out": the engine's day sheets (what was worked
 * beyond the normal day, or on a rest day) and then the engine's
 * payslip lines that price them. Nothing is typed here; every number
 * comes from the engine and the rule is named on each line.
 */
export function extraExplanation(id: string, title: string,
  subject: string, entries: readonly ExtraEntry[]): Explanation | undefined {
  const total = entries.reduce((n, e) => n + e.extra.amount, 0n) as Fils;
  if (total === 0n) return undefined;
  const inputs = entries.flatMap((e) => e.extra.days.map((day) => ({
    label: `${e.name}, ${day.date}`,
    value: { kind: "text" as const, text: day.restDayMinutes > 0
      ? `${hm(day.restDayMinutes)} worked on a rest day or holiday`
      : `${hm(day.overtimeMinutes)} beyond the normal day` +
        (day.nightMinutes > 0 ? `, ${hm(day.nightMinutes)} at night`
          : "") },
    from: `Day sheet of the ${day.label.toLowerCase()} shift` })));
  const rules = new Map<string, ExplainRule>();
  const steps: ExplainStep[] = [];
  for (const e of entries) {
    for (const l of e.extra.money) {
      steps.push({ text: `${e.name}: ${l.label}. ${l.formula}`,
        value: { kind: "money", fils: BigInt(l.result) as Fils },
        op: "add" });
      for (const r of l.rules) {
        rules.set(`${r.packId}.${r.key}`, { text: `${r.key} is ${r.value}`,
          status: r.status === "hypothetical" ? "unsourced" : r.status,
          statusLabel: null, citation: `${r.packId} ${r.packVersion}` });
      }
    }
  }
  steps.push({ text: "Extra pay beyond salary", op: "total",
    value: { kind: "money", fils: total } });
  return { id, title, subject, summary: "The roster has work beyond the " +
    "normal day or on a rest day; the engine prices it from the rule pack.",
  result: { label: "Extra pay", value: { kind: "money", fils: total } },
  inputs, rules: [...rules.values()], steps,
  notComputed: ["Pay is worked as if each shift is worked as rostered; " +
    "actual clock times can differ."],
  scope: "UAE mainland rules" };
}
