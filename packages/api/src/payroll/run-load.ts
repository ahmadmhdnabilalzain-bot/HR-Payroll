import type { Period } from "@payroll/contract";
import {
  EngineError,
  fils,
  unusedLeaveAtExit,
  type Absence,
  type DeductionKind,
} from "@payroll/engine";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { periodBounds } from "../leave/days";
import { leaveTypeKinds } from "../leave/payroll-kind";
import { dubaiDate } from "../time/dubai";
import { buildPayInputs } from "../time/pay-inputs";
import { loadPayInputSource } from "../time/pay-inputs-load";
import {
  EMPTY_INPUTS,
  type SnapshotDeduction,
  type SnapshotInputs,
  type SnapshotLoan,
  type SnapshotTerms,
  type TimeInputs,
} from "./run-types";

/**
 * Reads the stored records a pay run computes from, for the people in
 * the period, in the request's transaction. Writes nothing. Every
 * input that needs a person is named in `missing`, never assumed.
 */
export interface Person { id: string; joiningDate: string;
  lastWorkingDate: string | null }

/** Names of the time-input items that need a person (never guessed). */
const MANUAL_NAME: Record<string, string> = {
  HALF_DAY_ABSENCE: "halfDayAbsence",
  WORK_ON_ABSENCE_DATE: "workOnAbsenceDate",
  DATE_OUTSIDE_SERVICE: "dateOutsideService",
  SICK_COUNTER_HAS_HALF_DAYS: "sickCounterHalfDay",
  TIMESHEET_STALE: "timesheetStale",
  DECISION_CLIPPED: "decisionClipped",
};

type Absent = Absence["kind"];
const ABSENT: readonly string[] = ["unpaid", "sick", "maternity"];

interface LeaveRow { employee_id: string; date: string; halves: number;
  leave_type_id: string }

/** Approved leave dates of the span, one row per person, date, type. */
async function leaveRows(tx: Db, companyId: string, from: string,
  to: string, ids: string[]): Promise<LeaveRow[]> {
  if (ids.length === 0) return [];
  return tx.query<LeaveRow>(
    `SELECT r.employee_id, d.date, sum(d.halves)::int AS halves,
       r.leave_type_id
     FROM leave_request_dates d JOIN leave_requests r
       ON r.company_id = d.company_id AND r.id = d.request_id
     WHERE d.company_id = $1 AND r.status = 'approved'
       AND r.employee_id = ANY($4::uuid[]) AND d.date BETWEEN $2 AND $3
     GROUP BY r.employee_id, d.date, r.leave_type_id
     ORDER BY r.employee_id, d.date, r.leave_type_id`,
    [companyId, from, to, ids]);
}

interface Absences { absences: Absence[]; half: boolean }

/** Whole-day absences by kind; a half day is a person's call. */
function absencesOf(rows: LeaveRow[], kinds: Map<string, { payrollKind:
  string }>, span: { from: string; to: string }): Absences {
  const by = new Map<string, number>();
  for (const r of rows) {
    const kind = kinds.get(r.leave_type_id)?.payrollKind ?? "";
    if (!ABSENT.includes(kind) || r.date < span.from || r.date > span.to) {
      continue;
    }
    const k = `${r.date}|${kind}`;
    by.set(k, (by.get(k) ?? 0) + r.halves);
  }
  const absences: Absence[] = [];
  let half = false;
  for (const [k, halves] of [...by].sort()) {
    const [date, kind] = k.split("|") as [string, Absent];
    if (halves >= 2) absences.push({ date, kind });
    else half = true;
  }
  return { absences, half };
}

async function termsOf(tx: Db, companyId: string) {
  const rows = await tx.query<{ employee_id: string;
    probation_end_date: string | null; normal_hours_per_day: number;
    shift_worker: boolean }>(
    `SELECT employee_id, probation_end_date, normal_hours_per_day,
       shift_worker FROM employee_pay_terms WHERE company_id = $1`,
    [companyId]);
  return new Map(rows.map((r): [string, SnapshotTerms] => [r.employee_id,
    { probationEndDate: r.probation_end_date,
      normalHoursPerDay: r.normal_hours_per_day,
      shiftWorker: r.shift_worker }]));
}

interface DedRow { id: string; employee_id: string; kind: string;
  ref: string; amount_fils: bigint; instalment_fils: bigint | null;
  consent_on_file: boolean; taken: bigint }

/** Open deductions and loans with what is left after approved runs. */
export async function openDeductions(tx: Db, companyId: string) {
  const rows = await tx.query<DedRow>(
    `SELECT d.id, d.employee_id, d.kind, d.ref, d.amount_fils,
       d.instalment_fils, d.consent_on_file,
       coalesce((SELECT sum(t.taken_fils) FROM pay_deduction_takes t
         WHERE t.company_id = d.company_id AND t.deduction_id = d.id),
       0)::bigint AS taken
     FROM pay_deductions d
     WHERE d.company_id = $1 AND d.status = 'open'
     ORDER BY d.employee_id, d.ref`, [companyId]);
  const out = new Map<string, { deductions: SnapshotDeduction[];
    loans: SnapshotLoan[] }>();
  for (const r of rows) {
    const left = BigInt(r.amount_fils) - BigInt(r.taken);
    if (left <= 0n) continue;
    const mine = out.get(r.employee_id) ?? { deductions: [], loans: [] };
    if (r.kind === "loan") {
      mine.loans.push({ id: r.id, ref: r.ref, balance: fils(left),
        instalment: fils(BigInt(r.instalment_fils!)),
        consentOnFile: r.consent_on_file });
    } else {
      mine.deductions.push({ id: r.id, ref: r.ref,
        kind: r.kind as DeductionKind, amount: fils(left),
        consentOnFile: r.consent_on_file });
    }
    out.set(r.employee_id, mine);
  }
  return out;
}

/**
 * Approved unpaid leave over the service of a leaver, counted from
 * records: whole days only. A half day makes the count a person's call
 * (null), as in the month.
 */
async function serviceUnpaid(tx: Db, companyId: string, p: Person,
  kinds: Map<string, { payrollKind: string }>): Promise<number | null> {
  const rows = await leaveRows(tx, companyId, p.joiningDate,
    p.lastWorkingDate!, [p.id]);
  const a = absencesOf(rows.filter((r) =>
    kinds.get(r.leave_type_id)?.payrollKind === "unpaid"), kinds,
  { from: p.joiningDate, to: p.lastWorkingDate! });
  return a.half ? null : a.absences.length;
}

/**
 * A leaver's unused annual leave as an exact share of a day, from the
 * stored annual leave type (policy kind `annual`, credited monthly) and
 * the approved annual leave taken in the year of leaving (LEDGER 24bg).
 * Null, so the run asks for the days by name, whenever the stored
 * balance rules differ from the engine's reading: not exactly one
 * annual type, no days a year, accrual not monthly, carried days or
 * adjustments in the year, or under a full year of service.
 */
async function unusedLeaveOf(tx: Db, companyId: string, p: Person,
  kinds: Map<string, { payrollKind: string }>)
  : Promise<NonNullable<SnapshotInputs["unusedLeave"]> | null> {
  const annual = [...kinds].filter(([, k]) => k.payrollKind === "annual");
  if (annual.length !== 1) return null;
  const [typeId] = annual[0]!;
  const year = Number(p.lastWorkingDate!.slice(0, 4));
  const [t] = await tx.query<{ annual_days: number | null;
    accrual: string; carried: string; adj: string }>(
    `SELECT t.annual_days, p.accrual,
       (SELECT count(*) FROM leave_carryovers c WHERE c.company_id = $1
         AND c.employee_id = $3 AND c.leave_type_id = $2
         AND c.to_year = $4) AS carried,
       (SELECT count(*) FROM leave_adjustments a WHERE a.company_id = $1
         AND a.employee_id = $3 AND a.leave_type_id = $2
         AND a.year = $4) AS adj
     FROM leave_types t JOIN leave_policies p ON p.company_id =
       t.company_id AND p.leave_type_id = t.id
     WHERE t.company_id = $1 AND t.id = $2`,
    [companyId, typeId, p.id, year]);
  if (t === undefined || t.annual_days === null || t.accrual !== "monthly" ||
    Number(t.carried) > 0 || Number(t.adj) > 0) return null;
  const rows = await leaveRows(tx, companyId, `${year}-01-01`,
    p.lastWorkingDate!, [p.id]);
  const takenHalves = rows.filter((r) => r.leave_type_id === typeId)
    .reduce((n, r) => n + r.halves, 0);
  try {
    const u = unusedLeaveAtExit({ joiningDate: p.joiningDate,
      lastWorkingDate: p.lastWorkingDate!, annualDays: t.annual_days,
      takenHalves });
    return { num: Number(u.num), den: Number(u.den),
      annualDays: t.annual_days, fullMonths: u.fullMonths,
      workedInLastMonth: u.workedInLastMonth,
      daysInLastMonth: u.daysInLastMonth, takenDays: u.takenDays };
  } catch (e) {
    if (e instanceof EngineError && e.code === "LEAVE_ACCRUAL_NOT_COVERED") {
      return null;
    }
    throw e;
  }
}

const leaverOfMonth = (p: Person, first: string, last: string): boolean =>
  p.lastWorkingDate !== null && p.lastWorkingDate >= first &&
  p.lastWorkingDate <= last;

export interface LoadedInputs { byEmployee: Map<string, SnapshotInputs>;
  timeInputs: TimeInputs }

/** The inputs of every person in `people`, and the time-input state. */
export async function loadRunInputs(tx: Db, deps: HandlerDeps,
  companyId: string, period: Period, people: Person[])
  : Promise<LoadedInputs> {
  const { first, last } = periodBounds(period);
  const kinds = await leaveTypeKinds(tx, companyId);
  const terms = await termsOf(tx, companyId);
  const ded = await openDeductions(tx, companyId);
  const leave = await leaveRows(tx, companyId, first, last,
    people.map((p) => p.id));
  const src = await loadPayInputSource(tx, companyId, period.year,
    period.month, dubaiDate(deps.now()));
  const time = buildPayInputs(src);
  const timeInputs: TimeInputs = src.timesheets.length > 0
    ? "timesheets" : "none-recorded";
  const byEmployee = new Map<string, SnapshotInputs>();
  for (const p of people) {
    const span = { from: p.joiningDate > first ? p.joiningDate : first,
      to: p.lastWorkingDate !== null && p.lastWorkingDate < last
        ? p.lastWorkingDate : last };
    const a = absencesOf(leave.filter((r) => r.employee_id === p.id),
      kinds, span);
    const missing: string[] = a.half ? ["halfDayAbsence"] : [];
    const t = time.employees.find((x) => x.employeeId === p.id);
    if (timeInputs === "timesheets") {
      if (time.missingTimesheets.includes(p.id)) missing.push("timesheet");
      if (time.notApproved.some((x) => x.employeeId === p.id)) {
        missing.push("timesheetNotApproved");
      }
      for (const m of t?.needsManualEntry ?? []) {
        if (m.code !== "HALF_DAY_ABSENCE") {
          missing.push(MANUAL_NAME[m.code] ?? m.code);
        }
      }
    }
    const mine = ded.get(p.id);
    byEmployee.set(p.id, { ...EMPTY_INPUTS,
      terms: terms.get(p.id) ?? null, absences: a.absences,
      overtime: timeInputs === "timesheets" ? t?.overtime ?? [] : [],
      restDayWork: timeInputs === "timesheets" ? t?.restDayWork ?? [] : [],
      sickDaysUsedBefore: Math.floor((src.sickHalvesBefore[p.id] ?? 0) / 2),
      maternityDaysUsedBefore: src.maternityRunBefore[p.id] ?? 0,
      deductions: mine?.deductions ?? [], loans: mine?.loans ?? [],
      serviceUnpaidLeaveDays: leaverOfMonth(p, first, last)
        ? await serviceUnpaid(tx, companyId, p, kinds) : 0,
      unusedLeave: leaverOfMonth(p, first, last)
        ? await unusedLeaveOf(tx, companyId, p, kinds) : null,
      unrecordedDays: timeInputs === "timesheets"
        ? time.flagsNotDeducted.filter((f) => f.employeeId === p.id).length
        : 0,
      missing: [...new Set(missing)] });
  }
  return { byEmployee, timeInputs };
}
