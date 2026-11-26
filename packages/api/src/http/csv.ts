/**
 * CSV writer (Plan 6 signature, Plan 11 additions): RFC 4180, CRLF,
 * UTF-8 with a BOM; cells with `,`, `"`, CR or LF are quoted; cells
 * starting with `=`, `+`, `-`, `@`, tab or CR get a leading `'` so a
 * spreadsheet never runs them, except a signed amount ("-12.00");
 * `null` is an empty cell.
 */
const SIGNED_MONEY = /^-?\d{1,9}\.\d{2}$/;
const FORMULA_START = /^[=+\-@\t\r]/;

export function csvCell(v: string | null): string {
  if (v === null) return "";
  const safe = FORMULA_START.test(v) && !SIGNED_MONEY.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, "\"\"")}"` : safe;
}

const line = (cells: (string | null)[]) =>
  `${cells.map(csvCell).join(",")}\r\n`;

/** Statement lines (one cell each), then the header and the rows. */
export function toCsvLines(statements: readonly string[], header: string[],
  rows: (string | null)[][]): string {
  return "﻿" + statements.map((s) => line([s])).join("") +
    line(header) + rows.map(line).join("");
}

export function toCsv(statement: string | null, header: string[],
  rows: (string | null)[][]): string {
  return toCsvLines(statement === null ? [] : [statement], header, rows);
}
