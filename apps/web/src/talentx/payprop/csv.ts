import { filsDecimal, rawCsv } from "../../lib/csv";
import { maskCsvColumns } from "../../ui/mask";
import { fils } from "@payroll/engine";
import { percentText } from "./model";
import type { Row } from "./source";

/** The columns that hold pay: blanked in the file while masked. */
export const AMOUNT_COLUMNS = ["Current basic", "Proposed basic",
  "Difference"] as const;

/**
 * The proposals of a cycle as CSV. While amounts are hidden (or the
 * viewer sees no pay) the amount columns read "masked".
 */
export function proposalCsv(rows: readonly Row[], masked: boolean): string {
  const head = ["Person", "Rating", "Current basic", "Proposed percent",
    "Proposed basic", "Difference", "Step"];
  const body = rows.map((r) => [r.who.name, String(r.who.rating),
    filsDecimal(fils(r.basic)), percentText(r.bp),
    filsDecimal(fils(r.newBasic)), filsDecimal(fils(r.increment)),
    r.status]);
  const csv = rawCsv([head, ...body]);
  return masked ? maskCsvColumns(csv, AMOUNT_COLUMNS) : csv;
}
