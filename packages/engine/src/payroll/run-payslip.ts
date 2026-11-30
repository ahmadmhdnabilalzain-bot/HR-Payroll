import { formatIsoDate } from "../dates";
import { fils, type Fils } from "../money";
import { selectPack } from "../rules/select";
import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import { accountDays } from "./days";
import { applyDeductions } from "./deductions";
import { fixedEarnings } from "./earnings";
import { notApplicableFor, notComputedFor } from "./not-computed";
import { loadPayrollParams } from "./params";
import { wpsFixedZeroFlag } from "./review-flags";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  type PayrollPacks,
} from "./payslip";
import type { Payslip, PayslipInput } from "./types";
import { checkPeriod, validatePayslipInput } from "./validate";
import { variableEarnings } from "./variable";

/**
 * The nationals' pension wording, said once. Official sources say a
 * separate emirate-level pension fund may cover UAE nationals; the
 * engine's pack models the federal fund (GPSSA); which applies to a
 * given employer is unconfirmed (owner ruling: pension for UAE
 * nationals stays "Not computed").
 */
export const NATIONAL_PENSION_NOT_COMPUTED =
  "Pension for UAE nationals may fall under a separate emirate pension " +
  "fund rather than the federal fund; the rate must be confirmed with " +
  "the fund before payroll. Not included in this figure.";

/** The visible "not computed" trace line on a national's payslip. */
export const NATIONAL_PENSION_LINE_ID = "pension.not-computed";

/** The employer side of the same: shown, never a silent 0.00. */
export const NATIONAL_EMPLOYER_NOT_COMPUTED = "Employer pension " +
  "contribution: not computed until the pension fund is confirmed.";

const sum = (xs: { amount: Fils }[]): Fils =>
  fils(xs.reduce((s, x) => s + x.amount, 0n));

/**
 * A UAE national's month through the engine's own steps (days,
 * earnings, deductions) without the GPSSA step. The payslip lists
 * the pension as not computed and its trace has a visible line, so the
 * missing pension is never a silent zero.
 */
function nationalPayslip(input: PayslipInput, packs: PayrollPacks)
  : Traced<Payslip> {
  checkPeriod(input.year, input.month);
  const onDate = formatIsoDate({ y: input.year, m: input.month, d: 1 });
  const p = loadPayrollParams(selectPack(packs.payroll, onDate), undefined);
  // The validator asks nationals for GPSSA input; that check is the
  // pension step, so it runs on an otherwise identical copy.
  const w = validatePayslipInput({ ...input, employee: { ...input.employee,
    workerClass: "expat-full-time" } }, p);
  const t = new TraceBuilder();
  const d = accountDays(input, w, p, t);
  const fixed = fixedEarnings(input, d, p, t);
  const v = variableEarnings(input, p, t);
  const earnings = [...fixed, ...v.lines];
  const gross = sum(earnings);
  t.add({ id: "earn.gross", label: "Gross pay",
    formula: "sum of the earnings lines",
    inputs: { lines: String(earnings.length) }, result: String(gross),
    rules: [] });
  t.add({ id: NATIONAL_PENSION_LINE_ID, label: "Pension: not computed",
    formula: "not computed",
    inputs: { reason: NATIONAL_PENSION_NOT_COMPUTED },
    result: "not computed", rules: [] });
  const e = input.employee;
  const ded = applyDeductions({ earnedWage: sum(fixed),
    contractualWage: fils(e.basicMonthly + sum(e.allowances.map((a) =>
      ({ amount: a.monthly })))), requests: input.deductions,
    loans: input.loans, gpssaShare: null,
    atExit: e.leavingDate !== null && e.leavingDate <= w.monthEnd }, p, t);
  const net = fils(gross - ded.total);
  t.add({ id: "pay.net", label: "Net pay", formula: "gross - total deductions",
    inputs: { gross: String(gross), deductions: String(ded.total) },
    result: String(net), rules: [] });
  // Not a money result: "not computed", so it is never read as 0.00.
  t.add({ id: "employer.total", label: "Employer cost on top of gross " +
    "pay: not computed", formula: "not computed",
  inputs: { reason: NATIONAL_EMPLOYER_NOT_COMPUTED },
  result: "not computed", rules: [] });
  return { trace: t.lines(), value: { year: input.year,
    month: input.month, workerClass: e.workerClass, payStart: w.payStart,
    payEnd: w.payEnd, daysInPeriod: d.employedDays,
    unpaidDays: d.unpaidDays, earnings, deductions: ded.lines,
    employerCosts: [], gross, totalDeductions: ded.total, net,
    employerCost: fils(0n), caps: ded.caps, deferred: ded.deferred,
    loanBalances: ded.loanBalances,
    flags: [...d.flags, ...v.flags, ...ded.flags,
      ...wpsFixedZeroFlag(earnings, ded.total)],
    notComputed: [NATIONAL_PENSION_NOT_COMPUTED,
      ...notComputedFor(input.wpsRoute)],
    notApplicable: notApplicableFor(e.workerClass) } };
}

/**
 * The one pay-run entry point: a month's payslip for any worker class.
 * Expats and GCC nationals go through `calculatePayslip`; a UAE
 * national goes through the same steps without the pension. Pure: no
 * clock, environment or randomness, so the same input gives the same
 * payslip and trace.
 */
export function calculateRunPayslip(input: PayslipInput,
  packs: PayrollPacks = DEFAULT_PAYROLL_PACKS): Traced<Payslip> {
  return input.employee.workerClass === "uae-national"
    ? nationalPayslip(input, packs)
    : calculatePayslip(input, packs);
}
