import { EngineError } from "../errors";

/**
 * A pasted or imported table, read the RFC 4180 way: commas between
 * cells, double quotes around a cell that holds a comma, a quote or a
 * line break ("" is one quote inside), CRLF or LF between rows, and a
 * leading byte order mark ignored. A tab-separated paste (copied from
 * a spreadsheet) is read too: when the first line has a tab and no
 * comma, tabs separate the cells. Pure: text in, rows out.
 */
export function readCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const first = src.split(/\r?\n/, 1)[0] ?? "";
  const sep = first.includes("\t") && !first.includes(",") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c !== "\"") cell += c;
      else if (src[i + 1] === "\"") { cell += "\""; i++; }
      else quoted = false;
      continue;
    }
    if (c === "\"" && cell === "") quoted = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (quoted) {
    throw new EngineError("CSV_OPEN_QUOTE",
      "a quoted cell is not closed before the end of the text", {});
  }
  if (cell !== "" || row.length > 0) { row.push(cell); rows.push(row); }
  return rows;
}

/** A header word in one form: lower case, spaces and dashes as "_". */
export function headerKey(word: string): string {
  return word.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

export interface CsvTable {
  /** Each data row by column key, with its line in the text (1 is
   * the header). Rows with every cell blank are left out. */
  rows: { line: number; cells: Record<string, string> }[];
  /** Required columns the header does not have. */
  missing: string[];
}

/**
 * The text as rows keyed by the header. `columns` lists the keys the
 * caller reads; a header word is matched by `headerKey`, so "Employee
 * ID" and "employee_id" are the same column. Extra columns are ignored.
 * Cells are trimmed.
 */
export function readTable(text: string, required: readonly string[],
  optional: readonly string[] = []): CsvTable {
  const all = readCsv(text);
  const head = (all[0] ?? []).map(headerKey);
  const missing = required.filter((k) => !head.includes(k));
  const keys = [...required, ...optional];
  const rows: CsvTable["rows"] = [];
  all.slice(1).forEach((r, i) => {
    if (r.every((c) => c.trim() === "")) return;
    const cells: Record<string, string> = {};
    for (const k of keys) {
      const at = head.indexOf(k);
      cells[k] = at < 0 ? "" : (r[at] ?? "").trim();
    }
    rows.push({ line: i + 2, cells });
  });
  return { rows, missing };
}
