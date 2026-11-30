import type { WarningRuleKind } from "@payroll/contract";
import { addDays, computeDaySheet, type WarnFact } from "@payroll/engine";
import type { Db } from "../db/db";
import { timeParams } from "../time/params";
import { getTimeSettings } from "../time/settings";
import { buildDayInputs } from "../time/timesheet-build";

export type WarnFacts = Record<WarningRuleKind, WarnFact[]>;

/** The months touching [from, to] as (year, month) pairs. */
function months(from: string, to: string): [number, number][] {
  const out: [number, number][] = [];
  let y = Number(from.slice(0, 4));
  let m = Number(from.slice(5, 7));
  const end = Number(to.slice(0, 4)) * 12 + Number(to.slice(5, 7));
  for (; y * 12 + m <= end; m === 12 ? (y++, m = 1) : m++) out.push([y, m]);
  return out;
}

/**
 * What the attendance data says about one person, as dated facts, from
 * the same day inputs and engine day sheets as timesheets:
 *  - late: arrival after the shift start plus the company's grace.
 *  - absence: a working day with a published shift, no record and no
 *    leave (the day in progress is not counted).
 *  - short: a closed day worked under the standard day (24bl). It only
 *    counts towards a suggestion; it is never turned into a deduction.
 * An accepted day justification is removed by the caller.
 */
export async function loadWarnFacts(tx: Db, companyId: string,
  employeeId: string, today: string, windowDays: number,
  standardMinutes: number): Promise<WarnFacts> {
  const lo = addDays(today, -windowDays);
  const { graceMinutes } = await getTimeSettings(tx, companyId);
  const p = timeParams(today);
  const out: WarnFacts = { late: [], absence: [], short: [] };
  for (const [y, m] of months(lo, today)) {
    for (const b of await buildDayInputs(tx, companyId, employeeId, y, m,
      today)) {
      const date = b.input.date;
      if (date < lo || date > today) continue;
      const s = computeDaySheet(b.input, p);
      if (s.lateMinutes > graceMinutes) {
        out.late.push({ date, minutes: s.lateMinutes });
      }
      if (date === today || b.input.kind !== "work") continue;
      if (b.slot?.kind === "shift" && b.records.length === 0 &&
        b.leave === null) out.absence.push({ date, minutes: 0 });
      if (!b.input.openRecord && b.leave === null &&
        s.workedMinutes > 0 && s.workedMinutes < standardMinutes) {
        out.short.push({ date, minutes: s.workedMinutes });
      }
    }
  }
  return out;
}
