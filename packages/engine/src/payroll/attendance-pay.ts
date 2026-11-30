import { daysInMonth, formatIsoDate } from "../dates";
import { fils, mulDiv, type Fils } from "../money";
import { selectPack } from "../rules/select";
import { TraceBuilder } from "../trace";
import type { TraceLine } from "../trace-types";
import { loadPayrollParams } from "./params";
import type { PayrollPacks } from "./payslip";
import { variableEarnings } from "./variable";
import type {
  DeductionRequest,
  OvertimeEntry,
  PayslipInput,
} from "./types";

/**
 * Attendance into a pay run (owner rulings 24bj point 1, 24bl, 24ch).
 * Pure. Two company policies, both OFF ("flag") by default:
 *
 * - `shortDay`: a day below the standard (early leaving, hours below
 *   the standard) is a flag only; "deduct-minutes" turns the minutes
 *   short, less a grace the company sets, into a disciplinary
 *   deduction (kind "violation") priced at the basic hourly rate. The
 *   payslip then caps it under Article 25 like every other deduction:
 *   this module never caps, it only asks.
 * - `extraHours`: time above the standard day is a flag only; "pay"
 *   turns the minutes not already paid as approved overtime into
 *   overtime entries, priced by the engine's overtime rule.
 *
 * The cut-off day decides which days count: with no cut-off day the
 * run month's calendar days; with a cut-off day N, the days after N of
 * the month before up to N of the run month. Later days wait for the
 * next run. Nothing here reads a clock.
 */
export type ShortDayRule = "flag" | "deduct-minutes";
export type ExtraHoursRule = "flag" | "pay";

export interface AttendancePayPolicy {
  shortDay: ShortDayRule;
  /** Minutes short a day that cost nothing (a company setting). */
  graceMinutes: number;
  extraHours: ExtraHoursRule;
}

export const ATTENDANCE_PAY_OFF: AttendancePayPolicy = {
  shortDay: "flag", graceMinutes: 0, extraHours: "flag" };

export interface AttendanceDayIn {
  date: string;
  /** Minutes worked, breaks out. */
  worked: number;
  /** The standard day on that date (Ramadan cut already applied). */
  standard: number;
  /** Minutes of that day already in the payslip as approved overtime. */
  paidOvertime: number;
  /** Leave, a half day or a shortfall HR marked justified: no cost. */
  excused: boolean;
}

export interface AttendanceWindow { from: string; to: string }

export type DayUse = "short" | "extra" | "excused" | "even";

export interface AttendanceDayOut {
  date: string;
  use: DayUse;
  /** Minutes short (after the grace) or extra (after paid overtime). */
  minutes: number;
}

export interface AttendancePayPlan {
  window: AttendanceWindow;
  days: AttendanceDayOut[];
  /** Dates read but outside the window (they wait for another run). */
  outside: string[];
  shortMinutes: number;
  extraMinutes: number;
  /** What the payslip is asked to take; null when nothing or off. */
  deduction: DeductionRequest | null;
  /** Extra hours on days of the run month. */
  overtime: OvertimeEntry[];
  /** Extra hours on days of the month before that the cut-off day
   * brings into this run (they cannot be dated in this payslip). */
  carried: OvertimeEntry[];
  trace: TraceLine[];
}

const pad = (n: number): string => String(n).padStart(2, "0");

const lastDay = daysInMonth;

/** The days a run month counts, under a cut-off day (1 to 28). */
export function attendanceWindow(year: number, month: number,
  cutoffDay: number | null): AttendanceWindow {
  if (cutoffDay === null) {
    return { from: `${year}-${pad(month)}-01`,
      to: `${year}-${pad(month)}-${pad(lastDay(year, month))}` };
  }
  const py = month === 1 ? year - 1 : year;
  const pm = month === 1 ? 12 : month - 1;
  const from = cutoffDay >= lastDay(py, pm)
    ? `${year}-${pad(month)}-01`
    : `${py}-${pad(pm)}-${pad(cutoffDay + 1)}`;
  return { from, to: `${year}-${pad(month)}-${pad(cutoffDay)}` };
}

export const EARLY_LEAVE_REF = "early-leaving";

function dayOut(d: AttendanceDayIn, grace: number): AttendanceDayOut {
  if (d.excused) return { date: d.date, use: "excused", minutes: 0 };
  if (d.worked < d.standard) {
    const short = Math.max(0, d.standard - d.worked - grace);
    return { date: d.date, use: short > 0 ? "short" : "even",
      minutes: short };
  }
  const extra = Math.max(0, d.worked - d.standard - d.paidOvertime);
  return { date: d.date, use: extra > 0 ? "extra" : "even",
    minutes: extra };
}

/** Which days count, and what the payslip is asked to carry. */
export function planAttendancePay(input: PayslipInput,
  days: readonly AttendanceDayIn[], policy: AttendancePayPolicy,
  cutoffDay: number | null, packs: PayrollPacks): AttendancePayPlan {
  const window = attendanceWindow(input.year, input.month, cutoffDay);
  const inside = days.filter((d) => d.date >= window.from &&
    d.date <= window.to).sort((a, b) => a.date.localeCompare(b.date));
  const outside = days.filter((d) => d.date < window.from ||
    d.date > window.to).map((d) => d.date).sort();
  const grace = Math.max(0, Math.floor(policy.graceMinutes));
  const out = inside.map((d) => dayOut(d, grace));
  const shortMinutes = out.filter((d) => d.use === "short")
    .reduce((n, d) => n + d.minutes, 0);
  const extraMinutes = out.filter((d) => d.use === "extra")
    .reduce((n, d) => n + d.minutes, 0);
  const t = new TraceBuilder();
  t.add({ id: "att.window", label: "Attendance days this run counts",
    formula: cutoffDay === null ? "the run month's calendar days"
      : "the day after the cut-off day of the month before, to the " +
        "cut-off day of the run month",
    inputs: { cutoffDay: cutoffDay === null ? "none" : String(cutoffDay),
      from: window.from, to: window.to, read: String(days.length),
      outside: String(outside.length) },
    result: String(inside.length), rules: [] });
  const deduction = policy.shortDay === "deduct-minutes" &&
    shortMinutes > 0 ? shortDeduction(input, shortMinutes, grace, packs,
      t) : null;
  const extra: OvertimeEntry[] = policy.extraHours === "pay"
    ? out.filter((d) => d.use === "extra").map((d) => ({ date: d.date,
      minutes: d.minutes, nightMinutes: 0 })) : [];
  const monthKey = `${input.year}-${pad(input.month)}`;
  const overtime = extra.filter((o) => o.date.startsWith(monthKey));
  const carried = extra.filter((o) => !o.date.startsWith(monthKey));
  if (extra.length > 0) {
    t.add({ id: "att.extra", label: "Extra hours from attendance",
      formula: "sum over the counted days of worked - standard - " +
        "approved overtime already paid; night minutes are not read " +
        "from attendance (0)",
      inputs: { days: String(extra.length),
        carriedDays: String(carried.length) },
      result: String(extraMinutes), rules: [] });
  }
  return { window, days: out, outside, shortMinutes, extraMinutes,
    deduction, overtime, carried, trace: t.lines() };
}

function shortDeduction(input: PayslipInput, minutes: number,
  grace: number, packs: PayrollPacks, t: TraceBuilder)
  : DeductionRequest {
  const onDate = formatIsoDate({ y: input.year, m: input.month, d: 1 });
  const p = loadPayrollParams(selectPack(packs.payroll, onDate),
    undefined);
  const basic = input.employee.basicMonthly;
  const hours = BigInt(input.employee.normalHoursPerDay);
  const amount: Fils = mulDiv(basic, BigInt(minutes),
    p.dailyDivisor.v * hours * 60n, p.roundingMode.v);
  t.add({ id: "att.short", label: "Early leaving: pay for the minutes " +
    "short", formula: "basicMonthly * minutes / (dailyDivisor * " +
    "hoursPerDay * 60), rounded once; the payslip then applies the " +
    "Article 25 caps", inputs: { minutes: String(minutes),
    graceMinutesPerDay: String(grace), basicMonthly: String(basic),
    hoursPerDay: String(hours), dailyDivisor: String(p.dailyDivisor.v) },
  result: String(amount),
  rules: [p.dailyDivisor.rule, p.roundingMode.rule] });
  return { ref: EARLY_LEAVE_REF, kind: "violation",
    amount: fils(amount), consentOnFile: true };
}

/** The payslip input with the plan's asks added (nothing when off).
 * Extra minutes on a date that already has approved overtime join
 * that date's entry (a date is listed once). */
export function withAttendancePay(input: PayslipInput,
  plan: AttendancePayPlan): PayslipInput {
  if (plan.deduction === null && plan.overtime.length === 0) return input;
  const add = new Map(plan.overtime.map((o) => [o.date, o.minutes]));
  const merged = input.overtime.map((o) => {
    const m = add.get(o.date);
    if (m === undefined) return o;
    add.delete(o.date);
    return { ...o, minutes: o.minutes + m };
  });
  const fresh = plan.overtime.filter((o) => add.has(o.date));
  return { ...input,
    overtime: [...merged, ...fresh],
    deductions: plan.deduction === null ? input.deductions
      : [...input.deductions, plan.deduction] };
}

/** Pay for the carried extra hours, priced by the engine's overtime
 * rule on the month they were worked (0 when none). */
export function carriedOvertimePay(input: PayslipInput,
  plan: AttendancePayPlan, packs: PayrollPacks)
  : { amount: Fils; trace: TraceLine[] } {
  if (plan.carried.length === 0) return { amount: fils(0n), trace: [] };
  const first = plan.carried[0]!.date;
  const y = Number(first.slice(0, 4));
  const m = Number(first.slice(5, 7));
  const p = loadPayrollParams(selectPack(packs.payroll,
    formatIsoDate({ y, m, d: 1 })), undefined);
  const t = new TraceBuilder();
  const v = variableEarnings({ ...input, year: y, month: m,
    overtime: plan.carried, restDayWork: [], encashLeaveDays: 0 }, p, t);
  const amount = fils(v.lines.reduce((n, l) => n + l.amount, 0n));
  return { amount, trace: t.lines().map((l) => ({ ...l,
    id: `att.carried.${l.id}`,
    label: `${l.label}, carried from the month before` })) };
}
