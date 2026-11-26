import type { ImportFinding } from "@payroll/contract";

/** A leading `=`, `+`, `-`, `@`, tab or CR gets a `'` (formula guard). */
export function guardCell(v: string): string {
  return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
}

/** One CSV field: guarded, quoted when it holds `,`, `"` or a newline. */
export function csvField(v: string): string {
  const g = guardCell(v);
  return /[",\r\n]/.test(g) ? `"${g.replace(/"/g, "\"\"")}"` : g;
}

export const csvLine = (cells: string[]) => cells.map(csvField).join(",");

/** Pure: every finding as CSV, header first. */
export function findingsCsv(f: ImportFinding[]): string {
  const lines = [csvLine(["row", "column", "field", "code", "severity",
    "message"])];
  for (const x of f) {
    lines.push(csvLine([String(x.row), x.column === null ? ""
      : String(x.column), x.field ?? "", x.code, x.severity, x.message]));
  }
  return `${lines.join("\r\n")}\r\n`;
}
