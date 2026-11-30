import type { Sheet } from "../lib/xlsx";
import { reportSheet } from "../lib/exportData";
import type { Table } from "./rows";

/** A report table as the sheet a download is made from. */
export const rowsToSheet = (title: string, t: Table): Sheet =>
  reportSheet({ title, columns: t.columns, rows: t.rows,
    money: t.money });
