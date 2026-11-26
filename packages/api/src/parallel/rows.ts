import {
  type CompareLineKey,
  type EmployeeComparison,
  type NotComparedReason,
  type ParallelMeasured,
  type Period,
} from "@payroll/contract";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  EngineError,
  type Fils,
} from "@payroll/engine";
import type { Db } from "../db/db";
import type { EmployeeRow } from "../people/employees";
import type { GridRow } from "../import/grid";
import { readRow } from "../import/validate-read";
import type { ColumnMapping } from "@payroll/contract";
import { periodBounds } from "../leave/days";
import { compareEmployee, type TheirRow } from "./compare";
import { buildParallelInput, unpaidLeaveDates } from "./input";

export interface RunOpts {
  period: Period;
  hours: number;
  toleranceFils: number;
}

export function notCompared(number: string, e: EmployeeRow | null,
  reason: NotComparedReason, engineCode: string | null = null)
  : EmployeeComparison {
  return { employeeNumber: number, employeeId: e?.id ?? null,
    employeeName: e?.fullName ?? null, status: "not-compared",
    notCompared: { reason, engineCode }, lines: [], trace: [] };
}

/** The file's row as fils per line, or null when a money cell is bad. */
export function theirRow(r: GridRow, m: ColumnMapping): TheirRow | null {
  const read = readRow("payroll-results", r.rowNumber, r.cells, m);
  if (read.hasError) return null;
  const values: TheirRow["values"] = {};
  for (const [k, v] of Object.entries(read.values)) {
    if (k !== "employeeNumber" && typeof v === "bigint") {
      values[k as CompareLineKey] = v as Fils;
    }
  }
  return { employeeNumber: String(read.values.employeeNumber), values };
}

/** Joined or left inside the month, or unpaid days in it. */
function partial(e: EmployeeRow, p: Period, unpaid: string[]): boolean {
  const { first, last } = periodBounds(p);
  return unpaid.length > 0 || e.joiningDate > first ||
    (e.lastWorkingDate !== null && e.lastWorkingDate < last);
}

/** One employee of the file compared with our engine (no writes). */
export async function compareOne(tx: Db, companyId: string,
  e: EmployeeRow, theirs: TheirRow, o: RunOpts)
  : Promise<{ c: EmployeeComparison; notComputed: string[] }> {
  const unpaid = await unpaidLeaveDates(tx, companyId, e.id, o.period);
  const built = buildParallelInput(e, o.period, o.hours, unpaid);
  if (!built.ok) {
    return { c: notCompared(theirs.employeeNumber, e, built.reason),
      notComputed: [] };
  }
  try {
    const ours = calculatePayslip(built.input, DEFAULT_PAYROLL_PACKS);
    const c = compareEmployee(theirs, ours, { toleranceFils: o.toleranceFils,
      partialMonth: partial(e, o.period, unpaid) });
    return { c: { ...c, employeeId: e.id, employeeName: e.fullName },
      notComputed: ours.value.notComputed };
  } catch (err) {
    if (!(err instanceof EngineError)) throw err;
    return { c: notCompared(theirs.employeeNumber, e, "ENGINE_REFUSED",
      err.code), notComputed: [] };
  }
}

/** Counts only, with their denominators (Ruling 11). */
export function measure(rowsInFile: number, cs: EmployeeComparison[])
  : ParallelMeasured {
  const by = (s: string) => cs.filter((c) => c.status === s);
  const lines = cs.flatMap((c) => c.lines);
  const roundingOnly = by("differs").filter((c) => c.lines.every((l) =>
    l.cause === "match" || l.cause === "rounding")).length;
  return { rowsInFile, compared: by("matched").length +
    by("differs").length, matched: by("matched").length, roundingOnly,
    differs: by("differs").length, notCompared: by("not-compared").length,
    comparedLines: lines.length,
    exactLines: lines.filter((l) => l.cause === "match").length };
}
