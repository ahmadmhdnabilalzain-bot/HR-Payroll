import type { Period } from "@payroll/contract";
import type { Absence } from "@payroll/engine";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { periodBounds } from "../leave/days";
import {
  leaveTypeKinds,
  looksLikeStatutoryLeave,
  type TypeKind,
} from "../leave/payroll-kind";
import { dubaiDate } from "../time/dubai";
import { buildPayInputs } from "../time/pay-inputs";
import { loadPayInputSource } from "../time/pay-inputs-load";
import { amountOpener, sealLegacy } from "./deduction-seal";
import type { FrozenPolicy } from "./policy";
import {
  absencesOf,
  leaveRows,
  leaverOfMonth,
  MANUAL_NAME,
  openDeductions,
  serviceUnpaid,
  termsOf,
  unusedLeaveOf,
  type LeaveRow,
  type Person,
} from "./run-load";
import {
  EMPTY_INPUTS,
  type AbsenceDecision,
  type AbsenceDecisionKind,
  type SnapshotInputs,
  type TimeInputs,
} from "./run-types";

/**
 * Reads the stored records a pay run computes from, for the people in
 * the period, in the request's transaction. Writes nothing. Every
 * input that needs a person is named in `missing`, never assumed.
 *
 * There is no "no attendance" state (24bj 5): time comes from the
 * attendance records (device punches, app check in and out), kept per
 * person and month as an approved timesheet. A person without one is a
 * named missing input. A scheduled work day with no record and no
 * leave is an unexplained absence until HR decides it (24bj 8).
 */
export interface LoadedInputs { byEmployee: Map<string, SnapshotInputs>;
  timeInputs: TimeInputs }

/** The latest decision on each unrecorded day, by person. */
async function decisionsOf(tx: Db, companyId: string, from: string,
  to: string): Promise<Map<string, Map<string, AbsenceDecisionKind>>> {
  const rows = await tx.query<{ employee_id: string; date: string;
    decision: AbsenceDecisionKind }>(
    `SELECT DISTINCT ON (employee_id, date) employee_id, date::text AS date,
       decision FROM pay_absence_decisions
     WHERE company_id = $1 AND date BETWEEN $2 AND $3
     ORDER BY employee_id, date, version DESC`, [companyId, from, to]);
  const out = new Map<string, Map<string, AbsenceDecisionKind>>();
  for (const r of rows) {
    const m = out.get(r.employee_id) ?? new Map();
    m.set(r.date, r.decision);
    out.set(r.employee_id, m);
  }
  return out;
}

/** HR's decision on each unrecorded day, turned into pay inputs. */
export function applyDecisions(flagged: readonly string[],
  decided: ReadonlyMap<string, AbsenceDecisionKind>,
  covered: ReadonlySet<string>, span: { from: string; to: string },
  policy: Pick<FrozenPolicy, "unjustifiedDeductionDays">) {
  const unexplained: string[] = [];
  const applied: AbsenceDecision[] = [];
  const absences: Absence[] = [];
  for (const date of [...new Set(flagged)].sort()) {
    if (date < span.from || date > span.to || covered.has(date)) continue;
    const d = decided.get(date);
    if (d === undefined) {
      unexplained.push(date);
      continue;
    }
    applied.push({ date, decision: d });
    if (d === "unpaid-leave") absences.push({ date, kind: "unpaid" });
    if (d === "unjustified") {
      absences.push({ date, kind: "unpaid",
        extraDays: policy.unjustifiedDeductionDays - 1 });
    }
  }
  return { unexplained, applied, absences };
}

/** Paid sick or maternity-like leave on a type with no policy row. */
function unmappedLeave(rows: readonly LeaveRow[],
  kinds: ReadonlyMap<string, TypeKind>): boolean {
  return rows.some((r) => {
    const k = kinds.get(r.leave_type_id);
    return k !== undefined && !k.hasPolicy &&
      k.payrollKind === "other-paid" && looksLikeStatutoryLeave(k.name);
  });
}

/** The inputs of every person in `people`, and the time-input state. */
export async function loadRunInputs(tx: Db, deps: HandlerDeps,
  companyId: string, period: Period, people: Person[],
  policy: FrozenPolicy, asOf: string | null): Promise<LoadedInputs> {
  const { first, last } = periodBounds(period);
  const kinds = await leaveTypeKinds(tx, companyId);
  const terms = await termsOf(tx, companyId);
  await sealLegacy(tx, deps, companyId);
  const ded = await openDeductions(tx, companyId,
    await amountOpener(tx, deps, companyId), asOf);
  const ids = people.map((p) => p.id);
  const leave = await leaveRows(tx, companyId, first, last, ids);
  const year = await leaveRows(tx, companyId, `${period.year}-01-01`, last,
    ids);
  const decided = await decisionsOf(tx, companyId, first, last);
  const src = await loadPayInputSource(tx, companyId, period.year,
    period.month, dubaiDate(deps.now()));
  const time = buildPayInputs(src);
  const byEmployee = new Map<string, SnapshotInputs>();
  for (const p of people) {
    const span = { from: p.joiningDate > first ? p.joiningDate : first,
      to: p.lastWorkingDate !== null && p.lastWorkingDate < last
        ? p.lastWorkingDate : last };
    const mine = leave.filter((r) => r.employee_id === p.id);
    const a = absencesOf(mine, kinds, span);
    const missing: string[] = a.half ? ["halfDayAbsence"] : [];
    if (unmappedLeave(year.filter((r) => r.employee_id === p.id), kinds)) {
      missing.push("leavePolicy");
    }
    const t = time.employees.find((x) => x.employeeId === p.id);
    if (time.missingTimesheets.includes(p.id)) {
      missing.push("attendanceRecords");
    }
    if (time.notApproved.some((x) => x.employeeId === p.id)) {
      missing.push("attendanceNotApproved");
    }
    for (const m of t?.needsManualEntry ?? []) {
      if (m.code !== "HALF_DAY_ABSENCE") {
        missing.push(MANUAL_NAME[m.code] ?? m.code);
      }
    }
    const flagged = time.flagsNotDeducted.filter((f) =>
      f.employeeId === p.id).map((f) => f.date);
    const d = applyDecisions(flagged, decided.get(p.id) ?? new Map(),
      new Set(mine.map((r) => r.date)), span, policy);
    const open = ded.get(p.id);
    byEmployee.set(p.id, { ...EMPTY_INPUTS,
      terms: terms.get(p.id) ?? null,
      absences: [...a.absences, ...d.absences],
      overtime: t?.overtime ?? [], restDayWork: t?.restDayWork ?? [],
      sickDaysUsedBefore: Math.floor((src.sickHalvesBefore[p.id] ?? 0) / 2),
      maternityDaysUsedBefore: src.maternityRunBefore[p.id] ?? 0,
      deductions: open?.deductions ?? [], loans: open?.loans ?? [],
      serviceUnpaidLeaveDays: leaverOfMonth(p, first, last)
        ? await serviceUnpaid(tx, companyId, p, kinds) : 0,
      unusedLeave: leaverOfMonth(p, first, last)
        ? await unusedLeaveOf(tx, companyId, p, kinds) : null,
      unrecordedDays: flagged.length, unexplained: d.unexplained,
      absenceDecisions: d.applied,
      missing: [...new Set(missing)] });
  }
  return { byEmployee, timeInputs: "timesheets" };
}
