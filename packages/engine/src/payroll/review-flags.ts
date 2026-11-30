import type { Fils } from "../money";
import type { GpssaRegime } from "./params";
import type {
  EarningKind,
  PayslipFlag,
  PayslipInput,
  PayslipLine,
  PayWindow,
} from "./types";

/**
 * Review flags (LEDGER review M1, M5, M11). Flags only: none of them
 * changes a figure on the payslip.
 *
 * M5: sick days inside probation are unpaid (DL 33/2021 Art 31(2)); the
 * day account already treats them so (`sickPaidInProbation` false), and
 * `sickProbationFlag` says so on the payslip.
 *
 * M11(b), accepted reading: a half-pay day is paid at half, so it is
 * NOT absence without pay. `Payslip.unpaidDays` (which feeds the salary
 * file's unpaid days and the caller's service unpaid days for gratuity,
 * DL 33/2021 Art 51(4)) counts unpaid, beyond-the-law and probation sick
 * days, and never half-pay days. A caller that reads Art 51(4) the other
 * way adds half-pay days itself; the day account shows them in the
 * `payroll.days` trace line (`halfPayDays`).
 */
export interface SickLike { probation: number }

export function sickProbationFlag(sick: SickLike | null,
  endDate: string | null): PayslipFlag[] {
  if (sick === null || sick.probation === 0) return [];
  return [{ code: "SICK_LEAVE_IN_PROBATION",
    message: "sick days inside probation are unpaid: no paid sick leave " +
      "during probation (Decree-Law 33/2021 Art 31(2))",
    detail: { days: String(sick.probation),
      probationEnd: endDate ?? "none", source: "DL33_ART31" } }];
}

/**
 * M11(a): the salary file's fixed amount is the earned basic after
 * deductions (Ruling 19), so it is 0.00 when deductions take all of the
 * basic. Pay is not changed; the flag makes the 0.00 visible.
 */
export function wpsFixedZeroFlag(earnings: PayslipLine<EarningKind>[],
  totalDeductions: Fils): PayslipFlag[] {
  const basic = earnings.filter((l) => l.kind === "basic")
    .reduce((s, l) => s + l.amount, 0n);
  if (totalDeductions < basic || totalDeductions === 0n) return [];
  return [{ code: "WPS_FIXED_PAY_ZERO",
    message: "deductions take all of the earned basic pay, so the fixed " +
      "amount in the salary file is 0.00 and the rest is variable pay",
    detail: { basic: String(basic),
      deductions: String(totalDeductions) } }];
}

/**
 * M1: under Law 7/1999 a worker who joins and leaves in the same month
 * is treated by the leaving rule (nothing is due for the part of the
 * month in which service ends, L7 Art 10), so the whole month's
 * contribution is 0. How Law 7 treats the joining month is unsourced
 * (see `contribL7JoiningMethod`), so the engine does not guess: it keeps
 * the leaving reading and says so.
 */
export function gpssaSameMonthFlag(input: PayslipInput, w: PayWindow,
  regime: GpssaRegime, exempt: boolean): PayslipFlag[] {
  const e = input.employee;
  const joined = e.joiningDate > w.monthStart;
  if (regime !== "law7-1999" || !exempt || !joined) return [];
  return [{ code: "GPSSA_JOINED_AND_LEFT_SAME_MONTH",
    message: "joined and left in the same month under Law 7/1999: the " +
      "leaving rule is applied and no contribution is due for the month; " +
      "the joining-month rule is unsourced and not applied (confirm " +
      "with the fund)",
    detail: { joiningDate: e.joiningDate,
      leavingDate: e.leavingDate ?? "none", source: "L7_ART10" } }];
}
