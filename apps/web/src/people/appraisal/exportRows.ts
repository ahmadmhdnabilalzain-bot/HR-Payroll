import { toCsv, type Cell, cellText } from "../../lib/csv";
import { downloadText } from "../../lib/download";
import { demoMark } from "../../tenant/demoMark";

/**
 * The seam for CSV and Excel files of a report's rows. CSV is the
 * shared writer (formula-safe, BOM). Excel: when lib/xlsx.ts lands,
 * register its writer with `registerXlsx` (one line in this file's
 * caller) and the real .xlsx replaces the interim one below, which is
 * a SpreadsheetML workbook that Excel opens (named .xls).
 */
export type ExportFormat = "csv" | "excel";

type XlsxWriter = (rows: readonly (readonly Cell[])[], sheet: string) =>
  { name: string; blob: Blob };

/** Hands over a binary file (a real .xlsx) made in the browser. */
function saveBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let xlsx: XlsxWriter | null = null;

/** Swap in the real .xlsx writer. */
export function registerXlsx(w: XlsxWriter | null): void {
  xlsx = w;
}

const esc = (t: string): string => t.replace(/&/g, "&amp;")
  .replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The interim Excel file: one sheet, numbers kept as numbers. */
export function spreadsheetXml(rows: readonly (readonly Cell[])[],
  sheet: string): string {
  const cell = (c: Cell): string => {
    if (typeof c === "number") {
      return `<Cell><Data ss:Type="Number">${String(c)}</Data></Cell>`;
    }
    const text = typeof c === "string" ? c
      : cellText(c).replace(/^"|"$/g, "");
    return `<Cell><Data ss:Type="String">${esc(text)}</Data></Cell>`;
  };
  const mark = demoMark();
  const all = mark === null ? rows : [[mark], ...rows];
  const body = all.map((r) => `<Row>${r.map(cell).join("")}</Row>`)
    .join("");
  return '<?xml version="1.0"?>' +
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ' +
    'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
    `<Worksheet ss:Name="${esc(sheet.slice(0, 30))}"><Table>${body}` +
    "</Table></Worksheet></Workbook>";
}

/** Hand the viewer the rows as a file. Nothing leaves the browser. */
export function downloadRows(name: string,
  rows: readonly (readonly Cell[])[], format: ExportFormat): void {
  if (format === "csv") {
    downloadText(`${name}.csv`, toCsv(rows), "text/csv;charset=utf-8");
    return;
  }
  if (xlsx !== null) {
    const f = xlsx(rows, name);
    saveBlob(f.name, f.blob);
    return;
  }
  downloadText(`${name}.xls`, spreadsheetXml(rows, name),
    "application/vnd.ms-excel");
}
