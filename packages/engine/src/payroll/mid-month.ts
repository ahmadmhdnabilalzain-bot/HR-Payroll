import { daysInMonth, formatIsoDate, parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import { fils, mulDiv, type Fils } from "../money";
import { selectPack } from "../rules/select";
import { TraceBuilder } from "../trace";
import type { TraceLine } from "../trace-types";
import { loadPayrollParams } from "./params";
import type { PayrollPacks } from "./payslip";
import type { Allowance, PayslipInput } from "./types";

/**
 * A mid-month salary change (PAY-031). Pure. One month's pay is split
 * by calendar days (the engine's proration basis) into the days before
 * the effective date, paid at the old basic and allowances, and the
 * days from the effective date on, paid at the new ones. Each part is
 * rounded once with the pack's `roundingMode`; the month's basic and
 * allowances are the two parts added. Fils only, no floats.
 */
export interface MidMonthChange {
  /** The first day paid at the new rate, inside the payslip's month. */
  effective: string;
  newBasic: Fils;
  /** The new allowances of the month, added. */
  newAllowances: Fils;
}

export interface MidMonthPart {
  days: number;
  /** The full-month rate this part is paid at. */
  basicRate: Fils;
  allowanceRate: Fils;
  basic: Fils;
  allowances: Fils;
  total: Fils;
}

export interface MidMonthSplit {
  year: number;
  month: number;
  daysInMonth: number;
  effective: string;
  old: MidMonthPart;
  new: MidMonthPart;
  basic: Fils;
  allowances: Fils;
  /** The month's basic and allowances, the two parts added. */
  total: Fils;
  /** The month at the old rate throughout. */
  monthlyBefore: Fils;
  /** total less monthlyBefore (negative for a cut). */
  change: Fils;
  trace: TraceLine[];
}

const sumOf = (xs: readonly bigint[]): Fils =>
  fils(xs.reduce((n, x) => n + x, 0n));

const pad = (n: number): string => String(n).padStart(2, "0");

/** Split the payslip month's basic and allowances across the change. */
export function splitMidMonth(input: PayslipInput, change: MidMonthChange,
  packs: PayrollPacks): MidMonthSplit {
  const { year, month } = input;
  const dim = daysInMonth(year, month);
  const day = parseIsoDate(change.effective, "effective");
  if (day.y !== year || day.m !== month) {
    throw new EngineError("INVALID_DATE", "the effective date must fall " +
      "inside the payslip month", { effective: change.effective,
      month: `${year}-${pad(month)}` });
  }
  if (change.newBasic < 0n || change.newAllowances < 0n) {
    throw new EngineError("INVALID_AMOUNT",
      "the new basic and allowances cannot be negative");
  }
  const p = loadPayrollParams(selectPack(packs.payroll,
    formatIsoDate({ y: year, m: month, d: 1 })), undefined);
  const mode = p.roundingMode.v;
  const oldBasic = input.employee.basicMonthly;
  const oldAllow = sumOf(input.employee.allowances.map((a) => a.monthly));
  const oldDays = day.d - 1;
  const newDays = dim - oldDays;
  const part = (days: number, basic: Fils, allow: Fils): MidMonthPart => {
    const b = mulDiv(basic, BigInt(days), BigInt(dim), mode);
    const a = mulDiv(allow, BigInt(days), BigInt(dim), mode);
    return { days, basicRate: basic, allowanceRate: allow, basic: b,
      allowances: a, total: fils(b + a) };
  };
  const o = part(oldDays, oldBasic, oldAllow);
  const n = part(newDays, change.newBasic, change.newAllowances);
  const basic = fils(o.basic + n.basic);
  const allowances = fils(o.allowances + n.allowances);
  const total = fils(basic + allowances);
  const monthlyBefore = fils(oldBasic + oldAllow);
  const t = new TraceBuilder();
  const rules = [p.prorationBasis.rule, p.roundingMode.rule];
  t.add({ id: "mid.days", label: "Days at each rate",
    formula: "days before the effective date at the old rate; the rest " +
      "of the month, from the effective date, at the new rate",
    inputs: { effective: change.effective, daysInMonth: String(dim) },
    result: `${oldDays} + ${newDays}`, rules });
  const line = (id: string, label: string, x: MidMonthPart): void =>
    t.add({ id, label, formula: "monthly rate * days / daysInMonth, " +
      "basic and allowances each rounded once with roundingMode",
    inputs: { days: String(x.days), daysInMonth: String(dim),
      basicRate: String(x.basicRate),
      allowanceRate: String(x.allowanceRate),
      basic: String(x.basic), allowances: String(x.allowances) },
    result: String(x.total), rules });
  line("mid.old", "Pay at the old rate", o);
  line("mid.new", "Pay at the new rate", n);
  t.add({ id: "mid.total", label: "Basic and allowances of the month",
    formula: "old part + new part", inputs: { old: String(o.total),
      new: String(n.total), monthlyBefore: String(monthlyBefore) },
    result: String(total), rules });
  return { year, month, daysInMonth: dim, effective: change.effective,
    old: o, new: n, basic, allowances, total, monthlyBefore,
    change: fils(total - monthlyBefore), trace: t.lines() };
}

/** Spread `total` over the lines in proportion to `weights`; the
 * remainder lands on the first line, so the lines add to `total`. */
function spread(total: Fils, weights: readonly Fils[]): Fils[] {
  const w = sumOf(weights);
  if (weights.length === 0) return [];
  if (w === 0n) {
    return weights.map((_, i) => fils(i === 0 ? total : 0n));
  }
  const parts = weights.map((x) => (total * x) / w);
  const rest = total - parts.reduce((n, x) => n + x, 0n);
  return parts.map((x, i) => fils(i === 0 ? x + rest : x));
}

/** The payslip input with the month's blended basic and allowances
 * (the allowance lines keep their codes and kinds). */
export function withMidMonthChange(input: PayslipInput,
  split: MidMonthSplit): PayslipInput {
  const lines = input.employee.allowances;
  const amounts = spread(split.allowances, lines.map((a) => a.monthly));
  const allowances: Allowance[] = lines.map((a, i) => ({ ...a,
    monthly: amounts[i]! }));
  return { ...input, employee: { ...input.employee,
    basicMonthly: split.basic, allowances } };
}
