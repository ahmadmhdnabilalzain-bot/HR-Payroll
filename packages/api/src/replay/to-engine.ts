import type {
  PayRunEntry,
  Period,
  ReplayNotReplayedCode,
} from "@payroll/contract";
import {
  fils,
  parseAed,
  type Allowance,
  type AllowanceKind,
  type Fils,
  type PayslipInput,
} from "@payroll/engine";
import { periodBounds } from "../leave/days";
import type { SnapshotComponent, SnapshotEmployee } from "../payroll/compute";

/**
 * Pure: one stored run employee as an engine payslip input (Plan 11
 * Rulings 1 and 2). Nationals and employees with unpaid days are not
 * replayed: the snapshot has no GPSSA inputs and no absence dates, and
 * none are assumed. No overtime, absences, deductions or loans.
 */
export type ToEngine =
  | { ok: true; input: PayslipInput; extras: Fils }
  | { ok: false; code: ReplayNotReplayedCode };

const SAME_KIND: readonly string[] = ["housing", "conveyance", "medical",
  "passage"];

function kindOf(c: SnapshotComponent): AllowanceKind {
  return SAME_KIND.includes(c.sifBucket) ? c.sifBucket as AllowanceKind
    : "other";
}

export function isFullMonth(e: SnapshotEmployee, p: Period): boolean {
  const { first, last } = periodBounds(p);
  return e.joiningDate <= first &&
    (e.lastWorkingDate === null || e.lastWorkingDate >= last);
}

/** What was paid for a full month (overrides), else recurring. */
function amountsOf(e: SnapshotEmployee, x: PayRunEntry | undefined,
  full: boolean): SnapshotComponent[] {
  const over = new Map((full ? x?.componentOverrides ?? [] : [])
    .map((o) => [o.code, parseAed(o.amount)]));
  return e.components.map((c) => ({ ...c,
    amount: over.get(c.code) ?? c.amount }));
}

function refusal(e: SnapshotEmployee): ReplayNotReplayedCode | null {
  if (e.workerClass === "gcc-national") return "GCC_NATIONAL_NOT_MODELLED";
  if (e.workerClass === "uae-national") return "GPSSA_INPUT_NOT_STORED";
  if (e.unpaidLeaveDays > 0) return "ABSENCE_DATES_NOT_STORED";
  return null;
}

export function toPayslipInput(e: SnapshotEmployee,
  entry: PayRunEntry | undefined, period: Period, contractHours: number)
  : ToEngine {
  const code = refusal(e);
  if (code !== null) return { ok: false, code };
  const parts = amountsOf(e, entry, isFullMonth(e, period));
  const basic = parts.filter((c) => c.code === "basic");
  const allowances: Allowance[] = parts.filter((c) => c.code !== "basic")
    .map((c) => ({ code: c.code, kind: kindOf(c), monthly: c.amount }));
  const extras = fils((entry?.oneOffs ?? []).reduce((n, o) =>
    n + parseAed(o.amount), 0n));
  return { ok: true, extras, input: { year: period.year,
    month: period.month, employee: { workerClass: e.workerClass,
      joiningDate: e.joiningDate, leavingDate: e.lastWorkingDate,
      probationEndDate: null, shiftWorker: false,
      normalHoursPerDay: contractHours,
      basicMonthly: fils(basic.reduce((n, c) => n + c.amount, 0n)),
      allowances, gpssa: null },
    absences: [], sickDaysUsedBefore: 0, maternityDaysUsedBefore: 0,
    overtime: [], restDayWork: [], encashLeaveDays: 0, deductions: [],
    loans: [] } };
}
