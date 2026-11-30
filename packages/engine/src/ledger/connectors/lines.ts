import type { ExportJournal, ExportLine } from "../export";
import type { LineFact } from "./types";
import { filsOf } from "./table";

/** One fact per journal line, in order; `ji` and `li` count from 0. */
export function perLine(journals: readonly ExportJournal[],
  fn: (j: ExportJournal, l: ExportLine, ji: number, li: number) => LineFact)
  : LineFact[] {
  const out: LineFact[] = [];
  journals.forEach((j, ji) => j.lines.forEach((l, li) =>
    out.push(fn(j, l, ji, li))));
  return out;
}

/** Debit and credit read from two amount columns of a written row. */
export function twoColumns(row: readonly string[], d: number, c: number)
  : { debit: bigint; credit: bigint } | null {
  const debit = filsOf(row[d] ?? "");
  const credit = filsOf(row[c] ?? "");
  return debit === null || credit === null || debit < 0n || credit < 0n
    ? null : { debit, credit };
}
