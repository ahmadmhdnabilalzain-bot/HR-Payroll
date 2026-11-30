import { AppError } from "@/server/core/errors";
import { D, type Decimal } from "@/server/money";
import { assignedWithin, factVariables, isMonthlyElement, isQuantityElement } from "./amounts";
import { monthSegments, prorateGroup, prorationGroups } from "./proration";
import { oneOffLine, quantityLine } from "./quantity";
import type {
  AssignmentRow,
  ElementDef,
  ElementLine,
  MonthFacts,
  MonthResult,
  OneOffRow,
  ProrataResult,
} from "./types";

/**
 * One employee's elements for one month: monthly elements prorated by group, days-or-hours
 * elements from attendance or the entered quantity, and the month's one-off entries. Pure: the
 * caller loads the definitions, the assignment history and the month's facts.
 */

export type MonthInput = {
  defs: ElementDef[];
  rows: AssignmentRow[];
  oneOffs: OneOffRow[];
  facts: MonthFacts;
  /**
   * Weekly and twice-monthly runs (HR3-3): the facts of the month from its first day to the end of this period
   * (`cumulative`) and to the end of the one before (`previous`, null for the first). Monthly elements are then paid as
   * the difference of the two month-to-date results, so a month's periods add up to the monthly result to the fils.
   */
  reconcile?: { cumulative: MonthFacts; previous: MonthFacts | null };
};

/** Lines worth keeping: something paid, or a monthly amount that the month reduced to nothing. */
function kept(line: ElementLine): boolean {
  return !line.amount.isZero() || (line.monthlyAmount !== null && !line.monthlyAmount.isZero());
}

type MonthlyResult = { lines: ElementLine[]; prorata: ProrataResult[] };

/** Month-to-date results, the earlier one taken off the later (the period's own share of each element). */
function periodShare(cumulative: MonthlyResult, previous: MonthlyResult | null): MonthlyResult {
  if (!previous) return cumulative;
  const before = new Map(previous.lines.map((line) => [line.element.code, line.amount]));
  const lines = cumulative.lines.map((line) => ({ ...line, amount: line.amount.minus(before.get(line.element.code) ?? 0) }));
  const earlier = previous.prorata.reduce((total, p) => total.plus(p.amount), D(0));
  const prorata = cumulative.prorata.map((p, index) => (index === 0 ? { ...p, amount: p.amount.minus(earlier) } : p));
  return { lines, prorata: prorata.filter((p) => !p.amount.isZero()) };
}

function monthlyLines(input: MonthInput): MonthlyResult {
  if (!input.reconcile) return monthlyLinesFor(input);
  const { cumulative, previous } = input.reconcile;
  return periodShare(
    monthlyLinesFor({ ...input, facts: cumulative }),
    previous ? monthlyLinesFor({ ...input, facts: previous }) : null,
  );
}

function monthlyLinesFor(input: MonthInput): MonthlyResult {
  const { defs, rows, facts } = input;
  const assigned = defs.filter((def) => isMonthlyElement(def) && assignedWithin(rows, def.id, facts.from, facts.to));
  if (assigned.length === 0) return { lines: [], prorata: [] };
  const segments = monthSegments(defs, rows, facts, factVariables(facts));
  const lines: ElementLine[] = [];
  const prorata: ProrataResult[] = [];
  for (const group of prorationGroups(assigned)) {
    const result = prorateGroup(group, segments, facts);
    lines.push(...result.lines);
    if (result.prorata && group[0].kind === "EARNING" && !group[0].employerCost) prorata.push(result.prorata);
  }
  return { lines, prorata };
}

function recurringQuantityLines(input: MonthInput): ElementLine[] {
  const { defs, rows, facts } = input;
  return defs
    .filter((def) => def.recurrence === "RECURRING" && isQuantityElement(def))
    .filter((def) => assignedWithin(rows, def.id, facts.from, facts.to))
    .flatMap((def) => quantityLine(def, rows, facts) ?? []);
}

function oneOffLines(input: MonthInput, monthly: Map<string, Decimal>): ElementLine[] {
  const byId = new Map(input.defs.map((def) => [def.id, def]));
  return input.oneOffs.map((entry) => {
    const def = byId.get(entry.elementId);
    if (!def) throw new AppError("A one-off entry refers to an element that no longer exists. Remove the entry.");
    return oneOffLine(def, entry, input.facts, monthly);
  });
}

/** The month's elements of one employee, earnings and deductions apart, in the master's order. */
export function computeMonth(input: MonthInput): MonthResult {
  const monthly = monthlyLines(input);
  const amounts = new Map(monthly.lines.map((line) => [line.element.code, line.monthlyAmount ?? D(0)]));
  const all = [...monthly.lines, ...recurringQuantityLines(input), ...oneOffLines(input, amounts)].filter(kept);
  all.sort((a, b) => a.element.sortOrder - b.element.sortOrder || a.element.code.localeCompare(b.element.code));
  const own = all.filter((line) => !line.element.employerCost);
  return {
    earnings: own.filter((line) => line.element.kind === "EARNING"),
    deductions: own.filter((line) => line.element.kind === "DEDUCTION"),
    employerCosts: all.filter((line) => line.element.employerCost),
    prorata: monthly.prorata,
  };
}
