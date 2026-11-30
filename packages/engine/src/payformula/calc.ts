import { EngineError } from "../errors";
import { fils, type Fils } from "../money";
import {
  assignedWithin, factVariables, isMonthlyElement, isQuantityElement,
} from "./amounts";
import {
  monthSegments, prorateGroup, prorationGroups,
} from "./proration";
import { oneOffLine, quantityLine } from "./quantity";
import type {
  AssignmentRow, ElementDef, ElementLine, MonthFacts, MonthResult,
  OneOffRow, ProrataResult,
} from "./types";

/**
 * One employee's elements for one month: monthly elements prorated by
 * group, days-or-hours elements from attendance or the entered
 * quantity, and the month's one-off entries. Pure: the caller loads
 * the definitions, the assignment history and the month's facts, and
 * passes the formula length limit read from the payformula pack.
 */
export interface MonthInput {
  defs: ElementDef[];
  rows: AssignmentRow[];
  oneOffs: OneOffRow[];
  facts: MonthFacts;
  maxLength: number;
  /**
   * Weekly and twice-monthly runs: the facts of the month from its
   * first day to the end of this period (`cumulative`) and to the end
   * of the one before (`previous`, null for the first). Monthly
   * elements are paid as the difference of the two month-to-date
   * results, so a month's periods add up to the monthly result.
   */
  reconcile?: { cumulative: MonthFacts; previous: MonthFacts | null };
}

const zero = fils(0n);

/** Worth keeping: something paid, or a monthly amount cut to nothing. */
function kept(line: ElementLine): boolean {
  return line.amount !== 0n ||
    (line.monthlyAmount !== null && line.monthlyAmount !== 0n);
}

interface MonthlyResult { lines: ElementLine[]; prorata: ProrataResult[] }

/** Month-to-date results, the earlier taken off the later. */
function periodShare(cum: MonthlyResult, prev: MonthlyResult | null):
  MonthlyResult {
  if (prev === null) return cum;
  const before = new Map(prev.lines.map((l) => [l.element.code, l.amount]));
  const lines = cum.lines.map((l) => ({ ...l,
    amount: fils(l.amount - (before.get(l.element.code) ?? zero)) }));
  const earlier = prev.prorata.reduce((t, p) => t + p.amount, 0n);
  const prorata = cum.prorata.map((p, i) => i === 0
    ? { ...p, amount: fils(p.amount - earlier) } : p);
  return { lines, prorata: prorata.filter((p) => p.amount !== 0n) };
}

function monthlyLinesFor(input: MonthInput): MonthlyResult {
  const { defs, rows, facts } = input;
  const assigned = defs.filter((d) => isMonthlyElement(d) &&
    assignedWithin(rows, d.id, facts.from, facts.to));
  if (assigned.length === 0) return { lines: [], prorata: [] };
  const segments = monthSegments(defs, rows, facts, factVariables(facts),
    input.maxLength);
  const out: MonthlyResult = { lines: [], prorata: [] };
  for (const group of prorationGroups(assigned)) {
    const r = prorateGroup(group, segments, facts);
    out.lines.push(...r.lines);
    const first = group[0]!;
    if (r.prorata !== null && first.kind === "EARNING" &&
      !first.employerCost) out.prorata.push(r.prorata);
  }
  return out;
}

function monthlyLines(input: MonthInput): MonthlyResult {
  if (input.reconcile === undefined) return monthlyLinesFor(input);
  const { cumulative, previous } = input.reconcile;
  return periodShare(monthlyLinesFor({ ...input, facts: cumulative }),
    previous === null ? null
      : monthlyLinesFor({ ...input, facts: previous }));
}

function recurringQuantityLines(input: MonthInput): ElementLine[] {
  const { defs, rows, facts } = input;
  return defs.filter((d) => d.recurrence === "RECURRING" &&
    isQuantityElement(d) && assignedWithin(rows, d.id, facts.from, facts.to))
    .flatMap((d) => quantityLine(d, rows, facts) ?? []);
}

function oneOffLines(input: MonthInput, monthly: Map<string, Fils>):
  ElementLine[] {
  const byId = new Map(input.defs.map((d) => [d.id, d]));
  return input.oneOffs.map((entry) => {
    const def = byId.get(entry.elementId);
    if (def === undefined) {
      throw new EngineError("ONE_OFF_ELEMENT_MISSING",
        "ONE_OFF_ELEMENT_MISSING", { entryId: entry.entryId });
    }
    return oneOffLine(def, entry, input.facts, monthly, input.maxLength);
  });
}

/** The month's elements of one employee, earnings and deductions
 * apart, in the master's order. */
export function computeMonth(input: MonthInput): MonthResult {
  const monthly = monthlyLines(input);
  const amounts = new Map(monthly.lines.map(
    (l) => [l.element.code, l.monthlyAmount ?? zero]));
  const all = [...monthly.lines, ...recurringQuantityLines(input),
    ...oneOffLines(input, amounts)].filter(kept);
  all.sort((a, b) => a.element.sortOrder - b.element.sortOrder ||
    a.element.code.localeCompare(b.element.code));
  const own = all.filter((l) => !l.element.employerCost);
  return {
    earnings: own.filter((l) => l.element.kind === "EARNING"),
    deductions: own.filter((l) => l.element.kind === "DEDUCTION"),
    employerCosts: all.filter((l) => l.element.employerCost),
    prorata: monthly.prorata,
  };
}
