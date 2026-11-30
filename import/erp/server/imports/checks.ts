/**
 * Business checks used by several import types. Pure functions with unit tests.
 */
import type { RowProblem } from "./fields";

/** UAE tax registration numbers are 15 digits. Spaces and dashes are tolerated and removed. */
export function normalizeTrn(text: string): string | null {
  const digits = text.replace(/[\s-]/g, "");
  return /^\d{15}$/.test(digits) ? digits : null;
}

/** Validates an IBAN with the ISO 13616 mod-97 check; UAE IBANs are AE + 21 digits (23 characters). */
export function normalizeIban(text: string): string | null {
  const iban = text.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return null;
  if (iban.startsWith("AE") && iban.length !== 23) return null;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const char of rearranged) {
    const digits = /\d/.test(char) ? char : String(char.charCodeAt(0) - 55);
    for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97;
  }
  return remainder === 1 ? iban : null;
}

/** Reports every row whose key appears earlier in the file ("Customer code C-001 appears twice: rows 4 and 9"). */
export function duplicateProblems<T>(
  rows: ReadonlyArray<{ rowNo: number; data: T }>,
  keyOf: (data: T) => string | null,
  column: string,
): RowProblem[] {
  const firstSeen = new Map<string, number>();
  const problems: RowProblem[] = [];
  for (const row of rows) {
    const key = keyOf(row.data);
    if (!key) continue;
    const normal = key.toUpperCase();
    const first = firstSeen.get(normal);
    if (first === undefined) firstSeen.set(normal, row.rowNo);
    else problems.push({ row: row.rowNo, column, message: `${column} ${key} already appears on row ${first}. Each one may appear only once.` });
  }
  return problems;
}

/** Rounds to cents as an integer, so totals of decimal strings add up exactly. */
export function cents(amount: string | number | null | undefined): number {
  if (amount === null || amount === undefined || amount === "") return 0;
  // Worked on the decimal text, not as a float, so 1250000.505 rounds up as written (half away from zero).
  const text = typeof amount === "number" ? amount.toFixed(6) : amount.trim();
  const match = /^(-?)(\d*)(?:\.(\d*))?$/.exec(text);
  if (!match) return Math.round(Number(text) * 100);
  const [, sign, whole, fraction = ""] = match;
  const padded = fraction.padEnd(3, "0");
  let value = Number(whole || "0") * 100 + Number(padded.slice(0, 2));
  if (Number(padded[2]) >= 5) value += 1;
  return sign === "-" && value !== 0 ? -value : value;
}

export function fromCents(value: number): number {
  return value / 100;
}

export type BalanceCheck = { debit: number; credit: number; difference: number; balanced: boolean };

/** Totals a set of debit/credit lines (in cents) and says whether they balance. */
export function balanceOf(lines: ReadonlyArray<{ debit: number; credit: number }>): BalanceCheck {
  const debit = lines.reduce((total, line) => total + line.debit, 0);
  const credit = lines.reduce((total, line) => total + line.credit, 0);
  return { debit, credit, difference: debit - credit, balanced: debit === credit };
}

/** A debit/credit pair must have exactly one side filled in, and not both zero. */
export function debitCreditProblem(debit: number, credit: number): string | null {
  if (debit !== 0 && credit !== 0) return "Enter the amount as a debit or as a credit, not both.";
  if (debit === 0 && credit === 0) return "Enter a debit or a credit amount.";
  return null;
}

/** Formats cents as 1,234.50 for messages. */
export function money2(centsValue: number): string {
  const sign = centsValue < 0 ? "-" : "";
  const abs = Math.abs(centsValue);
  const whole = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}${whole}.${String(abs % 100).padStart(2, "0")}`;
}
