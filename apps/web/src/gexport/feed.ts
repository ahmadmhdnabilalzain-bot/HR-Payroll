import {
  buildExport,
  buildTrialBalance,
  decimalOf,
  journalsInRange,
  writeCsv,
  type ExportJournal,
  type ExportLayout,
  type ExportTable,
  type ClientMap,
  type ExportFailure,
  type Fils,
} from "@payroll/engine";
import { sha256Bytes } from "@payroll/tenant";
import { toXlsx, XLSX_TYPE, type Sheet } from "../lib/xlsx";
import { demoMark } from "../tenant/demoMark";
import { accountOf, factsOf, type Mode } from "../ledger/accounts";
import { sumsOf, type Journal, type Ledger } from "../ledger/derive";
import { say as ledgerSay, WORDS, type WordKey } from "../ledger/words";
import type { ExportFormat } from "./model";

/** The file's words are English whatever the screen's language: it goes
 * to the client's accountant, and the import guides are in English. */
function sourceLabel(j: Journal): string {
  const key = `source.${j.source}` as WordKey;
  return key in WORDS ? ledgerSay("en", key) : j.source;
}

const byNumber = (l: Ledger, id: string): string =>
  l.byId.get(id)?.number ?? id;

/**
 * The ledger's posted journals as the formatter takes them. A person's
 * name never goes in (a leaver's settlement carries it in its detail),
 * nor a reason someone typed: the memo of a manual journal is the memo
 * its preparer wrote for the books, and every other journal's memo is
 * its source in words.
 */
export function exportJournalsOf(l: Ledger): ExportJournal[] {
  return [...l.journals].sort((a, b) =>
    a.postingDate.localeCompare(b.postingDate) ||
    a.number.localeCompare(b.number)).map((j) => ({
    number: j.number, date: j.postingDate, source: sourceLabel(j),
    memo: j.origin === "manual" ? j.memo : "",
    reference: j.reverses !== null
      ? `Reverses ${byNumber(l, j.reverses)}`
      : j.ruleId === null ? j.origin
        : `${j.ruleId}${j.ruleVersion === null ? ""
          : ` v${j.ruleVersion}`}`,
    lines: j.lines.map((x) => ({ account: x.account,
      name: accountOf(x.account)?.name ?? x.account,
      debit: x.debit, credit: x.credit })) }));
}

/** The journals of a date range, from the web ledger. */
export const journalsFor = (l: Ledger, from: string | null,
  to: string | null): Journal[] => journalsInRange(
  l.journals.map((j) => ({ ...j, date: j.postingDate })), from, to);

export interface FileRequest {
  layout: ExportLayout;
  from: string;
  to: string;
  format: ExportFormat;
  bom: boolean;
  checksum: boolean;
}

export interface MadeFile {
  name: string;
  type: string;
  /** The exact bytes handed over. */
  bytes: Uint8Array;
  hash: string;
  journals: number;
  records: number;
  debit: bigint;
  credit: bigint;
  /** The trial balance of the same journals: it must equal the file. */
  tiesToTrial: boolean;
}

export type FileResult =
  | { ok: true; file: MadeFile; table: ExportTable }
  | { ok: false; why: ExportFailure | { ok: false;
    code: "EXPORT_CSV_ONLY" } };

/** "journals-2026-10-generic.csv", or from and to when not one month. */
export function fileNameOf(r: FileRequest): string {
  const month = r.from.slice(0, 7) === r.to.slice(0, 7) &&
    r.from.slice(8) === "01" ? r.from.slice(0, 7) : null;
  const span = month ?? `${r.from}-to-${r.to}`;
  return `journals-${span}-${r.layout}.${r.format}`;
}

const cellOf = (c: ExportTable["rows"][number][number]):
  Sheet["rows"][number][number] => typeof c === "object"
  // A signed amount in fils: the sheet reads it as a number, negative
  // included (the Xero credit), exactly as the CSV does.
  ? { fils: c.fils as Fils } : c;

function sheetOf(t: ExportTable): Sheet {
  const lead = t.lead[0];
  const sub = lead === undefined ? undefined : lead.map((c) =>
    typeof c === "object" ? decimalOf(c.fils) : String(c))
    .join(" ");
  return { name: "Journals", title: "Journal export",
    ...(sub === undefined ? {} : { subtitle: sub }),
    header: t.header, rows: t.rows.map((r) => r.map(cellOf)) };
}

/**
 * Makes the file for a request, from the ledger and the mapping. It
 * writes nothing anywhere: the caller hands the bytes to the person and
 * records the export. An import-ready file carries no demo line (it
 * would be a bad data row in the target system) and no checksum row.
 */
export function makeFile(l: Ledger, mode: Mode, map: ClientMap,
  r: FileRequest): FileResult {
  const ready = r.layout === "xero" || r.layout === "qbo";
  if (ready && r.format === "xlsx") {
    return { ok: false, why: { ok: false, code: "EXPORT_CSV_ONLY" } };
  }
  const set = exportJournalsOf(l).filter((j) => j.date >= r.from &&
    j.date <= r.to);
  const built = buildExport({ layout: r.layout, journals: set, map,
    checksum: r.checksum });
  if (!built.ok) return { ok: false, why: built };
  const bytes = r.format === "csv"
    ? new TextEncoder().encode(writeCsv(built.table, { bom: r.bom,
      mark: ready ? null : demoMark() }))
    : toXlsx([sheetOf(built.table)]);
  const trial = buildTrialBalance(factsOf(mode), sumsOf(journalsFor(l,
    r.from, r.to)), true).totals;
  return { ok: true, table: built.table, file: {
    name: fileNameOf(r), type: r.format === "csv"
      ? "text/csv;charset=utf-8" : XLSX_TYPE, bytes,
    hash: sha256Bytes(bytes), journals: built.totals.journals,
    records: built.totals.records, debit: built.totals.debit,
    credit: built.totals.credit,
    tiesToTrial: (trial.debit ?? 0n) === built.totals.debit &&
      (trial.credit ?? 0n) === built.totals.credit } };
}
