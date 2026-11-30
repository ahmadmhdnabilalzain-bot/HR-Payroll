import { fils } from "@payroll/engine";
import {
  buildSchedule,
  maxInstalmentsOn,
  type ScheduleRow,
} from "@payroll/engine/staffloans";
import type { LoanAsk } from "./model";

/**
 * A read-only view of how a signed-off loan runs, month by month, on
 * the engine's staff loan schedule. It does not change any figure: the
 * instalment is the one `effectsOf` already uses (rounded to nearest),
 * and the last row is the explicit remainder, so the rows add up to
 * the amount. The pay run is not touched.
 */
const RULES_ON = "2026-12-01";

export function scheduleOf(a: Pick<LoanAsk, "amount" | "months" |
  "firstMonth">): ScheduleRow[] {
  const [y = 0, m = 1] = a.firstMonth.split("-").map(Number);
  return buildSchedule(fils(BigInt(a.amount)), a.months,
    { year: y, month: m }, maxInstalmentsOn(RULES_ON), "HALF_UP");
}
