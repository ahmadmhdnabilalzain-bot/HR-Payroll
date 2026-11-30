import { fils, mulDiv, type Fils } from "../money";
import { evaluateFormula } from "./formula";
import {
  factVariables, inPeriod, rowOn,
} from "./amounts";
import { fromFils, fromHundredths, toFils } from "./fixed";
import type {
  AssignmentRow, ElementDef, ElementLine, MonthFacts, OneOffRow,
} from "./types";

/**
 * Days-or-hours elements and one-off entries. A days element pays the
 * rate in force on each paid day; an hours element pays the rate in
 * force on each worked day times that day's hours; an `ENTERED`
 * quantity is read from the assignment row. Rounded once per line,
 * half up.
 */
const zero = fils(0n);

interface Tally { rate: Fils | null; quantity: bigint; amountX100: bigint }

function attendanceTally(def: ElementDef, rows: readonly AssignmentRow[],
  facts: MonthFacts): Tally {
  const hours = def.calc === "HOURS_RATE";
  const source = def.quantitySource ?? (hours ? "HOURS_WORKED" : "PAID_DAYS");
  const tally: Tally = { rate: null, quantity: 0n, amountX100: 0n };
  for (const day of facts.attendance) {
    const counts = source === "PAID_DAYS" ? day.paid : day.worked;
    if (!counts || !inPeriod(day.date, facts)) continue;
    const row = rowOn(rows, def.id, day.date);
    if (row === null) continue;
    const qty = hours ? day.hoursX100 : 100n;
    tally.rate = row.amount;
    tally.quantity += qty;
    tally.amountX100 += row.amount * qty;
  }
  return tally;
}

/** The line of a recurring days-or-hours element, or null. */
export function quantityLine(def: ElementDef,
  rows: readonly AssignmentRow[], facts: MonthFacts): ElementLine | null {
  if (def.quantitySource === "ENTERED") {
    const row = rowOn(rows, def.id, facts.to);
    if (row === null || row.quantity === null) return null;
    return { element: def, amount: mulDiv(row.amount, row.quantity, 100n,
      "HALF_UP"), monthlyAmount: null, quantityX100: row.quantity,
    rate: row.amount };
  }
  const t = attendanceTally(def, rows, facts);
  if (t.rate === null) return null;
  return { element: def, amount: mulDiv(fils(t.amountX100), 1n, 100n,
    "HALF_UP"), monthlyAmount: null, quantityX100: t.quantity,
  rate: t.rate };
}

function oneOffAmount(def: ElementDef, entry: OneOffRow,
  facts: MonthFacts, monthly: ReadonlyMap<string, Fils>,
  maxLength: number): Fils {
  if (def.calc === "PERCENT") {
    const base = def.baseCodes.reduce(
      (t, c) => t + (monthly.get(c) ?? zero), 0n);
    return mulDiv(fils(base), def.percentBps ?? 0n, 10000n, "HALF_UP");
  }
  if (def.calc === "FORMULA") {
    const vars = factVariables(facts);
    for (const [code, v] of monthly) vars.set(code, fromFils(v));
    vars.set("RATE", fromFils(entry.amount));
    vars.set("QUANTITY", fromHundredths(entry.quantity ?? 0n));
    return toFils(evaluateFormula(def.formula ?? "0", vars, maxLength));
  }
  if (def.calc === "DAYS_RATE" || def.calc === "HOURS_RATE") {
    return mulDiv(entry.amount, entry.quantity ?? 0n, 100n, "HALF_UP");
  }
  return entry.amount;
}

/** A one-off entry as a line: the amount entered, or worked out for a
 * percentage, formula or quantity element. */
export function oneOffLine(def: ElementDef, entry: OneOffRow,
  facts: MonthFacts, monthly: ReadonlyMap<string, Fils>,
  maxLength: number): ElementLine {
  return { element: def,
    amount: oneOffAmount(def, entry, facts, monthly, maxLength),
    monthlyAmount: null, quantityX100: entry.quantity,
    rate: entry.quantity === null ? null : entry.amount };
}
