import { EngineError } from "../errors";
import { fils, mulDiv, type Fils } from "../money";

/**
 * Pure rules of an Other payment (LEDGER 24ba). No clock, database or
 * randomness.
 *
 * Foreign currency: the original amount, in minor units (hundredths),
 * times the rate (AED per one unit, up to eight decimals), rounded
 * half up ONCE into fils. Nothing is converted twice, so a payment in
 * another currency is never off by a rounding step.
 */
const RATE = /^(\d{1,6})(?:\.(\d{1,8}))?$/;
const SCALE = 8;

export function convertToFils(originalMinor: bigint, rate: string): Fils {
  const m = RATE.exec(rate);
  if (m === null) {
    throw new EngineError("BAD_RATE", "Not a valid rate");
  }
  const scaled = BigInt(m[1]! + (m[2] ?? "").padEnd(SCALE, "0"));
  if (scaled === 0n) {
    throw new EngineError("BAD_RATE", "A rate is above zero");
  }
  if (originalMinor <= 0n) {
    throw new EngineError("INVALID_AMOUNT", "An amount is above zero");
  }
  const out = mulDiv(fils(originalMinor), scaled, 10n ** BigInt(SCALE),
    "HALF_UP");
  if (out === 0n) {
    throw new EngineError("INVALID_AMOUNT",
      "The amount is below one fils in the company currency");
  }
  return out;
}

/** What the statement line says. */
export interface StatementLine {
  reference: string;
  amount: Fils;
  direction: "debit" | "credit";
}

export type StatementWhy = "direction" | "amount" | "reference";

const norm = (s: string): string => s.trim().replace(/\s+/g, " ")
  .toUpperCase();

/**
 * A statement line matches a payment when the money left the account
 * (a debit), the fils are equal, and the line carries the institution's
 * reference the payment was recorded with. All three; no guess.
 */
export function matchStatement(payment: { amount: Fils; reference: string },
  line: StatementLine): StatementWhy | null {
  if (line.direction !== "debit") return "direction";
  if (line.amount !== payment.amount) return "amount";
  return norm(line.reference) === norm(payment.reference) ? null
    : "reference";
}
