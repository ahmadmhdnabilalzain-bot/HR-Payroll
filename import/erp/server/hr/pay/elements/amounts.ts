import { AppError } from "@/server/core/errors";
import { addDays, toDay } from "@/lib/dates";
import { D, round2, sum, type Decimal } from "@/server/money";
import { evaluateFormula } from "./formula";
import type { AssignmentRow, ElementDef, MonthFacts } from "./types";

/**
 * Element history and monthly amounts: which assignment row is in force on a day, where pay
 * changes inside a period, and the month's amount of every monthly element on a day (fixed
 * amounts first, then percentages and formulas that refer to them). Pure functions.
 */

/** Elements whose result is a month's amount, prorated for joiners and leavers. */
export function isMonthlyElement(def: ElementDef): boolean {
  return def.recurrence === "RECURRING" && (def.calc === "FIXED" || def.calc === "PERCENT" || def.calc === "FORMULA");
}

/** Elements paid by a quantity (days or hours) times a rate. */
export function isQuantityElement(def: ElementDef): boolean {
  return def.calc === "DAYS_RATE" || def.calc === "HOURS_RATE";
}

/** The row of `elementId` in force on `date`, if any. */
export function rowOn(rows: AssignmentRow[], elementId: string, date: Date): AssignmentRow | null {
  const day = toDay(date).getTime();
  const matches = rows.filter(
    (row) =>
      row.elementId === elementId && toDay(row.from).getTime() <= day && (!row.to || toDay(row.to).getTime() >= day),
  );
  // Overlaps are refused when rows are saved; the latest start wins if one slipped through.
  return matches.sort((a, b) => b.from.getTime() - a.from.getTime())[0] ?? null;
}

/** True when the element has a row in force on some day of [from, to]. */
export function assignedWithin(rows: AssignmentRow[], elementId: string, from: Date, to: Date): boolean {
  return rows.some(
    (row) => row.elementId === elementId && toDay(row.from) <= toDay(to) && (!row.to || toDay(row.to) >= toDay(from)),
  );
}

/** Days inside (from, to] on which a row of the given elements starts or the day after one ends. */
export function changeDates(rows: AssignmentRow[], elementIds: Set<string>, from: Date, to: Date): Date[] {
  const start = toDay(from).getTime();
  const end = toDay(to).getTime();
  const times = rows
    .filter((row) => elementIds.has(row.elementId))
    .flatMap((row) => [toDay(row.from).getTime(), ...(row.to ? [addDays(toDay(row.to), 1).getTime()] : [])])
    .filter((time) => time > start && time <= end);
  return [...new Set(times)].sort((a, b) => a - b).map((time) => new Date(time));
}

/** The month's facts as formula variables. */
export function factVariables(facts: MonthFacts): Map<string, Decimal> {
  const worked = facts.attendance.filter((day) => day.worked && inPeriod(day.date, facts));
  const paid = facts.attendance.filter((day) => day.paid && inPeriod(day.date, facts));
  return new Map([
    ["DAYS_IN_MONTH", D(facts.daysInMonth)],
    ["DAYS_EMPLOYED", D(facts.daysEmployed)],
    ["UNPAID_DAYS", D(facts.unpaidLeaveDays)],
    ["DAYS_WORKED", D(worked.length)],
    ["PAID_DAYS", D(paid.length)],
    ["HOURS_WORKED", sum(worked.map((day) => day.hours))],
    ["YEARS_OF_SERVICE", D(facts.yearsOfService)],
  ]);
}

export function inPeriod(date: Date, facts: Pick<MonthFacts, "from" | "to">): boolean {
  const day = toDay(date);
  return day >= toDay(facts.from) && day <= toDay(facts.to);
}

type Resolver = { defs: Map<string, ElementDef>; rows: AssignmentRow[]; date: Date; facts: Map<string, Decimal> };

/** The month's amount of one monthly element on a day; zero when it is not assigned then. */
function amountOf(def: ElementDef, ctx: Resolver, lookup: (code: string) => Decimal): Decimal {
  const row = rowOn(ctx.rows, def.id, ctx.date);
  if (!row) return D(0);
  if (def.calc === "FIXED") return round2(row.amount);
  if (def.calc === "PERCENT") {
    const base = sum(def.baseCodes.map((code) => lookup(code)));
    return round2(base.times(def.percent ?? 0).dividedBy(100));
  }
  const variables = new Map(ctx.facts);
  for (const code of ctx.defs.keys()) variables.set(code, D(0));
  for (const code of formulaCodes(def, ctx.defs)) variables.set(code, lookup(code));
  variables.set("RATE", row.amount);
  variables.set("QUANTITY", row.quantity ?? D(0));
  return round2(evaluateFormula(def.formula ?? "0", variables));
}

/** Element codes a formula refers to (so they are resolved first). */
function formulaCodes(def: ElementDef, defs: Map<string, ElementDef>): string[] {
  const text = (def.formula ?? "").toUpperCase();
  return [...defs.keys()].filter((code) => new RegExp(`\\b${code}\\b`).test(text));
}

/**
 * Month's amount of every monthly element on `date`, by code. Percentages and formulas are worked
 * out after the elements they refer to; an element referring back to itself is refused.
 */
export function monthlyAmountsOn(
  defs: ElementDef[],
  rows: AssignmentRow[],
  date: Date,
  facts: Map<string, Decimal>,
): Map<string, Decimal> {
  const ctx: Resolver = { defs: new Map(defs.map((def) => [def.code, def])), rows, date, facts };
  const done = new Map<string, Decimal>();
  const visiting = new Set<string>();
  const lookup = (code: string): Decimal => {
    const known = done.get(code);
    if (known) return known;
    const def = ctx.defs.get(code);
    if (!def || !isMonthlyElement(def)) return D(0);
    if (visiting.has(code))
      throw new AppError(
        `Element ${code} refers to itself through other elements. Correct its formula or percentage.`,
        "VALIDATION",
      );
    visiting.add(code);
    const value = amountOf(def, ctx, lookup);
    visiting.delete(code);
    done.set(code, value);
    return value;
  };
  for (const def of defs) if (isMonthlyElement(def)) lookup(def.code);
  return done;
}
