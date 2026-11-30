import { EngineError } from "../errors";
import { fils, mulDiv, type Fils } from "../money";

/**
 * Pay elements that are not paid every month in the same amount
 * (competitor gap 28): a recurring earning paid every quarter, half
 * year, year or two years; a unit-based earning (units times a rate);
 * basic pay derived from a gross figure by a configured split; and an
 * air-travel allowance (a ticket value every year or two, spread over
 * the months or paid in its month).
 *
 * Every amount and split here is the client's own configuration, not a
 * rule of law, so nothing is read from a rule pack. Rounding is the
 * engine convention (half up, once per line), and a spread or a split
 * puts the remainder on its last part, so the parts always add up to
 * the whole. Pure: no clock; the month is always passed in.
 */
export type ElementFrequency = "monthly" | "quarterly" | "half-yearly" |
  "yearly" | "biennial";

export const FREQUENCY_MONTHS: Readonly<Record<ElementFrequency, number>> =
  { monthly: 1, quarterly: 3, "half-yearly": 6, yearly: 12, biennial: 24 };

export type TicketEvery = "yearly" | "biennial";
export type TicketMode = "spread" | "in-month";

/** A month as "YYYY-MM". */
export type MonthKey = string;

export type ElementRule =
  | { kind: "recurring"; amount: Fils; frequency: ElementFrequency }
  | { kind: "unit"; rate: Fils; unit: string }
  | { kind: "air-ticket"; ticketValue: Fils; every: TicketEvery;
    mode: TicketMode }
  | { kind: "basic-from-gross"; gross: Fils; parts: SplitPart[] };

/** One part of a gross split; `bps` of 10000. The first is basic. */
export interface SplitPart { code: string; label: string; bps: number }

/** When an element applies: from `start` (its first due month), to
 * `end` inclusive, or open. */
export interface ElementSpan { start: MonthKey; end: MonthKey | null }

/** One line of the working, for the explain drawer. */
export interface ElementStep { text: string; amount: Fils | null }

export interface ElementLine { code: string; label: string;
  amount: Fils }

export interface ElementMonth {
  /** True when the element pays something in this month. */
  due: boolean;
  /** Why it is due or not, in plain English (screens translate by
   * `code`). */
  why: ElementWhy;
  /** The total paid in the month (0 when not due). */
  amount: Fils;
  /** basic-from-gross: the parts; otherwise one line or none. */
  lines: ElementLine[];
  steps: ElementStep[];
}

export type ElementWhy = "before-start" | "after-end" | "due" |
  "not-this-month" | "no-units" | "split";

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

function monthIndex(m: MonthKey, field: string): number {
  const hit = MONTH.exec(m);
  if (hit === null) {
    throw new EngineError("INVALID_ELEMENT",
      `${field} must be a month YYYY-MM`, { field, value: m });
  }
  return Number(hit[1]) * 12 + Number(hit[2]) - 1;
}

/** Whole months from `a` to `b` (negative when `b` is earlier). */
export function elementMonthsBetween(a: MonthKey, b: MonthKey): number {
  return monthIndex(b, "month") - monthIndex(a, "start");
}

const zero = fils(0n);

function positive(v: Fils, field: string): void {
  if (v <= 0n) {
    throw new EngineError("INVALID_ELEMENT", `${field} must be above 0`,
      { field, value: String(v) });
  }
}

/** Checks a rule; throws INVALID_ELEMENT naming the field. */
export function checkElement(rule: ElementRule, span: ElementSpan): void {
  monthIndex(span.start, "start");
  if (span.end !== null && elementMonthsBetween(span.start, span.end) < 0) {
    throw new EngineError("INVALID_ELEMENT", "end is before start",
      { field: "end", value: span.end });
  }
  switch (rule.kind) {
    case "recurring": return positive(rule.amount, "amount");
    case "unit": return positive(rule.rate, "rate");
    case "air-ticket": return positive(rule.ticketValue, "ticketValue");
    case "basic-from-gross": {
      positive(rule.gross, "gross");
      checkSplit(rule.parts);
      return;
    }
  }
}

function checkSplit(parts: readonly SplitPart[]): void {
  if (parts.length < 2) {
    throw new EngineError("INVALID_ELEMENT",
      "a split needs basic and at least one other part",
      { field: "parts", value: String(parts.length) });
  }
  let total = 0;
  for (const p of parts) {
    if (!Number.isInteger(p.bps) || p.bps <= 0) {
      throw new EngineError("INVALID_ELEMENT",
        "each part is a whole number of basis points above 0",
        { field: `parts.${p.code}`, value: String(p.bps) });
    }
    total += p.bps;
  }
  if (total !== 10000) {
    throw new EngineError("INVALID_ELEMENT",
      "the parts must add up to 100.00%",
      { field: "parts", value: String(total) });
  }
}

/**
 * Basic and the other parts from a gross figure: each part is
 * gross * bps / 10000, half up, and the last part takes what is left,
 * so the parts add up to the gross exactly.
 */
export function basicFromGross(gross: Fils,
  parts: readonly SplitPart[]): { lines: ElementLine[];
  steps: ElementStep[] } {
  positive(gross, "gross");
  checkSplit(parts);
  const lines: ElementLine[] = [];
  const steps: ElementStep[] = [{ text: "Gross to split", amount: gross }];
  let used = 0n;
  parts.forEach((p, i) => {
    const last = i === parts.length - 1;
    const amount = last ? fils(gross - used)
      : mulDiv(gross, BigInt(p.bps), 10000n, "HALF_UP");
    used += amount;
    lines.push({ code: p.code, label: p.label, amount });
    steps.push({ text: last
      ? `${p.label}: what is left of the gross (${pct(p.bps)})`
      : `${p.label}: gross x ${pct(p.bps)}, rounded half up`, amount });
  });
  return { lines, steps };
}

/** Basis points as a percentage with two decimals: 6000 is "60.00%". */
export function pct(bps: number): string {
  return `${Math.floor(bps / 100)}.${String(bps % 100).padStart(2, "0")}%`;
}

function spanWhy(span: ElementSpan, month: MonthKey): ElementWhy | null {
  if (elementMonthsBetween(span.start, month) < 0) return "before-start";
  if (span.end !== null && elementMonthsBetween(span.end, month) > 0) {
    return "after-end";
  }
  return null;
}

const none = (why: ElementWhy, steps: ElementStep[] = []): ElementMonth =>
  ({ due: false, why, amount: zero, lines: [], steps });

const one = (code: string, label: string, amount: Fils,
  steps: ElementStep[]): ElementMonth =>
  ({ due: true, why: "due", amount, lines: [{ code, label, amount }],
    steps });

/** Is a cycle of `n` months starting at `start` due in `month`? */
const onCycle = (start: MonthKey, month: MonthKey, n: number): boolean =>
  elementMonthsBetween(start, month) % n === 0;

/**
 * The spread instalment of a ticket: value / n, half up, and the last
 * month of each cycle takes what is left, so a cycle pays the value.
 */
function spread(value: Fils, n: number, place: number): Fils {
  const each = mulDiv(value, 1n, BigInt(n), "HALF_UP");
  return place === n - 1 ? fils(value - each * BigInt(n - 1)) : each;
}

/**
 * What one element pays in `month`. `unitsX100` is the units recorded
 * for the month in hundredths (150 is 1.5 units); only a unit element
 * reads it.
 */
export function elementForMonth(code: string, label: string,
  rule: ElementRule, span: ElementSpan, month: MonthKey,
  unitsX100 = 0): ElementMonth {
  checkElement(rule, span);
  const out = spanWhy(span, month);
  if (out !== null) return none(out);
  switch (rule.kind) {
    case "recurring": {
      const n = FREQUENCY_MONTHS[rule.frequency];
      if (!onCycle(span.start, month, n)) return none("not-this-month");
      return one(code, label, rule.amount, [{ text:
        `Paid every ${n} month(s) from ${span.start}`,
      amount: rule.amount }]);
    }
    case "unit": {
      if (!Number.isInteger(unitsX100) || unitsX100 < 0) {
        throw new EngineError("INVALID_ELEMENT",
          "units are a whole number of hundredths, 0 or more",
          { field: "unitsX100", value: String(unitsX100) });
      }
      if (unitsX100 === 0) return none("no-units");
      const amount = mulDiv(rule.rate, BigInt(unitsX100), 100n, "HALF_UP");
      return one(code, label, amount, [
        { text: `Rate per ${rule.unit}`, amount: rule.rate },
        { text: `Units: ${unitsX100 / 100}; rate x units, rounded half up`,
          amount }]);
    }
    case "air-ticket": {
      const n = FREQUENCY_MONTHS[rule.every];
      if (rule.mode === "in-month") {
        if (!onCycle(span.start, month, n)) return none("not-this-month");
        return one(code, label, rule.ticketValue, [{ text:
          `Ticket value, paid in full every ${n} months`,
        amount: rule.ticketValue }]);
      }
      const place = elementMonthsBetween(span.start, month) % n;
      const amount = spread(rule.ticketValue, n, place);
      return one(code, label, amount, [
        { text: `Ticket value every ${n} months`,
          amount: rule.ticketValue },
        { text: place === n - 1
          ? `Month ${n} of ${n}: what is left of the value`
          : `Month ${place + 1} of ${n}: value / ${n}, rounded half up`,
        amount }]);
    }
    case "basic-from-gross": {
      const r = basicFromGross(rule.gross, rule.parts);
      return { due: true, why: "split", amount: rule.gross,
        lines: r.lines, steps: r.steps };
    }
  }
}

/** The months in [from, to] in which the element pays, for a
 * schedule view. */
export function dueMonths(rule: ElementRule, span: ElementSpan,
  from: MonthKey, count: number): MonthKey[] {
  const base = monthIndex(from, "from");
  const out: MonthKey[] = [];
  for (let i = 0; i < count; i++) {
    const k = base + i;
    const m = `${Math.floor(k / 12)}-${String(k % 12 + 1).padStart(2, "0")}`;
    if (elementForMonth("x", "x", rule, span, m, 100).due) out.push(m);
  }
  return out;
}
