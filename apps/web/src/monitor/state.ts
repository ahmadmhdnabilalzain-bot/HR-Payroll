import { rulesProblem, reportProblems } from "@payroll/monitor";
import {
  MON_INITIAL,
  versionOf,
  type MonDraftEvent,
  type MonSlice,
} from "./model";

/**
 * The reducer for the monitoring log. Only added to. A rule set that
 * does not pass `rulesProblem`, or a report that still carries data
 * (`reportProblems`), changes nothing, so no audit line is written.
 */
export type MonAction = { type: "mon-log"; event: MonDraftEvent };

export const MON_ACTIONS = ["mon-log"] as const;

export { MON_INITIAL };

export function whyNot(e: MonDraftEvent): string | null {
  if (e.kind === "rules") return rulesProblem(e.rules);
  const p = reportProblems(e.report);
  return p.length === 0 ? null : p.join(",");
}

export function reduceMon<S extends MonSlice>(s: S, a: MonAction): S {
  if (whyNot(a.event) !== null) return s;
  return { ...s, monLog: [...s.monLog, { ...a.event, seq: s.nextMon }],
    nextMon: s.nextMon + 1 };
}

export const nextVersion = (s: MonSlice): number => versionOf(s.monLog) + 1;
