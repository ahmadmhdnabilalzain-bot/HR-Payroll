import {
  checkMapEntry,
  readClientChart,
  type ChartDryRun,
  type ClientAccount,
  type ClientMap,
  type ExportLayout,
} from "@payroll/engine";
import { ACCOUNTS } from "../ledger/accounts";

/**
 * The journal export's own log (LEDGER 24bx). It holds two kinds of
 * thing and nothing else: changes to the account mapping (asked by one
 * person, decided by another) and the exports that were made. It is
 * apart from the ledger's own log on purpose: an export never changes
 * the books, so the journals are the same before and after it.
 *
 * Money is kept as text of whole fils ("93373094"), never a number or a
 * bigint, so the log can be saved as JSON and read back exactly.
 */
interface Base {
  seq: number;
  /** The person's employee id. */
  by: string;
  /** ISO: the demo's today. */
  on: string;
}

export type Change =
  /** The client's chart, replacing the one before. */
  | { kind: "chart"; accounts: ClientAccount[] }
  /** One of our accounts to one of the client's (null: no longer
   * mapped). */
  | { kind: "map"; ours: string; client: ClientAccount | null };

export type ExportFormat = "csv" | "xlsx";

export interface ExportRecord {
  layout: ExportLayout;
  from: string;
  to: string;
  format: ExportFormat;
  file: string;
  journals: number;
  records: number;
  /** Whole fils, as text. */
  debit: string;
  credit: string;
  /** SHA-256 of the exact bytes handed over. */
  hash: string;
  checksum: boolean;
  bom: boolean;
}

export type GexEvent = Base & (
  | { kind: "ask"; change: Change; reason: string }
  | { kind: "decide"; of: number; verdict: "sign" | "decline";
    note: string }
  | ({ kind: "export" } & ExportRecord));

type Drop<E> = E extends GexEvent ? Omit<E, "seq"> : never;
/** An event as the reducer takes it: who and when named, no seq yet. */
export type GexDraftEvent = Drop<GexEvent>;
type Bare<E> = E extends GexEvent ? Omit<E, keyof Base> : never;
/** An event as a screen makes it: who and when are filled in. */
export type GexStep = Bare<GexEvent>;

export interface GexSlice {
  gexLog: GexEvent[];
  nextGex: number;
}

export const GEX_INITIAL: GexSlice = { gexLog: [], nextGex: 1 };

export type Ask = Extract<GexEvent, { kind: "ask" }>;
export type Decision = Extract<GexEvent, { kind: "decide" }>;
export type Made = Extract<GexEvent, { kind: "export" }>;

// ---- what the log says ------------------------------------------------

export const asksOf = (log: readonly GexEvent[]): Ask[] =>
  log.filter((e): e is Ask => e.kind === "ask");

export const exportsOf = (log: readonly GexEvent[]): Made[] =>
  log.filter((e): e is Made => e.kind === "export");

const decisionOf = (log: readonly GexEvent[], seq: number) =>
  log.find((e): e is Decision => e.kind === "decide" && e.of === seq);

/** The changes nobody has decided yet, oldest first. */
export const waitingChanges = (log: readonly GexEvent[]): Ask[] =>
  asksOf(log).filter((a) => decisionOf(log, a.seq) === undefined);

/** The signed changes, in the order they were signed. */
function signedInOrder(log: readonly GexEvent[]): Ask[] {
  const out: Ask[] = [];
  for (const e of log) {
    if (e.kind !== "decide" || e.verdict !== "sign") continue;
    const a = asksOf(log).find((x) => x.seq === e.of);
    if (a !== undefined) out.push(a);
  }
  return out;
}

/** The client's chart as it stands: the last one signed. */
export function chartOf(log: readonly GexEvent[]): ClientAccount[] {
  let chart: ClientAccount[] = [];
  for (const a of signedInOrder(log)) {
    if (a.change.kind === "chart") chart = a.change.accounts;
  }
  return chart;
}

/** Our account to the client's, as it stands. */
export function mapOf(log: readonly GexEvent[]): ClientMap {
  const m = new Map<string, ClientAccount>();
  for (const a of signedInOrder(log)) {
    if (a.change.kind !== "map") continue;
    if (a.change.client === null) m.delete(a.change.ours);
    else m.set(a.change.ours, a.change.client);
  }
  return m;
}

/** Our codes, all of them: a mapping may name any account in the chart
 * the ledger keeps, except a demo-only one (the demo opening's equity
 * line, 3090: it is on no client's chart). */
export const OUR_CODES: ReadonlySet<string> = new Set(
  ACCOUNTS.filter((a) => a.demo !== true).map((a) => a.code));

/** The codes of the accounts journals can touch, in code order. */
export const OUR_LIST: readonly string[] = [...OUR_CODES].sort();

// ---- the rules --------------------------------------------------------

export type Why = "need-reason" | "bad-chart" | "empty-chart" |
  "unknown-account" | "not-in-chart" | "unsafe-text" | "empty-client" |
  "already-waiting" | "same-person" | "no-change" | "already-decided" |
  "need-decline-reason" | "no-request" | "bad-export";

const HEX = /^[0-9a-f]{64}$/;
const FILS = /^\d{1,19}$/;

/** The text of a change, read as the dry run would: for a chart the
 * rows are checked, for a mapping row the account and the chart. */
export function whyNotChange(log: readonly GexEvent[], c: Change)
  : Why | null {
  const chart = chartOf(log);
  if (c.kind === "chart") {
    if (c.accounts.length === 0) return "empty-chart";
    const again = readClientChart(c.accounts.map((a) => [a.code, a.name]));
    return again.ok ? null : "bad-chart";
  }
  if (c.client === null) {
    return mapOf(log).has(c.ours) ? null : "no-change";
  }
  const bad = checkMapEntry({ ours: c.ours, client: c.client }, OUR_CODES,
    chart);
  if (bad === null) {
    const now = mapOf(log).get(c.ours);
    return now !== undefined && now.code === c.client.code &&
      now.name === c.client.name ? "no-change" : null;
  }
  return bad === "unknown-our-account" ? "unknown-account"
    : bad === "not-in-chart" ? "not-in-chart"
      : bad === "unsafe-text" ? "unsafe-text" : "empty-client";
}

/** Whether two changes want the same row, so one waits for the other. */
const sameTarget = (a: Change, b: Change): boolean =>
  a.kind === "chart" ? b.kind === "chart"
    : b.kind === "map" && b.ours === a.ours;

/** Why a change may not be asked for, or null when it may. */
export function whyNotAsk(log: readonly GexEvent[], c: Change,
  reason: string): Why | null {
  if (reason.trim().length < 3) return "need-reason";
  if (waitingChanges(log).some((a) => sameTarget(a.change, c))) {
    return "already-waiting";
  }
  return whyNotChange(log, c);
}

/** Why a decision may not be made, or null when it may. */
export function whyNotDecide(log: readonly GexEvent[], by: string,
  of: number, verdict: "sign" | "decline", note: string): Why | null {
  const ask = asksOf(log).find((a) => a.seq === of);
  if (ask === undefined) return "no-request";
  if (decisionOf(log, of) !== undefined) return "already-decided";
  if (ask.by === by) return "same-person";
  if (verdict === "decline") {
    return note.trim().length < 3 ? "need-decline-reason" : null;
  }
  // The chart may have moved since: the row must still fit it.
  const again = ask.change.kind === "chart" ? null
    : whyNotChange(log, ask.change);
  return again === "not-in-chart" || again === "unsafe-text" ? again : null;
}

/** Why an export may not be recorded, or null when it may. */
export function whyNotExport(e: ExportRecord): Why | null {
  return HEX.test(e.hash) && FILS.test(e.debit) && FILS.test(e.credit) &&
    e.debit === e.credit && e.journals >= 1 && e.records >= 1 &&
    e.from <= e.to ? null : "bad-export";
}

/** The dry run of a client chart file's rows (nothing is changed). */
export const dryRun = (rows: readonly (readonly string[])[]): ChartDryRun =>
  readClientChart(rows);

// ---- what the periods page shows --------------------------------------

const lastDay = (period: string): string => {
  const [y, m] = period.split("-").map(Number);
  const leap = (y! % 4 === 0 && y! % 100 !== 0) || y! % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30,
    31];
  return `${period}-${String(days[m! - 1]).padStart(2, "0")}`;
};

/**
 * The latest day a month was exported whole: an export that covers the
 * month from its first to its last day. A part of a month does not mark
 * it. Null when it was never exported.
 */
export function exportedOn(log: readonly GexEvent[], period: string)
  : string | null {
  const first = `${period}-01`;
  const last = lastDay(period);
  const hit = exportsOf(log).filter((e) => e.from <= first && e.to >= last);
  return hit.length === 0 ? null : hit[hit.length - 1]!.on;
}
