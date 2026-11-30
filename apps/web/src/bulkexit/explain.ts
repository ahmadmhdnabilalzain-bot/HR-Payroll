import { fils, type SettleRow, type TraceLine } from "@payroll/engine";
import {
  count,
  money,
  text,
  type ExplainStep,
  type Explanation,
} from "../components/explain/types";
import { rulesOf } from "../demo/data/run-explain";
import type { Balance, Leaver } from "./facts";
import type { ExitPayment } from "./model";
import type { Say } from "./words";

/**
 * The working behind each figure, from the engine's own trace: the
 * inputs and where they came from, the rules with their source and
 * status, and the steps that add up to the result to the fils.
 */
const line = (t: TraceLine[], id: string): TraceLine | undefined =>
  t.find((l) => l.id === id);

export interface Who { name: string; joined: string; basic: bigint }

/** "4 years and 120 days" from the trace's service line. */
function serviceOf(t: TraceLine[], say: Say): string {
  const m = /^(\d+) years? and (\d+) days?/
    .exec(line(t, "service.years")?.result ?? "");
  return say("ex.serviceText", { years: m?.[1] ?? "0",
    days: m?.[2] ?? "0" });
}

export function rowExplain(r: SettleRow, who: Who, say: Say,
  day: (iso: string) => string): Explanation {
  const res = r.result;
  const unpaid = r.input.unpaidLeaveDays;
  const unused = (r.input.unusedLeaveHundredths / 100).toFixed(2);
  const steps: ExplainStep[] = [
    { text: say("ex.service"), value: text(serviceOf(r.trace, say)) },
    { text: say("ex.gratuity"), value: money(res.gratuity), op: "add" },
    { text: say("ex.leavePay"), value: money(res.leavePay), op: "add" },
    { text: say("ex.total"), value: money(res.total), op: "total" },
  ];
  return {
    id: `bulk-settle:${r.line}:${r.input.employeeId}`,
    title: say("ex.title"), subject: who.name,
    summary: say("ex.summary", { from: day(who.joined),
      to: day(r.input.lastDay), unpaid }),
    result: { label: say("ex.result"), value: money(res.total) },
    inputs: [
      { label: say("ex.joined"), value: text(day(who.joined)),
        from: say("ex.record") },
      { label: say("ex.basic"), value: money(fils(who.basic)),
        from: say("ex.record") },
      { label: say("ex.lastDay"), value: text(day(r.input.lastDay)),
        from: say("ex.file", { line: r.line }) },
      { label: say("ex.unpaid"), value: count(unpaid, String(unpaid)),
        from: say("ex.file", { line: r.line }) },
      { label: say("ex.unused"), value: text(unused),
        from: say("ex.file", { line: r.line }) },
      { label: say("ex.route"), value: text(say(`route.${r.input.reason}`)),
        from: say("ex.file", { line: r.line }) },
    ],
    rules: rulesOf(r.trace),
    steps,
    notComputed: [
      ...(res.outcome === "paid" ? [] : [say(`outcome.${res.outcome}`)]),
      say("ex.nc.route"), say("ex.nc.rest")],
    scope: say("ex.scope"),
  };
}

/** The balance due: the settlement, less each payment, to the fils. */
export function balanceExplain(l: Leaver & Balance, name: string,
  paid: ExitPayment[], runPaid: number[], say: Say): Explanation {
  const from = l.from === "settlement" ? say("bx.ownPage") : l.from;
  const steps: ExplainStep[] = [
    { text: say("bx.due"), value: money(l.value.due), op: "add" },
    ...paid.map((p): ExplainStep => ({ text: say("bx.paid", { id: p.id }),
      value: money(fils(BigInt(p.amount))), op: "less" })),
    ...runPaid.map((n): ExplainStep => ({ text: say("st.paid"),
      value: money(fils(BigInt(n))), op: "less" })),
    { text: say("bx.title"), value: money(l.value.balance), op: "total" },
  ];
  return {
    id: `resettle:${l.employeeId}`, title: say("bx.title"), subject: name,
    summary: say("bx.summary"),
    result: { label: say("bx.title"), value: money(l.value.balance) },
    inputs: [
      { label: say("bx.due"), value: money(l.value.due),
        from: say("bx.dueFrom", { from }) },
      ...paid.map((p) => ({ label: say("bx.paid", { id: p.id }),
        value: money(fils(BigInt(p.amount))), from: say("bx.paidFrom") })),
    ],
    rules: [{ text: say("bx.rule"), status: "convention",
      statusLabel: null, citation: say("bx.cite") }],
    steps,
    notComputed: [say("bx.nc")],
    scope: say("ex.scope"),
  };
}
