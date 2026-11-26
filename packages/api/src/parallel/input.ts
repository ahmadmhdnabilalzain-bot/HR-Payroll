import type { NotComparedReason, Period } from "@payroll/contract";
import type { PayslipInput } from "@payroll/engine";
import type { Db } from "../db/db";
import { periodBounds } from "../leave/days";
import type { EmployeeRow } from "../people/employees";
import { mapComponentsToPay } from "../replay/pay-input";

/** Dates in the month of approved leave of unpaid types, ascending. */
export async function unpaidLeaveDates(tx: Db, companyId: string,
  employeeId: string, period: Period): Promise<string[]> {
  const { first, last } = periodBounds(period);
  const rows = await tx.query<{ date: string }>(
    `SELECT DISTINCT d.date FROM leave_request_dates d
     JOIN leave_requests r ON r.company_id = d.company_id
       AND r.id = d.request_id
     JOIN leave_types t ON t.company_id = r.company_id
       AND t.id = r.leave_type_id
     WHERE d.company_id = $1 AND r.employee_id = $2
       AND r.status = 'approved' AND NOT t.paid
       AND d.date BETWEEN $3 AND $4
     ORDER BY d.date`, [companyId, employeeId, first, last]);
  return rows.map((r) => r.date);
}

export type ParallelInput =
  | { ok: true; input: PayslipInput; skipped: string[] }
  | { ok: false; reason: NotComparedReason };

/**
 * The engine input for one month from stored records only: no
 * overtime, deductions or loans are stored, so none are sent (the
 * comparison says so). UAE nationals are not compared (Ruling 12).
 */
export function buildParallelInput(e: EmployeeRow, period: Period,
  hours: number, unpaidDates: string[]): ParallelInput {
  const { first, last } = periodBounds(period);
  if (e.joiningDate > last ||
    (e.lastWorkingDate !== null && e.lastWorkingDate < first)) {
    return { ok: false, reason: "NOT_IN_PERIOD" };
  }
  if (e.salary === null) return { ok: false, reason: "SALARY_NOT_SET" };
  if (e.workerClass === "uae-national") {
    return { ok: false, reason: "NATIONAL_GPSSA_NOT_STORED" };
  }
  const pay = mapComponentsToPay(e.salary);
  return { ok: true, skipped: pay.skipped, input: { year: period.year,
    month: period.month, employee: { workerClass: e.workerClass,
      joiningDate: e.joiningDate, leavingDate: e.lastWorkingDate,
      probationEndDate: null, shiftWorker: false, normalHoursPerDay: hours,
      basicMonthly: pay.basicMonthly, allowances: pay.allowances,
      gpssa: null },
    absences: unpaidDates.map((date) => ({ date, kind: "unpaid" })),
    sickDaysUsedBefore: 0, maternityDaysUsedBefore: 0, overtime: [],
    restDayWork: [], encashLeaveDays: 0, deductions: [], loans: [] } };
}
