import { addDays } from "../dates";
import { EngineError } from "../errors";
import { fils, mulDiv, type Fils } from "../money";
import {
  fromCount, fromFils, fromHundredths, toFils,
} from "./fixed";
import { evaluateFormula, formulaVariables } from "./formula";
import type { AssignmentRow, ElementDef, MonthFacts } from "./types";

/**
 * Element history and monthly amounts: which assignment row is in
 * force on a day, where pay changes inside a period, and the month's
 * amount of every monthly element on a day (fixed amounts first, then
 * percentages and formulas that refer to them). Pure functions.
 */
const zero = fils(0n);

/** Elements whose result is a month's amount, prorated for part months. */
export function isMonthlyElement(def: ElementDef): boolean {
  return def.recurrence === "RECURRING" &&
    (def.calc === "FIXED" || def.calc === "PERCENT" ||
      def.calc === "FORMULA");
}

/** Elements paid by a quantity (days or hours) times a rate. */
export function isQuantityElement(def: ElementDef): boolean {
  return def.calc === "DAYS_RATE" || def.calc === "HOURS_RATE";
}

/** The row of `elementId` in force on `date`; the latest start wins. */
export function rowOn(rows: readonly AssignmentRow[], elementId: string,
  date: string): AssignmentRow | null {
  const hits = rows.filter((r) => r.elementId === elementId &&
    r.from <= date && (r.to === null || r.to >= date));
  hits.sort((a, b) => (a.from < b.from ? 1 : a.from > b.from ? -1 : 0));
  return hits[0] ?? null;
}

/** True when the element has a row in force on some day of [from, to]. */
export function assignedWithin(rows: readonly AssignmentRow[],
  elementId: string, from: string, to: string): boolean {
  return rows.some((r) => r.elementId === elementId && r.from <= to &&
    (r.to === null || r.to >= from));
}

/** Days inside (from, to] on which a row of the elements starts or the
 * day after one ends, sorted. */
export function changeDates(rows: readonly AssignmentRow[],
  elementIds: ReadonlySet<string>, from: string, to: string): string[] {
  const days = rows.filter((r) => elementIds.has(r.elementId))
    .flatMap((r) => [r.from, ...(r.to === null ? [] : [addDays(r.to, 1)])])
    .filter((d) => d > from && d <= to);
  return [...new Set(days)].sort();
}

export function inPeriod(date: string,
  facts: Pick<MonthFacts, "from" | "to">): boolean {
  return date >= facts.from && date <= facts.to;
}

/** The month's facts as formula variables (fixed point). */
export function factVariables(facts: MonthFacts): Map<string, bigint> {
  const days = facts.attendance.filter((d) => inPeriod(d.date, facts));
  const hours = days.filter((d) => d.worked)
    .reduce((t, d) => t + d.hoursX100, 0n);
  return new Map<string, bigint>([
    ["DAYS_IN_MONTH", fromCount(facts.daysInMonth)],
    ["DAYS_EMPLOYED", fromCount(facts.daysEmployed)],
    ["UNPAID_DAYS", fromCount(facts.unpaidLeaveDays)],
    ["DAYS_WORKED", fromCount(days.filter((d) => d.worked).length)],
    ["PAID_DAYS", fromCount(days.filter((d) => d.paid).length)],
    ["HOURS_WORKED", fromHundredths(hours)],
    ["YEARS_OF_SERVICE", fromCount(facts.yearsOfService)],
  ]);
}

interface Resolver {
  defs: Map<string, ElementDef>;
  rows: readonly AssignmentRow[];
  date: string;
  facts: Map<string, bigint>;
  maxLength: number;
}

/** Element codes a formula refers to (so they are resolved first). */
function formulaCodes(def: ElementDef, ctx: Resolver): string[] {
  const used = formulaVariables(def.formula ?? "0", ctx.maxLength);
  return used.filter((name) => ctx.defs.has(name));
}

/** The month's amount of one monthly element on a day (zero if none). */
function amountOf(def: ElementDef, ctx: Resolver,
  lookup: (code: string) => Fils): Fils {
  const row = rowOn(ctx.rows, def.id, ctx.date);
  if (row === null) return zero;
  if (def.calc === "FIXED") return row.amount;
  if (def.calc === "PERCENT") {
    const base = def.baseCodes.reduce((t, c) => t + lookup(c), 0n);
    return mulDiv(fils(base), def.percentBps ?? 0n, 10000n, "HALF_UP");
  }
  const vars = new Map(ctx.facts);
  for (const code of ctx.defs.keys()) vars.set(code, 0n);
  for (const code of formulaCodes(def, ctx)) {
    vars.set(code, fromFils(lookup(code)));
  }
  vars.set("RATE", fromFils(row.amount));
  vars.set("QUANTITY", fromHundredths(row.quantity ?? 0n));
  return toFils(evaluateFormula(def.formula ?? "0", vars, ctx.maxLength));
}

/**
 * Month's amount of every monthly element on `date`, by code. Percent
 * and formula elements are worked out after the elements they refer
 * to; an element referring back to itself is refused.
 */
export function monthlyAmountsOn(defs: readonly ElementDef[],
  rows: readonly AssignmentRow[], date: string,
  facts: Map<string, bigint>, maxLength: number): Map<string, Fils> {
  const ctx: Resolver = { defs: new Map(defs.map((d) => [d.code, d])), rows,
    date, facts, maxLength };
  const done = new Map<string, Fils>();
  const visiting = new Set<string>();
  const lookup = (code: string): Fils => {
    const known = done.get(code);
    if (known !== undefined) return known;
    const def = ctx.defs.get(code);
    if (def === undefined || !isMonthlyElement(def)) return zero;
    if (visiting.has(code)) {
      throw new EngineError("ELEMENT_CIRCULAR",
        "ELEMENT_CIRCULAR", { code });
    }
    visiting.add(code);
    const value = amountOf(def, ctx, lookup);
    visiting.delete(code);
    done.set(code, value);
    return value;
  };
  for (const def of defs) if (isMonthlyElement(def)) lookup(def.code);
  return done;
}
