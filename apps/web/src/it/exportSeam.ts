import { toCsv, type Cell } from "../lib/csv";
import { downloadText } from "../lib/download";

/**
 * The one place the IT report writes a table to a file. Today it is a
 * CSV (an Excel-ready file with a byte order mark). When the shared
 * `ui/DownloadData.tsx` and `lib/xlsx.ts` land, swap this body for a
 * call to them; nothing else in `src/it/` changes.
 */
export function exportTable(name: string, rows: Cell[][]): void {
  downloadText(`${name}.csv`, toCsv(rows), "text/csv;charset=utf-8");
}
