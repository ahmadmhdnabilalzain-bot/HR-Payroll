import { EngineError } from "../errors";
import { fils, type Fils } from "../money";
import {
  computeMonth, loadFormulaParams, monthFacts, retroLines,
  type AssignmentRow, type AttendanceDay, type ElementDef,
  type ElementLine as FormulaLine, type OneOffRow, type PaidMonth,
} from "../payformula";
import type {
  Allowance, DeductionRequest, PayslipInput,
} from "./types";

/**
 * Formula pay elements (area payformula) as an adapter: the elements a
 * company defines with the safe formula language are worked out for the
 * run month and handed to the payroll in the shapes it already takes
 * (an `Allowance` for an earning, a `DeductionRequest` for a deduction).
 * The payslip, its caps and the contribution lines are unchanged.
 *
 * Behind the company policy "formula pay elements", OFF by default:
 * with the policy off, or no context, the very same input object comes
 * back and nothing is worked out, so every payslip and run figure is
 * as before. Only elements that are not standard pay fields are handed
 * over (basic and the standard allowances are already on the input);
 * the standard ones stay available to formulas by code. Pure; no clock.
 */
export type FormulaElementsPolicy = "off" | "on";
export const FORMULA_ELEMENTS_DEFAULT: FormulaElementsPolicy = "off";

export interface FormulaPolicyVersion {
  version: number;
  value: FormulaElementsPolicy;
}

/** The policy now in force: the newest version, else the default. */
export const formulaPolicyOf = (
  versions: readonly Pick<FormulaPolicyVersion, "value">[],
): FormulaElementsPolicy =>
  versions.at(-1)?.value ?? FORMULA_ELEMENTS_DEFAULT;

export interface FormulaElementsContext {
  policy: FormulaElementsPolicy;
  defs: ElementDef[];
  rows: AssignmentRow[];
  oneOffs?: OneOffRow[];
  attendance?: AttendanceDay[];
  yearsOfService?: number;
  /** Months already paid, re-priced for retro pay. */
  paidMonths?: PaidMonth[];
}

export interface FormulaNote { code: string; detail: Record<string, string> }

export interface FormulaElementsResult {
  input: PayslipInput;
  applied: boolean;
  lines: FormulaLine[];
  employerCosts: FormulaLine[];
  notes: FormulaNote[];
}

const pad = (n: number): string => String(n).padStart(2, "0");

function unpaidDaysOf(input: PayslipInput): number {
  const prefix = `${input.year}-${pad(input.month)}`;
  return input.absences.filter(
    (a) => a.kind === "unpaid" && a.date.startsWith(prefix)).length;
}

function allowanceOf(line: FormulaLine): Allowance {
  const cut = line.element.proration === "CALENDAR_DAYS";
  const monthly: Fils = cut && line.monthlyAmount !== null
    ? line.monthlyAmount : line.amount;
  return { code: line.element.code, kind: "other", monthly };
}

function retroAllowance(line: FormulaLine): Allowance {
  const tag = `${line.forYear}-${pad(line.forMonth ?? 0)}`;
  return { code: `RETRO-${line.element.code}-${tag}`, kind: "other",
    monthly: line.amount };
}

function checkClash(input: PayslipInput, codes: string[]): void {
  const used = new Set(input.employee.allowances.map((a) => a.code));
  const clash = codes.find((c) => used.has(c));
  if (clash !== undefined) {
    throw new EngineError("FORMULA_ELEMENT_CODE_CLASH",
      "FORMULA_ELEMENT_CODE_CLASH", { code: clash });
  }
}

function retroOf(ctx: FormulaElementsContext, rows: AssignmentRow[],
  maxLength: number): FormulaLine[] {
  const months = ctx.paidMonths ?? [];
  return months.length === 0 ? []
    : retroLines(ctx.defs, rows, months, maxLength);
}

const unchanged = (input: PayslipInput): FormulaElementsResult =>
  ({ input, applied: false, lines: [], employerCosts: [], notes: [] });

/** The input with the company's formula elements added, or the same
 * input when the policy is off. */
export function withFormulaElements(input: PayslipInput,
  ctx: FormulaElementsContext | undefined): FormulaElementsResult {
  if (ctx === undefined || ctx.policy !== "on") return unchanged(input);
  const { maxLength } = loadFormulaParams(
    `${input.year}-${pad(input.month)}-01`);
  const e = input.employee;
  const facts = monthFacts(
    { joinDate: e.joiningDate, terminationDate: e.leavingDate },
    { year: input.year, month: input.month },
    { unpaidLeaveDays: unpaidDaysOf(input),
      attendance: ctx.attendance ?? [],
      ...(ctx.yearsOfService === undefined ? {}
        : { yearsOfService: ctx.yearsOfService }) });
  const month = computeMonth({ defs: ctx.defs, rows: ctx.rows,
    oneOffs: ctx.oneOffs ?? [], facts, maxLength });
  const own = (l: FormulaLine): boolean => l.element.standardField === null;
  const earn = month.earnings.filter(own);
  const ded = month.deductions.filter(own);
  const retro = retroOf(ctx, ctx.rows, maxLength).filter(own);
  const gain = retro.filter((l) => l.element.kind === "EARNING" &&
    l.amount > 0n);
  const held = retro.filter((l) => !gain.includes(l));
  const allowances = [...earn.map(allowanceOf), ...gain.map(retroAllowance)];
  checkClash(input, allowances.map((a) => a.code));
  const deductions: DeductionRequest[] = ded.map((l) => ({
    ref: l.element.code, kind: "scheme", amount: fils(l.amount),
    consentOnFile: l.element.consentOnFile }));
  return {
    input: { ...input, employee: { ...e,
      allowances: [...e.allowances, ...allowances] },
    deductions: [...input.deductions, ...deductions] },
    applied: true, lines: [...earn, ...ded, ...gain],
    employerCosts: month.employerCosts,
    notes: held.map((l) => ({ code: "RETRO_NOT_APPLIED",
      detail: { code: l.element.code,
        month: `${l.forYear}-${pad(l.forMonth ?? 0)}`,
        amount: l.amount.toString() } })),
  };
}
