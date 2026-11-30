import {
  buildExport,
  decimalOf,
  type ExportCell,
  type ExportJournal,
  type ExportTable,
  type ExportTotals,
} from "../export";
import { parseDelimited } from "./csv";
import type { ConnectorId, JournalOpts, Target } from "./types";

/** ISO date parts, by slicing: no clock and no Date object. */
const parts = (iso: string): [string, string, string] =>
  [iso.slice(0, 4), iso.slice(5, 7), iso.slice(8, 10)];
export const dmy = (iso: string): string => {
  const [y, m, d] = parts(iso);
  return `${d}/${m}/${y}`;
};
export const mdy = (iso: string): string => {
  const [y, m, d] = parts(iso);
  return `${m}/${d}/${y}`;
};
export const ymd8 = (iso: string): string => iso.replace(/-/g, "");
export const ymdSlash = (iso: string): string => iso.replace(/-/g, "/");

/** An amount cell, blank for zero. */
export const side = (v: bigint): ExportCell => v === 0n ? "" : { fils: v };

/** The description a line carries: the journal's memo, else its source. */
export const describe = (j: ExportJournal): string =>
  j.memo !== "" ? j.memo : j.source;

const AMOUNT = /^-?\d+\.\d{2}$/;

/** "-12.30" to fils, exactly; blank is zero; null when not an amount. */
export function filsOf(text: string): bigint | null {
  const t = text.trim();
  if (t === "") return 0n;
  if (!AMOUNT.test(t)) return null;
  const neg = t.startsWith("-");
  const [w, f] = (neg ? t.slice(1) : t).split(".");
  const v = BigInt(w ?? "0") * 100n + BigInt(f ?? "0");
  return neg ? -v : v;
}

export type ConnectorFailure =
  | { ok: false; code: "CONN_EMPTY" }
  | { ok: false; code: "CONN_UNBALANCED"; journal: string }
  | { ok: false; code: "CONN_BAD_AMOUNT"; journal: string }
  | { ok: false; code: "CONN_UNMAPPED"; accounts: string[] }
  | { ok: false; code: "CONN_NOT_TIED" };

export interface ConnectorFile {
  ok: true;
  id: ConnectorId;
  table: ExportTable;
  totals: ExportTotals;
}

/**
 * The journals as a target's file rows. Refuses an empty set, a journal
 * that does not balance, a negative or two-sided line, and an account
 * with no target account. The totals are summed from the same fils that
 * are written, and must equal the books' own (buildExport's).
 */
export function buildConnectorFile(t: Target,
  journals: readonly ExportJournal[], o: JournalOpts)
  : ConnectorFile | ConnectorFailure {
  const base = buildExport({ layout: "generic", journals });
  if (!base.ok) {
    return base.code === "EXPORT_EMPTY" ? { ok: false, code: "CONN_EMPTY" }
      : base.code === "EXPORT_UNBALANCED"
        ? { ok: false, code: "CONN_UNBALANCED", journal: base.journal }
        : { ok: false, code: "CONN_BAD_AMOUNT", journal: base.journal };
  }
  const unmapped = new Set<string>();
  for (const j of journals) {
    for (const l of j.lines) {
      if (o.accountOf(l.account) === undefined) unmapped.add(l.account);
    }
  }
  if (unmapped.size > 0) {
    return { ok: false, code: "CONN_UNMAPPED",
      accounts: [...unmapped].sort() };
  }
  const facts = t.lines(journals, o);
  let debit = 0n;
  let credit = 0n;
  for (const f of facts) {
    debit += f.debit;
    credit += f.credit;
  }
  if (facts.length !== base.totals.lines || debit !== base.totals.debit ||
    credit !== base.totals.credit || debit !== credit) {
    return { ok: false, code: "CONN_NOT_TIED" };
  }
  return { ok: true, id: t.id, totals: base.totals,
    table: { lead: [], header: [...t.header], rows: facts.map((f) =>
      f.cells) } };
}

export interface FileProblem {
  /** Row number in the file (1 is the header; 0 is the whole file). */
  row: number;
  code: "wrong-header" | "wrong-columns" | "bad-amount" | "one-sided" |
    "not-balanced" | "empty-file";
  text: string;
}

export interface FileCheck {
  records: number;
  debit: bigint;
  credit: bigint;
  problems: FileProblem[];
  ok: boolean;
}

/**
 * Reads the written text back and checks it as the target would: the
 * header, the width of every row, each amount, and that the debits equal
 * the credits. This is the file's own proof, not the formatter's.
 */
export function checkJournalText(t: Target, text: string): FileCheck {
  const rows = parseDelimited(text);
  const problems: FileProblem[] = [];
  let debit = 0n;
  let credit = 0n;
  let records = 0;
  const head = rows[0];
  if (head === undefined) {
    return { records: 0, debit, credit, ok: false, problems: [{ row: 1,
      code: "empty-file", text: "" }] };
  }
  if (head.length !== t.header.length || t.header.some((h, i) =>
    h !== head[i])) {
    problems.push({ row: 1, code: "wrong-header", text: head.join(",") });
  }
  rows.slice(1).forEach((r, i) => {
    const row = i + 2;
    if (r.length === 1 && r[0] === "") return;
    if (r.length !== t.header.length) {
      problems.push({ row, code: "wrong-columns",
        text: `${r.length} columns` });
      return;
    }
    const v = t.readBack(r);
    if (v === null) {
      problems.push({ row, code: "bad-amount", text: "" });
      return;
    }
    if (v.debit > 0n && v.credit > 0n) {
      problems.push({ row, code: "one-sided", text: "" });
    }
    records += 1;
    debit += v.debit;
    credit += v.credit;
  });
  if (debit !== credit) {
    problems.push({ row: 0, code: "not-balanced",
      text: `${decimalOf(debit)} / ${decimalOf(credit)}` });
  }
  return { records, debit, credit, problems, ok: problems.length === 0 };
}
