import { IMPORT_LIMITS } from "@payroll/contract";
import { ApiError } from "../http/errors";

export interface GridRow {
  /** The file's 1-based record number (the header has its own). */
  rowNumber: number;
  cells: string[];
}

export interface Grid {
  headers: string[];
  rows: GridRow[];
}

const blank = (cells: string[]) => cells.every((c) => c === "");

function checkRow(cells: string[], rowNumber: number): void {
  if (cells.length > IMPORT_LIMITS.maxColumns) {
    throw new ApiError("IMPORT_TOO_MANY_COLUMNS",
      `A row has more than ${IMPORT_LIMITS.maxColumns} columns.`);
  }
  const long = cells.findIndex((c) => c.length > IMPORT_LIMITS.maxCell);
  if (long >= 0) {
    throw new ApiError("IMPORT_CELL_TOO_LONG",
      `A cell is longer than ${IMPORT_LIMITS.maxCell} characters.`,
      { row: String(rowNumber), column: String(long + 1) });
  }
}

/**
 * Pure: trims cells; the first row with a non-empty cell is the
 * header; empty rows are dropped but keep their numbers; enforces
 * IMPORT_LIMITS (product defaults); no data row is IMPORT_EMPTY.
 */
export function toGrid(raw: string[][]): Grid {
  let headers: string[] | null = null;
  const rows: GridRow[] = [];
  for (const [i, r] of raw.entries()) {
    const cells = r.map((c) => c.trim());
    if (blank(cells)) continue;
    checkRow(cells, i + 1);
    if (headers === null) {
      headers = cells;
      continue;
    }
    rows.push({ rowNumber: i + 1, cells });
    if (rows.length > IMPORT_LIMITS.maxRows) {
      throw new ApiError("IMPORT_TOO_MANY_ROWS",
        `The file has more than ${IMPORT_LIMITS.maxRows} rows.`);
    }
  }
  if (headers === null || rows.length === 0) {
    throw new ApiError("IMPORT_EMPTY", "The file has no data rows.");
  }
  return { headers, rows };
}
