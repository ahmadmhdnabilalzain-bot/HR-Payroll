/**
 * Pure CSV writer (RFC 4180, CRLF, UTF-8 with a BOM so Excel reads
 * Arabic). A cell that starts with tab or CR, or whose first non-space
 * character is `=`, `+`, `-`, `@` or their full-width forms, gets a
 * leading `'`, so a spreadsheet shows it as text, never a formula. A
 * cell with `;` is quoted too, for locales whose list separator is a
 * semicolon. Plan 11: `null` is an empty cell, and a signed amount
 * such as "-12.00" (exactly `SignedMoney`) is left as a number.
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

const row = (cells: (string | null)[]) => `${cells.map(cell).join(",")}\r\n`;

/** `statement`, when given, is the first line as one quoted cell. */
export function toCsv(statement: string | null, header: string[],
  rows: (string | null)[][]): string {
  const first = statement === null ? ""
    : `"${statement.replace(/"/g, '""')}"\r\n`;
  return BOM + first + row(header) + rows.map(row).join("");
}
