import { VarianceCause } from "@payroll/contract";
import type { Fils } from "@payroll/engine";

/**
 * One run employee as the gate sees it (pure input). Amounts stay in
 * fils and never leave the server; only codes and ids do.
 */
export interface GateEmployee {
  employeeId: string;
  /** Salary version in the run's snapshot. */
  salaryVersion: number;
  /** Salary version of the live employee record now. */
  currentSalaryVersion: number;
  joiner: boolean;
  leaver: boolean;
  unpaidLeaveDays: number;
  currentUnpaidLeaveDays: number;
  gross: Fils;
  recurringBasic: Fils;
  recurringTotal: Fils;
  overrideCodes: string[];
  oneOffCodes: string[];
}

/**
 * What explains a change of gross against last month, in the enum's
 * order. Someone missing from last month's run counts as new.
 */
export function varianceCauses(cur: GateEmployee,
  prev: { salaryVersion: number } | undefined): VarianceCause[] {
  const found = new Set<VarianceCause>();
  if (cur.joiner || prev === undefined) found.add("NEW_JOINER");
  if (cur.leaver) found.add("LEAVER");
  if (prev !== undefined && prev.salaryVersion !== cur.salaryVersion) {
    found.add("SALARY_CHANGED");
  }
  if (cur.overrideCodes.length > 0) found.add("OVERRIDE");
  if (cur.oneOffCodes.length > 0) found.add("ONE_OFF");
  if (cur.unpaidLeaveDays > 0) found.add("UNPAID_LEAVE");
  return VarianceCause.options.filter((c) => found.has(c));
}
