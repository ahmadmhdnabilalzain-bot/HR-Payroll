import type { Cadence, Period, ReportFilters } from "@payroll/contract";
import { ApiError } from "../http/errors";
import type { ResolvedFilters } from "./datasets";

/** Product bound, not law: a report covers at most 24 months. */
export const MAX_REPORT_MONTHS = 24;

const addMonths = (p: Period, n: number): Period => {
  const i = p.year * 12 + (p.month - 1) + n;
  return { year: Math.floor(i / 12), month: (i % 12) + 1 };
};
const index = (p: Period) => p.year * 12 + p.month;

/** Pure: the periods and date a spec's filters mean today. */
export function resolveFilters(f: ReportFilters, today: string)
  : ResolvedFilters {
  const now = { year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)) };
  let from: Period;
  let to: Period;
  if (f.periodMode === "fixed") {
    if (f.fromPeriod === undefined || f.toPeriod === undefined) {
      throw new ApiError("VALIDATION_FAILED", undefined,
        { fields: ["filters.fromPeriod", "filters.toPeriod"] });
    }
    from = f.fromPeriod;
    to = f.toPeriod;
  } else {
    to = addMonths(now, -1);
    from = f.periodMode === "last-closed-month" ? to : addMonths(to, -11);
  }
  const n = index(to) - index(from) + 1;
  if (n < 1) {
    throw new ApiError("VALIDATION_FAILED", undefined,
      { fields: ["filters.toPeriod"] });
  }
  if (n > MAX_REPORT_MONTHS) throw new ApiError("REPORT_RANGE_TOO_LONG");
  return { periods: Array.from({ length: n }, (_, i) => addMonths(from, i)),
    asOf: f.asOf ?? today, departmentIds: f.departmentIds ?? null };
}

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Pure: the first run date strictly after `after`. */
export function nextRunOn(c: Cadence, after: string): string {
  for (let i = 1; i <= 62; i++) {
    const d = addDays(after, i);
    const dt = new Date(`${d}T00:00:00Z`);
    const hit = c.kind === "monthly" ? dt.getUTCDate() === c.day
      : ((dt.getUTCDay() + 6) % 7) + 1 === c.weekday;
    if (hit) return d;
  }
  throw new Error("no run date within 62 days");
}
