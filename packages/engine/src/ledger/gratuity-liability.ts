import { addDays, isValidIsoDate } from "../dates";
import { EngineError } from "../errors";
import { mulDiv, type Fils, type RoundingMode } from "../money";
import type { TraceLine } from "../trace-types";
import {
  provisionTargets,
  type AccrualFlag,
  type AccrualMethod,
  type AccrualPerson,
  type PersonTarget,
} from "./accrual";
import { accrualRules } from "./gratuity-accrual";

/**
 * The gratuity liability report (LEDGER 24da row 25), pure: for a date
 * or a range, each person's computed entitlement at the start (the day
 * before `from`) and at `to`, and the change. A single date is a range
 * of one day. Every figure is the engine's `calculateGratuity`, run as
 * if the person left on the day; it is a computed entitlement, never
 * "the legal liability".
 */
export interface LiabilityRow {
  ref: string;
  department: string | null;
  opening: bigint;
  closing: bigint;
  change: bigint;
  outcome: PersonTarget["outcome"];
}

export interface GratuityLiability {
  from: string;
  to: string;
  openingAsOf: string;
  method: AccrualMethod;
  rows: LiabilityRow[];
  opening: bigint;
  closing: bigint;
  change: bigint;
  flags: AccrualFlag[];
  trace: TraceLine[];
}

function checkRange(from: string, to: string): void {
  for (const [what, v] of [["from", from], ["to", to]] as const) {
    if (!isValidIsoDate(v)) {
      throw new EngineError("INVALID_DATE", `${what} is not a date`,
        { value: v, what });
    }
  }
  if (to < from) {
    throw new EngineError("INVALID_DATE", "The range ends before it starts",
      { from, to });
  }
}

const sum = (xs: readonly bigint[]): bigint =>
  xs.reduce((n, x) => n + x, 0n);

/** The report for a range (or one date when `from` equals `to`). */
export function gratuityLiability(people: readonly AccrualPerson[],
  from: string, to: string, method: AccrualMethod): GratuityLiability {
  checkRange(from, to);
  const openingAsOf = addDays(from, -1);
  const start = provisionTargets(people, openingAsOf, method);
  const end = provisionTargets(people, to, method);
  const open = new Map(start.people.map((p) => [p.ref, p.gratuity]));
  const rows = end.people.map((p): LiabilityRow => {
    const o = open.get(p.ref) ?? 0n;
    return { ref: p.ref, department: p.department, opening: o,
      closing: p.gratuity, change: p.gratuity - o, outcome: p.outcome };
  }).filter((r) => r.opening !== 0n || r.closing !== 0n ||
    (r.outcome !== "left" && r.outcome !== "not-started"));
  const opening = sum(rows.map((r) => r.opening));
  const closing = sum(rows.map((r) => r.closing));
  const rules = accrualRules(to);
  const trace: TraceLine[] = rows.map((r) => ({ id: `liability.${r.ref}`,
    label: `Gratuity liability for ${r.ref}`,
    formula: "calculateGratuity with last working day = the date, at " +
      "the start (day before from) and at to",
    inputs: { opening: String(r.opening), openingAsOf, to,
      outcome: r.outcome }, result: String(r.closing), rules }));
  trace.push({ id: "liability.total", label: "Gratuity liability, total",
    formula: "sum of each person's computed entitlement",
    inputs: { from, to, method, opening: String(opening),
      people: String(rows.length) },
    result: String(closing), rules });
  return { from, to, openingAsOf, method, rows, opening, closing,
    change: closing - opening, flags: end.flags, trace };
}

/**
 * A company's loan limit policy (LEDGER 24da row 30). Both parts are the
 * client's own policy, never a legal figure: a share of the person's
 * accrued gratuity, a fixed most, or both (the smaller wins). 0 turns a
 * part off. With neither part set the limit is not computed.
 */
export interface LoanLimitPolicy {
  /** Whole percent of the accrued gratuity; 0 is off. */
  pctOfGratuity: number;
  /** Fils; 0 is off. */
  maxAmount: bigint;
}

export type LoanLimitBasis = "gratuity" | "fixed" | "both" |
  "not-computed";

export interface LoanLimit {
  /** Fils, or null when not computed. */
  limit: bigint | null;
  basis: LoanLimitBasis;
  /** Why it is not computed, or the rule applied, in plain words. */
  reason: string;
  trace: TraceLine;
}

const ROUND: RoundingMode = "DOWN";

/** The most a person may ask for, from their accrued gratuity. */
export function loanLimitOf(accrued: bigint | null, p: LoanLimitPolicy)
  : LoanLimit {
  if (!Number.isInteger(p.pctOfGratuity) || p.pctOfGratuity < 0 ||
    p.pctOfGratuity > 100 || p.maxAmount < 0n) {
    throw new EngineError("INVALID_AMOUNT", "The loan policy is not valid",
      { pct: String(p.pctOfGratuity), max: String(p.maxAmount) });
  }
  const byPct = p.pctOfGratuity > 0 && accrued !== null && accrued > 0n
    ? mulDiv(accrued as Fils, BigInt(p.pctOfGratuity), 100n, ROUND)
    : null;
  const fixed = p.maxAmount > 0n ? p.maxAmount : null;
  const limit = byPct !== null && fixed !== null
    ? (byPct < fixed ? byPct : fixed) : byPct ?? fixed;
  const basis: LoanLimitBasis = limit === null ? "not-computed"
    : byPct !== null && fixed !== null ? "both"
      : byPct !== null ? "gratuity" : "fixed";
  const reason = limit !== null ? `limit by ${basis}`
    : p.pctOfGratuity > 0 ? "no accrued gratuity to take a share of"
      : "the company has set no loan limit";
  return { limit, basis, reason, trace: { id: "loan.limit",
    label: "Loan limit", formula: "min(pctOfGratuity% of accrued " +
      "gratuity rounded down, maxAmount); a part at 0 is off",
    inputs: { accrued: accrued === null ? "not computed" : String(accrued),
      pctOfGratuity: String(p.pctOfGratuity),
      maxAmount: String(p.maxAmount) },
    result: limit === null ? "not computed" : String(limit), rules: [] } };
}
