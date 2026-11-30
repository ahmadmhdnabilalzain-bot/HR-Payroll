import { fils, type Fils } from "@payroll/engine";
import type { DewsOutcome, PensionOutcome }
  from "@payroll/demo-data/pension-lines";
import {
  money,
  text,
  type Explanation,
  type ExplainStep,
} from "../components/explain/types";
import { inputOf, pct, rulesOf } from "./rules";
import type { Say, WordKey } from "./words";

/**
 * The explain panel's working for each pension and DEWS line, from the
 * engine's own trace: its steps and the rules it used, each with its
 * source and status, "as we read it". Pure; text arrives in the
 * reader's language through `say`.
 */

export type Computed = Extract<PensionOutcome, { status: "computed" }>;
export type DewsComputed = Extract<DewsOutcome, { status: "computed" }>;
export type PensionLine = "employee" | "net" | "employer" | "gov";

const TITLE: Record<PensionLine, WordKey> = { employee: "slip.employee",
  net: "slip.netAfter", employer: "slip.employer", gov: "slip.gov" };

/** The trace lines each figure rests on (the salary line for all). */
const LINES: Record<PensionLine, readonly string[]> = {
  employee: ["gpssa.employee-share", "gpssa.salary"],
  net: ["gpssa.employee-share", "gpssa.salary"],
  employer: ["employer.gpssa", "gpssa.gov-support", "gpssa.salary"],
  gov: ["gpssa.gov-support", "gpssa.salary"],
};

function stepsOf(k: PensionLine, o: Computed, say: Say): ExplainStep[] {
  const tr = o.trace;
  const salary: ExplainStep = { text: say("step.salary"),
    value: money(o.salary) };
  switch (k) {
    case "employee": return [salary, { text: say("step.rate"),
      value: text(pct(inputOf(tr, "gpssa.employee-share",
        "employeeBps"))) }];
    case "gov": return [salary, { text: say("step.rate"),
      value: text(pct(inputOf(tr, "gpssa.gov-support",
        "govSupportBps"))) }];
    case "employer": return [
      { text: say("step.employerGross"), value: money(o.employerGross),
        op: "add" },
      { text: say("step.lessGov"), value: money(o.govSupport), op: "less" },
      { text: say("slip.employer"), value: money(o.employerPayable),
        op: "total" }];
    case "net": {
      const adds = o.netBefore - o.employee === o.netAfter;
      const op = <T extends ExplainStep["op"]>(x: T) =>
        adds ? { op: x } : {};
      return [
        { text: say("step.netBefore"), value: money(o.netBefore),
          ...op("add") },
        { text: say("step.lessEmployee"), value: money(o.employee),
          ...op("less") },
        { text: say("slip.netAfter"), value: money(o.netAfter),
          ...op("total") }];
    }
  }
}

const RESULT: Record<PensionLine, (o: Computed) => Fils> = {
  employee: (o) => o.employee, net: (o) => o.netAfter,
  employer: (o) => o.employerPayable, gov: (o) => o.govSupport };

const SUMMARY: Record<PensionLine, WordKey> = {
  employee: "ex.sumEmployee", net: "ex.sumNet",
  employer: "ex.sumEmployer", gov: "ex.sumGov" };

/** One pension line of one person's payslip. */
export function pensionExplain(k: PensionLine, o: Computed,
  who: { id: string; name: string }, say: Say): Explanation {
  const raw = inputOf(o.trace, "gpssa.salary", "raw");
  const bps = inputOf(o.trace, "gpssa.employee-share", "employeeBps");
  return { id: `pension:${who.id}:${k}`, title: say(TITLE[k]),
    subject: who.name, summary: say(SUMMARY[k], { pct: pct(bps) }),
    result: { label: say(TITLE[k]),
      value: money(RESULT[k](o)) },
    inputs: raw === "" ? [] : [{ label: say("step.raw"),
      value: money(fils(BigInt(raw))),
      from: say("ex.from") }],
    rules: rulesOf(o.trace, LINES[k], say), steps: stepsOf(k, o, say),
    notComputed: [], scope: say("ex.scope") };
}

/** The DEWS employer contribution of one person. */
export function dewsExplain(o: DewsComputed,
  who: { id: string; name: string }, say: Say,
  date: (iso: string) => string): Explanation {
  const r = o.result;
  const due = date(r.dueBy);
  return { id: `dews:${who.id}`, title: say("slip.dews"),
    subject: who.name, summary: say("ex.sumDews", { date: due }),
    result: { label: say("slip.dews"), value: money(r.amount) },
    inputs: [],
    rules: rulesOf(o.trace, ["employer.dews"], say),
    steps: [{ text: say("step.dewsBase"), value: money(r.base) },
      ...(r.rateBps === null ? [] : [{ text: say("step.rate"),
        value: text(pct(String(r.rateBps))) }]),
      { text: say("step.due"), value: text(due) }],
    notComputed: [], scope: say("ex.scope") };
}
