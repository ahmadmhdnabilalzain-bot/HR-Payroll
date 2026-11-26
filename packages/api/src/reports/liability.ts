import {
  calculateSettlement,
  EngineError,
  fils,
  GRATUITY_PACKS,
} from "@payroll/engine";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { listEmployees } from "../people/employees";
import type { LiabilityRow } from "./datasets";

/**
 * Approved unpaid leave days between two dates (inclusive). Half days
 * round up over the total, as Plan 3's `unpaidLeaveDaysIn` does.
 */
export async function unpaidLeaveDaysBetween(tx: Db, companyId: string,
  employeeId: string, from: string, to: string): Promise<number> {
  const [r] = await tx.query<{ halves: unknown }>(
    `SELECT sum(d.halves) AS halves FROM leave_request_dates d
     JOIN leave_requests r ON r.company_id = d.company_id
       AND r.id = d.request_id
     JOIN leave_types t ON t.company_id = r.company_id
       AND t.id = r.leave_type_id
     WHERE d.company_id = $1 AND r.employee_id = $2
       AND r.status = 'approved' AND NOT t.paid
       AND d.date BETWEEN $3 AND $4`,
    [companyId, employeeId, from, to]);
  return Math.ceil(Number(r?.halves ?? 0) / 2);
}

/**
 * The gratuity each employee active on `asOf` would get if they left
 * then, from the current basic, through the engine (an estimate; see
 * LIABILITY_NOTE). An engine refusal is a `refused` row with its code.
 */
export async function gratuityLiability(tx: Db, deps: HandlerDeps,
  c: string, asOf: string): Promise<LiabilityRow[]> {
  const out: LiabilityRow[] = [];
  for (const e of await listEmployees(tx, deps, c)) {
    if (e.joiningDate > asOf ||
      (e.lastWorkingDate !== null && e.lastWorkingDate < asOf)) continue;
    const basic = e.salary === null ? null : fils(e.salary
      .filter((x) => x.code === "basic").reduce((n, x) => n + x.amount, 0n));
    const base = { employeeNumber: e.number, employeeName: e.fullName,
      joiningDate: e.joiningDate, basic };
    if (basic === null) {
      out.push({ ...base, gratuity: null, status: "refused",
        reason: "SALARY_MISSING" });
      continue;
    }
    try {
      const unpaid = await unpaidLeaveDaysBetween(tx, c, e.id,
        e.joiningDate, asOf);
      const r = calculateSettlement({ gratuity: { joiningDate: e.joiningDate,
        lastWorkingDate: asOf, unpaidLeaveDays: unpaid,
        lastBasicMonthly: basic, workerClass: e.workerClass },
      unusedLeaveDays: 0 }, GRATUITY_PACKS).value;
      out.push({ ...base, gratuity: r.gratuity,
        status: r.outcome === "paid" ? "computed" : r.outcome,
        reason: r.outcome === "paid" ? null : r.reason });
    } catch (err) {
      if (!(err instanceof EngineError)) throw err;
      out.push({ ...base, gratuity: null, status: "refused",
        reason: err.code });
    }
  }
  return out;
}
