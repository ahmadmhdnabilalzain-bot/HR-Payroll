import type { Fils } from "../money";

/**
 * Shapes of the pay-element calculation. Dates are ISO strings
 * (YYYY-MM-DD); money is bigint fils; a quantity (days or hours) is a
 * whole number of hundredths, so 2700n is 27 days and 150n is 1.5
 * hours. Percentages are basis points.
 */
export type ElementKind = "EARNING" | "DEDUCTION";
export type Recurrence = "RECURRING" | "ONE_OFF";
export type CalcMethod =
  "FIXED" | "PERCENT" | "FORMULA" | "DAYS_RATE" | "HOURS_RATE";
/** How a monthly element is cut for a part month. */
export type Proration = "NONE" | "CALENDAR_DAYS" | "FULL_MONTH_ONLY";
/** Where a days-or-hours element reads its quantity. */
export type QuantitySource =
  "PAID_DAYS" | "DAYS_WORKED" | "HOURS_WORKED" | "ENTERED";

export interface ElementDef {
  id: string;
  /** Upper case; a formula names other elements by this code. */
  code: string;
  kind: ElementKind;
  recurrence: Recurrence;
  calc: CalcMethod;
  percentBps: bigint | null;
  baseCodes: string[];
  formula: string | null;
  proration: Proration;
  unpaidLeaveReduces: boolean;
  /** Paid by the company on top of the pay, never on the payslip. */
  employerCost: boolean;
  quantitySource: QuantitySource | null;
  retroEligible: boolean;
  /** Set when the payroll already carries it (basic, housing, ...). */
  standardField: string | null;
  /** Deduction only: consent on file for taking it from wages. */
  consentOnFile: boolean;
  sortOrder: number;
}

/** A pay change of one element: `amount` from `from` to `to` (open). */
export interface AssignmentRow {
  elementId: string;
  amount: Fils;
  /** Quantity in hundredths, for an element read from `ENTERED`. */
  quantity: bigint | null;
  from: string;
  to: string | null;
}

export interface OneOffRow {
  entryId: string;
  elementId: string;
  amount: Fils;
  quantity: bigint | null;
}

export interface AttendanceDay {
  date: string;
  worked: boolean;
  paid: boolean;
  /** Hours worked that day, in hundredths of an hour. */
  hoursX100: bigint;
}

/** The weekly or twice-monthly run being paid inside the month. */
export interface PayPeriod {
  periodNo: number;
  periods: number;
  monthDaysEmployed: number;
}

/** What the month looked like for one employee (the employed part). */
export interface MonthFacts {
  year: number;
  month: number;
  /** First and last day employed within the period. */
  from: string;
  to: string;
  daysInMonth: number;
  daysEmployed: number;
  unpaidLeaveDays: number;
  yearsOfService: number;
  attendance: AttendanceDay[];
  period?: PayPeriod;
}

export interface ElementLine {
  element: ElementDef;
  amount: Fils;
  /** The element's full-month amount, for monthly elements. */
  monthlyAmount: Fils | null;
  quantityX100: bigint | null;
  rate: Fils | null;
  forYear?: number;
  forMonth?: number;
}

/** One part of a month with its own pay, for the pro-rata line. */
export interface ProrataSegment {
  from: string;
  to: string;
  monthly: Fils;
}

export interface ProrataResult {
  amount: Fils;
  segments: ProrataSegment[];
}

export interface MonthResult {
  earnings: ElementLine[];
  deductions: ElementLine[];
  employerCosts: ElementLine[];
  prorata: ProrataResult[];
}
