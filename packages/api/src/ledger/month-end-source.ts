import type {
  AccrualPerson,
  PayrollAccrualPerson,
} from "@payroll/engine";
import { fils, periodEnd } from "@payroll/engine";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { policyBalance } from "../leave/policy-balance";
import { listEmployees } from "../people/employees";
import type { MonthEndInput } from "./month-end-plan";
import { termOf } from "./payroll-events";

export interface SourceOptions {
  /**
   * The leave type whose balance is paid out at exit. A company setting
   * (the leave module has no such marker): null leaves the leave
   * provision at zero and says nothing is guessed.
   */
  annualLeaveTypeId: string | null;
  suppliedGratuity?: bigint | null;
}

/**
 * Builds the month end's input from the people and leave tables, in
 * the caller's transaction. Unpaid leave days are counted as 0, as the
 * liability ticker does and says. A person whose pay cannot be opened
 * stops the month end (never a silent gap).
 */
export async function loadMonthEndInput(tx: Db, deps: HandlerDeps,
  companyId: string, period: string, o: SourceOptions)
  : Promise<MonthEndInput> {
  const asOf = periodEnd(period);
  const rows = await listEmployees(tx, deps, companyId);
  const bad = rows.filter((r) => r.unreadable.length > 0);
  if (bad.length > 0) {
    throw new CodedError("EMPLOYEE_DATA_UNREADABLE",
      "Some pay data cannot be opened", { count: String(bad.length) });
  }
  const people: AccrualPerson[] = [];
  const payroll: PayrollAccrualPerson[] = [];
  for (const r of rows) {
    const comps = r.salary ?? [];
    const basic = comps.find((c) => c.code === "basic")?.amount ?? fils(0n);
    const halves = o.annualLeaveTypeId === null || r.joiningDate > asOf
      ? 0 : (await policyBalance(tx, companyId, r.id,
        o.annualLeaveTypeId, Number(period.slice(0, 4)), asOf))
        .availableHalves;
    people.push({ ref: r.id, department: r.departmentId,
      joiningDate: r.joiningDate, lastWorkingDate: r.lastWorkingDate,
      basicMonthly: basic, workerClass: r.workerClass,
      unpaidLeaveDays: 0, leaveHalves: Math.max(0, halves) });
    payroll.push({ ref: r.id, department: r.departmentId,
      joiningDate: r.joiningDate, lastWorkingDate: r.lastWorkingDate,
      components: comps.map((c) => ({ amount: c.amount,
        term: termOf({ kind: "recurring", sifBucket: c.sifBucket }) })) });
  }
  return { period, people, payroll,
    suppliedGratuity: o.suppliedGratuity ?? null };
}
