import { EngineError } from "../errors";
import { fils, type Fils } from "../money";
import type { RowProblem } from "./fields";
import type { ImportRules } from "./rules";

/** Cross-row and business checks shared by import types. Pure. */

/**
 * A tax registration number: digits only (spaces and dashes removed),
 * as many as the rule pack says. With no length supplied the check
 * refuses to run rather than guess.
 */
export function normalizeTaxNumber(text: string,
  rules: ImportRules): string | null {
  if (rules.taxNumberDigits === null) {
    throw new EngineError("IMPORT_TAX_DIGITS_UNSET",
      "the tax number length has no value; supply one to run this check");
  }
  const digits = text.replace(/[\s-]/g, "");
  return digits.length === rules.taxNumberDigits && /^\d+$/.test(digits)
    ? digits : null;
}

/** ISO 13616 mod-97 over the rearranged IBAN. */
function mod97(iban: string): number {
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const char of rearranged) {
    const digits = /\d/.test(char) ? char : String(char.charCodeAt(0) - 55);
    for (const digit of digits) {
      remainder = (remainder * 10 + Number(digit)) % 97;
    }
  }
  return remainder;
}

/** An IBAN as upper case without spaces, or null if shape or check fail. */
export function normalizeIban(text: string,
  rules: ImportRules): string | null {
  const iban = text.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return null;
  if (iban.startsWith("AE") && iban.length !== rules.ibanLengthAE) {
    return null;
  }
  return mod97(iban) === 1 ? iban : null;
}

/**
 * Reports every row whose key appeared earlier, with the first row.
 * `hideKey` leaves the value out of the finding (bank details).
 */
export function duplicateProblems<T>(
  rows: ReadonlyArray<{ rowNo: number; data: T }>,
  keyOf: (data: T) => string | null,
  column: string,
  hideKey = false,
): RowProblem[] {
  const firstSeen = new Map<string, number>();
  const problems: RowProblem[] = [];
  for (const row of rows) {
    const key = keyOf(row.data);
    if (key === null || key === "") continue;
    const normal = key.toUpperCase();
    const first = firstSeen.get(normal);
    if (first === undefined) {
      firstSeen.set(normal, row.rowNo);
      continue;
    }
    problems.push(hideKey
      ? { row: row.rowNo, column, code: "IMPORT_DUPLICATE_HIDDEN",
        params: { column, first: String(first) } }
      : { row: row.rowNo, column, code: "IMPORT_DUPLICATE",
        params: { column, key, first: String(first) } });
  }
  return problems;
}

/**
 * Decimal text to fils, half away from zero at the third decimal, so
 * 1250000.505 is 125,000,051 fils. Null for text that is not a plain
 * decimal; empty text is zero.
 */
export function parseFilsText(amount: string | null | undefined):
  Fils | null {
  if (amount === null || amount === undefined || amount.trim() === "") {
    return fils(0n);
  }
  const m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(amount.trim());
  if (m === null) return null;
  const [, sign = "", whole = "", fraction = ""] = m;
  const padded = fraction.padEnd(3, "0");
  let value = BigInt(whole || "0") * 100n + BigInt(padded.slice(0, 2));
  if (Number(padded[2]) >= 5) value += 1n;
  return fils(sign === "-" && value !== 0n ? -value : value);
}

export interface BalanceCheck {
  debit: Fils;
  credit: Fils;
  difference: Fils;
  balanced: boolean;
}

/** Totals debit/credit lines and says whether they balance. */
export function balanceOf(
  lines: ReadonlyArray<{ debit: Fils; credit: Fils }>,
): BalanceCheck {
  let debit = 0n;
  let credit = 0n;
  for (const l of lines) {
    debit += l.debit;
    credit += l.credit;
  }
  return { debit: fils(debit), credit: fils(credit),
    difference: fils(debit - credit), balanced: debit === credit };
}

/** A debit/credit pair needs exactly one side filled in. */
export function debitCreditProblem(debit: Fils, credit: Fils):
  string | null {
  if (debit !== 0n && credit !== 0n) return "IMPORT_DEBIT_AND_CREDIT";
  if (debit === 0n && credit === 0n) return "IMPORT_NO_DEBIT_OR_CREDIT";
  return null;
}

/** Fils as 1,234.50 for messages (no currency word). */
export function formatFilsPlain(amount: Fils): string {
  const sign = amount < 0n ? "-" : "";
  const abs = amount < 0n ? -amount : amount;
  const whole = (abs / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}${whole}.${String(abs % 100n).padStart(2, "0")}`;
}
