/**
 * Pure CSV writer (RFC 4180, CRLF, UTF-8 with a BOM so Excel reads
 * Arabic). A cell that starts with tab or CR, or whose first non-space
 * character is `=`, `+`, `-`, `@` or their full-width forms, gets a
 * leading `'`, so a spreadsheet shows it as text, never a formula. A
 * cell with `;` is quoted too, for locales whose list separator is a
 * semicolon. Plan 11 additions: `null` is an empty cell, and a signed
 * amount ("-12.00") gets no `'`.
 */
const FORMULA = /^(?:[\t\r]| *[=+\-@＝＋－＠])/;
const SIGNED_MONEY = /^-?\d{1,9}\.\d{2}$/;
const NEEDS_QUOTES = /[",;\r\n]/;
const BOM = "﻿";

function cell(value: string | null): string {
  if (value === null) return "";
  const guard = FORMULA.test(value) && !SIGNED_MONEY.test(value);
  const safe = guard ? `'${value}` : value;
  return NEEDS_QUOTES.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const row = (cells: (string | null)[]) =>
  `${cells.map(cell).join(",")}\r\n`;

const statementLine = (s: string) => `"${s.replace(/"/g, '""')}"\r\n`;

/** Statement lines (one quoted cell each), the header, the rows. */
export function toCsvLines(statements: readonly string[], header: string[],
  rows: (string | null)[][]): string {
  return BOM + statements.map(statementLine).join("") + row(header) +
    rows.map(row).join("");
}

/** `statement`, when given, is the first line as one quoted cell. */
export function toCsv(statement: string | null, header: string[],
  rows: (string | null)[][]): string {
  return toCsvLines(statement === null ? [] : [statement], header, rows);
}
