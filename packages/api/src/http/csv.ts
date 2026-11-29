/**
 * Pure CSV writer (RFC 4180, CRLF, UTF-8 with a BOM so Excel reads
 * Arabic). A cell that starts with tab or CR, or whose first non-space
 * character is `=`, `+`, `-`, `@` or their full-width forms, gets a
 * leading `'`, so a spreadsheet shows it as text, never a formula. The
 * one exception is a plain negative amount (a minus sign, digits, an
 * optional thousands grouping and decimals, nothing else): it cannot be
 * a formula, and a finance sheet must keep it a number. `+` is never
 * exempt. A
 * cell with `;` is quoted too, for locales whose list separator is a
 * semicolon.
 */
const FORMULA = /^(?:[\t\r]| *[=+\-@\uff1d\uff0b\uff0d\uff20])/;
const NEGATIVE_AMOUNT = /^-(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/;
const NEEDS_QUOTES = /[",;\r\n]/;
const BOM = "﻿";

function cell(value: string): string {
  const guard = FORMULA.test(value) && !NEGATIVE_AMOUNT.test(value);
  const safe = guard ? `'${value}` : value;
  return NEEDS_QUOTES.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const row = (cells: string[]) => `${cells.map(cell).join(",")}\r\n`;

/** `statement`, when given, is the first line as one quoted cell. */
export function toCsv(statement: string | null, header: string[],
  rows: string[][]): string {
  const first = statement === null ? ""
    : `"${statement.replace(/"/g, '""')}"\r\n`;
  return BOM + first + row(header) + rows.map(row).join("");
}
