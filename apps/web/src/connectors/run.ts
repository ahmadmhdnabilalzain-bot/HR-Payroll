import {
  faultyParties,
  type ConnectorFailure,
  parseDelimited,
  partyTable,
  readParties,
  runJournalFile,
  sampleParties,
  targetOf,
  writeCsv,
  type ClientMap,
  type ConnectorId,
  type ExportJournal,
  type PartyKind,
} from "@payroll/engine";
import { sha256 } from "@payroll/tenant";
import {
  resolveAccount,
  type ConnEvent,
  type ConnStep,
  type LoggedProblem,
} from "./model";

/**
 * Two fictional journals for a demo run when the books hold none in the
 * dates. Real account codes, made-up amounts, a made-up number: they are
 * said to be a sample wherever they are shown, and never reach the books.
 */
export const SAMPLE_JOURNALS: readonly ExportJournal[] = [
  { number: "SMP-0001", date: "2026-10-15", source: "Sample journal",
    memo: "Sample pay accrual", reference: "sample:1", lines: [
      { account: "5010", name: "Salaries", debit: 1250000n, credit: 0n },
      { account: "5020", name: "Housing and transport", debit: 312550n,
        credit: 0n },
      { account: "2110", name: "Salaries payable", debit: 0n,
        credit: 1562550n }] },
  { number: "SMP-0002", date: "2026-10-31", source: "Sample journal",
    memo: "Sample supplier bill", reference: "sample:2", lines: [
      { account: "5430", name: "Training", debit: 87500n, credit: 0n },
      { account: "2010", name: "Trade payables", debit: 0n,
        credit: 87500n }] },
];

/** One line of the export, with the account as the file names it. */
export interface JournalLine {
  number: string;
  account: string;
  name: string;
  debit: bigint;
  credit: bigint;
}

export interface JournalRun {
  ok: true;
  file: string;
  /** The text as handed over. */
  text: string;
  hash: string;
  journals: number;
  records: number;
  debit: bigint;
  credit: bigint;
  sample: boolean;
  /** The journal lines of the file, in the books' order. */
  lines: JournalLine[];
  /** Debits of each journal, for the working. */
  perJournal: { number: string; debit: bigint }[];
  step: Extract<ConnStep, { kind: "run" }>;
}

/** "xero-journals-2026-10-01-to-2026-10-31.csv" */
export const journalFileName = (id: ConnectorId, from: string, to: string)
  : string => `${id}-journals-${from}-to-${to}.csv`;

const debitOf = (j: ExportJournal): bigint =>
  j.lines.reduce((a, l) => a + l.debit, 0n);

/** The sum of one side of some journal lines, in whole fils. */
const sideOf = (lines: readonly JournalLine[], side: "debit" | "credit")
  : bigint => lines.reduce((n, x) => n + x[side], 0n);

/**
 * The preview of one connector's journal file for the period: the books'
 * journals of the dates, or the fictional sample when there are none. The
 * file is written, read back, and its totals must equal the ledger's
 * journal lines to the fils; a refusal carries the code and nothing is
 * made. Pure: nothing is logged and nothing is sent. Sending is a
 * separate step.
 */
export function runJournals(id: ConnectorId,
  books: readonly ExportJournal[], from: string, to: string,
  log: readonly ConnEvent[], client: ClientMap)
  : JournalRun | ConnectorFailure {
  const sample = books.length === 0;
  const journals = sample ? SAMPLE_JOURNALS : books;
  const accountOf = (ours: string) =>
    resolveAccount(log, id, client, ours)?.account;
  const r = runJournalFile(id, journals, { currency: "AED", accountOf },
    true);
  if (!r.ok) return r;
  const lines: JournalLine[] = journals.flatMap((j) => j.lines.map((x) => {
    const acct = accountOf(x.account);
    return { number: j.number, account: acct?.code ?? x.account,
      name: acct?.name ?? x.name, debit: x.debit, credit: x.credit };
  }));
  // The ledger's own lines, summed again: the file must equal them.
  if (sideOf(lines, "debit") !== r.debit ||
    sideOf(lines, "credit") !== r.credit) return { ok: false,
    code: "CONN_NOT_TIED" };
  const file = journalFileName(id, from, to);
  const hash = sha256(r.text);
  return { ok: true, file, text: r.text, hash, journals: r.journals,
    records: r.records, debit: r.debit, credit: r.credit, sample, lines,
    perJournal: journals.map((j) => ({ number: j.number,
      debit: debitOf(j) })),
    step: { kind: "run", connector: id, what: "journal", file, hash,
      records: r.records, journalIds: journals.map((j) => j.number),
      debit: r.debit.toString(), credit: r.credit.toString(), sample,
      from, to, ok: true, problems: [] } };
}

export interface PartyRun {
  rows: number;
  problems: number;
  step: Extract<ConnStep, { kind: "run" }>;
}

/** Problems as the log keeps them: at most 50, none holding an amount. */
const keep = (p: readonly LoggedProblem[]): LoggedProblem[] =>
  p.slice(0, 50).map(({ row, code, column, text }) => ({ row, code,
    column, text }));

/** The sample file of a connector and kind, in its own layout. */
export function sampleFile(id: ConnectorId, kind: PartyKind,
  faulty: boolean): string {
  return writeCsv(partyTable(targetOf(id)[kind], faulty
    ? faultyParties(kind) : sampleParties(kind)), { bom: false });
}

/** The check of a pasted supplier or customer file. Nothing is kept. */
export function checkParties(id: ConnectorId, kind: PartyKind, text: string)
  : PartyRun {
  const r = readParties(targetOf(id)[kind], text);
  const rows = Math.max(0, parseDelimited(text).length - 1);
  const problems = r.problems.length;
  return { rows, problems, step: { kind: "run", connector: id, what: kind,
    file: `${id}-${kind}s.csv`, hash: sha256(text), records: rows,
    journalIds: [], debit: "0", credit: "0", sample: false, ok: r.ok,
    problems: keep(r.problems) } };
}

/** The last day of "2026-10" as an ISO date, without a clock. */
export function lastDayOf(period: string): string {
  const y = Number(period.slice(0, 4));
  const m = Number(period.slice(5, 7));
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return `${period}-${String(days[m - 1] ?? 31)}`;
}
