import type { Fils } from "../money";

/** A paid charge not yet fully recovered from the worker. */
export interface PendingFine {
  chargeId: string;
  /** Caller's own text for the payslip line (data, not engine wording). */
  label: string;
  remaining: Fils;
}

/** The company's own monthly fine limit; there is no default. */
export type FineCap =
  | { kind: "bps"; bps: number }
  | { kind: "days"; days: number };

export interface FineLimits {
  /** The month's wage (gross pay of the payslip). */
  monthlyWage: Fils;
  /** Every other deduction on the payslip. */
  otherDeductions: Fils;
  cap: FineCap;
  /** Ceiling of all deductions together, basis points of the wage. */
  overallCapBps: number;
  /** Wage days in a month, for a cap in days. */
  daysPerMonth: number;
}

export interface FineLine {
  chargeId: string;
  label: string;
  taken: Fils;
  remaining: Fils;
  carried: Fils;
  /** The monthly fine limit that applied. */
  limit: Fils;
}

export interface FinePlan {
  lines: FineLine[];
  total: Fils;
  carriedTotal: Fils;
  fineLimit: Fils;
}
