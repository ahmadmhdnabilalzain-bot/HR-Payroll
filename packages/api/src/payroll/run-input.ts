import type { SifBucket } from "@payroll/contract";
import {
  type Allowance,
  type AllowanceKind,
  type EarningKind,
  type Fils,
  type Payslip,
  type PayslipInput,
  type PayslipLine,
} from "@payroll/engine";
import type { Period } from "@payroll/contract";
import { applyOvertimePolicy, type FrozenPolicy } from "./policy";
import {
  EMPTY_INPUTS,
  type SnapshotComponent,
  type SnapshotEmployee,
  type SnapshotInputs,
} from "./run-types";

/**
 * Pure: a snapshot employee as the engine's `PayslipInput`, and the
 * engine's earnings as pay lines. No database, clock or randomness.
 */
export const inputsOf = (e: SnapshotEmployee): SnapshotInputs =>
  e.inputs ?? EMPTY_INPUTS;

/** The stored component that is the basic salary, if any. */
export const basicOf = (e: SnapshotEmployee): SnapshotComponent | undefined =>
  e.components.find((c) => c.code === "basic");

const KIND: Partial<Record<SifBucket, AllowanceKind>> = {
  housing: "housing", conveyance: "conveyance", medical: "medical",
  passage: "passage",
};

/** Housing, conveyance, medical and passage keep their kind; the rest
 * are "other". The line keeps the stored pay bucket either way. */
function allowanceOf(c: SnapshotComponent): Allowance {
  return { code: c.code, kind: KIND[c.sifBucket] ?? "other",
    monthly: c.amount };
}

/** Normal hours a day are needed only to price overtime. */
const HOURS_WITHOUT_TERMS = 8;

/** Overtime and rest-day work need the person's pay terms. */
export function needsHours(x: SnapshotInputs): boolean {
  return x.overtime.length > 0 || x.restDayWork.length > 0;
}

/** Sick pay in probation needs the probation end date. */
export function needsProbation(x: SnapshotInputs): boolean {
  return x.absences.some((a) => a.kind === "sick");
}

/**
 * The engine input. `basic` must exist (the caller refuses a person
 * without it). Pension input is always null: UAE nationals go through
 * the engine's pension-free entry point.
 */
export function engineInputOf(e: SnapshotEmployee, p: Period,
  route: PayslipInput["wpsRoute"], policy?: FrozenPolicy): PayslipInput {
  const x = inputsOf(e);
  const basic = basicOf(e)!;
  return { year: p.year, month: p.month,
    employee: { workerClass: e.workerClass, joiningDate: e.joiningDate,
      leavingDate: e.lastWorkingDate,
      probationEndDate: x.terms?.probationEndDate ?? null,
      shiftWorker: x.terms?.shiftWorker ?? false,
      normalHoursPerDay: x.terms?.normalHoursPerDay ?? HOURS_WITHOUT_TERMS,
      basicMonthly: basic.amount,
      allowances: e.components.filter((c) => c.code !== "basic")
        .map(allowanceOf), gpssa: null },
    absences: x.absences, sickDaysUsedBefore: x.sickDaysUsedBefore,
    maternityDaysUsedBefore: x.maternityDaysUsedBefore,
    overtime: applyOvertimePolicy(x.overtime, policy),
    restDayWork: x.restDayWork, encashLeaveDays: 0,
    deductions: x.deductions.map((d) => ({ ref: d.ref, kind: d.kind,
      amount: d.amount, consentOnFile: d.consentOnFile })),
    loans: x.loans.map((l) => ({ ref: l.ref, instalment: l.instalment,
      balance: l.balance, consentOnFile: l.consentOnFile })),
    ...(route === undefined ? {} : { wpsRoute: route }) };
}

export interface MappedLine { code: string; label: string; amount: Fils;
  sifBucket: SifBucket; traceId: string }

const PAY_CODE: Partial<Record<string, string>> = {
  "earn.overtime.normal": "overtime", "earn.overtime.night":
    "night-overtime", "earn.rest-day": "rest-day-work",
  "earn.holiday": "holiday-work", "earn.leave-encashment":
    "leave-encashment" };

const PAY_BUCKET: Partial<Record<EarningKind, SifBucket>> = {
  overtime: "overtime", "rest-day": "overtime", holiday: "overtime",
  "leave-encashment": "leaveEncashment" };

/**
 * Engine earnings as pay lines. A salary line keeps the stored code,
 * label and pay bucket; a variable line (overtime, rest-day or holiday
 * work) takes the engine's label and the overtime bucket.
 */
export function earningLines(e: SnapshotEmployee, v: Payslip)
  : MappedLine[] {
  const comp = new Map(e.components.map((c) => [c.code, c]));
  return v.earnings.map((l: PayslipLine<EarningKind>): MappedLine => {
    const code = l.traceId === "earn.basic" ? "basic"
      : l.traceId.startsWith("earn.allowance#")
        ? l.traceId.slice("earn.allowance#".length)
        : PAY_CODE[l.traceId] ?? l.traceId;
    const c = comp.get(code);
    return c !== undefined && l.traceId.startsWith("earn.")
      && !(l.traceId in PAY_CODE)
      ? { code, label: c.label, amount: l.amount, sifBucket: c.sifBucket,
        traceId: l.traceId }
      : { code, label: l.label, amount: l.amount,
        sifBucket: PAY_BUCKET[l.kind] ?? "otherAllowances",
        traceId: l.traceId };
  });
}
