import type { PayRunProblem } from "@payroll/contract";
import { ApiError } from "../http/errors";

/**
 * How many people each named input is missing for, by name, in a fixed
 * order: `[{ name: "timesheet", count: "3" }]`. A person with a problem
 * and no name (an entry for someone outside the period) is not counted.
 */
export function missingCounts(ps: readonly PayRunProblem[])
  : { name: string; count: string }[] {
  const n = new Map<string, Set<string>>();
  for (const p of ps) {
    for (const name of p.missing) {
      n.set(name, (n.get(name) ?? new Set()).add(p.employeeId));
    }
  }
  return [...n].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([name, who]) => ({ name, count: String(who.size) }));
}

/**
 * 422 PAY_RUN_PROBLEMS: employee ids, codes and field names only, with
 * the count of people per missing name. Never an amount.
 */
export function problemsError(ps: PayRunProblem[]): ApiError {
  return new ApiError("PAY_RUN_PROBLEMS", "The run cannot be computed yet",
    { problems: ps.map((p) => ({ employeeId: p.employeeId, code: p.code,
      missing: p.missing })), counts: missingCounts(ps) });
}
