import {
  demoBankResult,
  fils,
  layoutOf,
  matchResult,
  parseResult,
  renderPayments,
  renderResult,
  type LineMatch,
  type MatchReport,
  type SentBatch,
  type SentLine,
} from "@payroll/engine";
import { billTotal } from "../payables/bills";
import type { Batch, World } from "../payables/model";
import { bankOf, billOf, supplierOf } from "../payables/world";

/**
 * The bank channel in the web demo, as pure functions over the
 * engine's port (LEDGER 24cb): what a salary file or a supplier batch
 * sends (one line per payment: reference, account, amount in fils),
 * the Demo channel's result lines for it, written in the chosen demo
 * layout and read back, and the line-by-line match. No clock: the date
 * is the demo's. Nothing reaches any institution.
 */
export interface ChanRule {
  /** Line numbers the demo rejects (code DEMO-RULE). */
  rejectLines: number[];
  /** Line numbers the demo leaves out of its result (missing). */
  dropLines: number[];
  /** The demo adds one line that was never sent (unexpected). */
  extra: boolean;
  /** The demo says funds are short: every line rejected (NO-FUNDS). */
  fundsShort: boolean;
}

export const NO_RULE: ChanRule = { rejectLines: [], dropLines: [],
  extra: false, fundsShort: false };

/** A sent line with the name the screens show (never a match key). */
export interface NamedLine extends SentLine { name: string }

const pad = (n: number, w: number) => String(n).padStart(w, "0");
const bare = (acct: string) => acct.replace(/\s+/g, "");

/** The salary file's records as sent lines, by the file's own line. */
export function salarySent(records: readonly { line: number;
  name: string; account: string; total: bigint }[]): NamedLine[] {
  return records.map((r) => ({ line: r.line, name: r.name,
    reference: `SAL-L${pad(r.line, 4)}`, account: bare(r.account),
    fils: fils(r.total) }));
}

/** A supplier batch's bills as sent lines, numbered 1 to n. */
export function batchSent(w: World, b: Batch): NamedLine[] {
  return b.billIds.flatMap((id, i): NamedLine[] => {
    const bill = billOf(w, id);
    if (bill === undefined) return [];
    const acct = bankOf(w, bill.supplierId);
    return [{ line: i + 1, reference: `${b.ref}-${pad(i + 1, 2)}`,
      name: supplierOf(w, bill.supplierId)?.name ?? "",
      account: acct === null ? "" : bare(acct.iban),
      fils: fils(BigInt(billTotal(bill))) }];
  });
}

/** Line numbers typed as "2, 5 7": whole, sent, no repeats. */
export function parseLines(text: string, sent: readonly { line: number }[])
  : number[] {
  const ok = new Set(sent.map((l) => l.line));
  const out = new Set<number>();
  for (const part of text.split(/[\s,;]+/)) {
    const n = Number(part);
    if (part !== "" && ok.has(n)) out.add(n);
  }
  return [...out].sort((a, b) => a - b);
}

/** A rule read back from the store: only sent lines, no repeats. */
export function cleanRule(r: Partial<ChanRule> | undefined,
  sent: readonly { line: number }[]): ChanRule {
  const keep = (x: unknown): number[] => Array.isArray(x)
    ? parseLines(x.filter((n) => Number.isInteger(n)).join(" "), sent)
    : [];
  return { rejectLines: keep(r?.rejectLines), dropLines: keep(r?.dropLines),
    extra: r?.extra === true, fundsShort: r?.fundsShort === true };
}

export interface ChanReport {
  report: MatchReport;
  /** Rows the payment file and the result file have, header to footer. */
  fileRows: number;
  resultRows: number;
  /** The sent lines with their names, for the per-line view. */
  named: readonly NamedLine[];
}

/**
 * The whole loop: the payment file is written in the layout, the demo's
 * result lines are written in the same layout and read back, then
 * matched line by line. Null when the layout is unknown or cannot hold
 * a line (it is refused, never cut).
 */
export function runChannel(sent: readonly NamedLine[], batch: SentBatch,
  date: string, rule: ChanRule): ChanReport | null {
  const l = layoutOf(batch.layoutId);
  if (l === undefined) return null;
  try {
    const file = renderPayments(l, { purpose: batch.purpose, date,
      batchId: batch.batchId, lines: sent });
    const back = renderResult(l, { date, batchId: batch.batchId,
      lines: demoBankResult(batch, rule) });
    const got = parseResult(l, back).lines;
    return { report: matchResult(batch.lines, got), named: sent,
      fileRows: file.trimEnd().split("\n").length,
      resultRows: back.trimEnd().split("\n").length };
  } catch {
    return null;
  }
}

export const sentBatch = (purpose: SentBatch["purpose"], batchId: string,
  layoutId: string, sent: readonly NamedLine[]): SentBatch => ({ purpose,
  batchId, layoutId, lines: sent.map((l) => ({ line: l.line,
    reference: l.reference, account: l.account, fils: l.fils })) });

/** The name of a matched line's payee, or "" for an unexpected line. */
export const nameOf = (r: ChanReport, m: LineMatch): string =>
  m.sent === null ? "" : r.named.find((n) => n.line === m.sent?.line)
    ?.name ?? "";
