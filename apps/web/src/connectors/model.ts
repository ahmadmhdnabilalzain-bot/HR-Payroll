import {
  CONNECTOR_IDS,
  isConnectorId,
  type ClientAccount,
  type ClientMap,
  type ConnectorId,
  type PartyKind,
  type PartyProblem,
} from "@payroll/engine";
import { accountOf as ledgerAccount } from "../ledger/accounts";
import { OUR_CODES } from "../gexport/model";

/**
 * The connector registry and its log (LEDGER 24cv). A connector is a
 * mapper: it writes a journal file in a target's import layout and
 * checks a supplier or customer file in that layout. It calls nobody.
 * The log is only ever added to. Money is whole fils kept as text, so
 * the log can be saved as JSON and read back exactly.
 */
/** Which way a connector's data moves: journals out, parties in, or both. */
export type Direction = "export" | "import" | "both";

export interface ConnectorInfo {
  id: ConnectorId;
  /** A generic category label (a demo adapter, not a vendor). */
  name: string;
  /** The layout of the journal file, in one short phrase. */
  layout: string;
  direction: Direction;
}

export const CONNECTORS: readonly ConnectorInfo[] = [
  { id: "xero", name: "Accounting package A", direction: "both",
    layout: "Manual journal, signed amount" },
  { id: "quickbooks", name: "Accounting package B", direction: "both",
    layout: "Journal entries, debit and credit" },
  { id: "zoho", name: "Accounting package C", direction: "both",
    layout: "Manual journal lines" },
  { id: "tally", name: "Accounting package D", direction: "both",
    layout: "Journal voucher, Dr or Cr" },
  { id: "sap", name: "ERP system A", direction: "both",
    layout: "Journal entry upload" },
  { id: "oracle", name: "ERP system B", direction: "both",
    layout: "General ledger journal import" },
  { id: "odoo", name: "ERP system C", direction: "both",
    layout: "Journal entry with items" },
  { id: "dynamics", name: "ERP system D", direction: "both",
    layout: "General journal lines" },
];

export const infoOf = (id: string): ConnectorInfo | undefined =>
  isConnectorId(id) ? CONNECTORS.find((c) => c.id === id) : undefined;

export type RunKind = "journal" | PartyKind;

interface Base {
  seq: number;
  /** The person's employee id. */
  by: string;
  /** ISO: the demo's today. */
  on: string;
}

/** A problem as kept in the log: no amount ever, the value cut short. */
export type LoggedProblem = Pick<PartyProblem, "row" | "code" | "column"
  | "text">;

export interface RunRecord {
  connector: ConnectorId;
  what: RunKind;
  file: string;
  /** SHA-256 of the exact bytes made or checked. */
  hash: string;
  records: number;
  /** The journal numbers in the file; none for a party file. */
  journalIds: string[];
  /** Whole fils, as text; "0" for a party file. */
  debit: string;
  credit: string;
  /** True when the file came from the fictional sample journals. */
  sample: boolean;
  /** The period of a journal file (ISO dates); none for a party file. */
  from?: string;
  to?: string;
  ok: boolean;
  problems: LoggedProblem[];
  /** The seq of the failed run this run retries, when it is a retry. */
  retryOf?: number;
  /** Set only by Send: the file went to the demo outbox. */
  sent?: true;
}

export type ConnEvent = Base & (
  | { kind: "map"; connector: ConnectorId; ours: string;
    client: ClientAccount | null }
  | ({ kind: "run" } & RunRecord));

type Drop<E> = E extends ConnEvent ? Omit<E, "seq"> : never;
export type ConnDraftEvent = Drop<ConnEvent>;
type Bare<E> = E extends ConnEvent ? Omit<E, keyof Base> : never;
export type ConnStep = Bare<ConnEvent>;

export interface ConnSlice {
  connLog: ConnEvent[];
  nextConn: number;
}

export const CONN_INITIAL: ConnSlice = { connLog: [], nextConn: 1 };

export type Run = Extract<ConnEvent, { kind: "run" }>;
export type MapEdit = Extract<ConnEvent, { kind: "map" }>;

export const runsOf = (log: readonly ConnEvent[], id?: ConnectorId): Run[] =>
  log.filter((e): e is Run => e.kind === "run" &&
    (id === undefined || e.connector === id));

/** The last run of a connector, or null. */
export const lastRun = (log: readonly ConnEvent[], id: ConnectorId)
  : Run | null => runsOf(log, id).at(-1) ?? null;

export type Status = "never" | "passed" | "problems";

export function statusOf(log: readonly ConnEvent[], id: ConnectorId)
  : Status {
  const r = lastRun(log, id);
  return r === null ? "never" : r.ok ? "passed" : "problems";
}

/** Every problem of the connector's runs, newest run first. */
export function errorLog(log: readonly ConnEvent[], id: ConnectorId)
  : { run: Run; problem: LoggedProblem }[] {
  return runsOf(log, id).reverse().flatMap((run) =>
    run.problems.map((problem) => ({ run, problem })));
}

// ---- the account mapping of one connector -------------------------------

export type Source = "own" | "client" | "starter";

/** The connector's own rows: the last word for each of our accounts. */
export function ownMap(log: readonly ConnEvent[], id: ConnectorId)
  : Map<string, ClientAccount> {
  const m = new Map<string, ClientAccount>();
  for (const e of log) {
    if (e.kind !== "map" || e.connector !== id) continue;
    if (e.client === null) m.delete(e.ours);
    else m.set(e.ours, e.client);
  }
  return m;
}

/**
 * Our account to the target's account: the connector's own row first,
 * then the client's mapping of Setup, Accounting (24bx), then a starter
 * (our code and our name). The source is named so a page can say it.
 */
export function resolveAccount(log: readonly ConnEvent[], id: ConnectorId,
  client: ClientMap, ours: string): { account: ClientAccount;
  source: Source } | undefined {
  const own = ownMap(log, id).get(ours);
  if (own !== undefined) return { account: own, source: "own" };
  const c = client.get(ours);
  if (c !== undefined) return { account: c, source: "client" };
  const ours2 = ledgerAccount(ours);
  return ours2 === undefined ? undefined
    : { account: { code: ours, name: ours2.name }, source: "starter" };
}

export const ownCount = (log: readonly ConnEvent[], id: ConnectorId)
  : number => ownMap(log, id).size;

// ---- the rules ---------------------------------------------------------

export type Why = "unknown-connector" | "unknown-account" | "empty-client" |
  "unsafe-text" | "too-long" | "no-change" | "bad-run" | "already-sent";

const HEX = /^[0-9a-f]{64}$/;
const FILS = /^\d{1,19}$/;
const UNSAFE = /^[\t\r\n =+@\-＝＋－＠]/;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/;

const known = (id: string): boolean =>
  (CONNECTOR_IDS as readonly string[]).includes(id);

/** Why a mapping row may not be set, or null when it may. */
export function whyNotMap(log: readonly ConnEvent[], id: ConnectorId,
  ours: string, client: ClientAccount | null): Why | null {
  if (!known(id)) return "unknown-connector";
  if (!OUR_CODES.has(ours)) return "unknown-account";
  const now = ownMap(log, id).get(ours);
  if (client === null) return now === undefined ? "no-change" : null;
  const code = client.code.trim();
  const name = client.name.trim();
  if (code === "" || name === "") return "empty-client";
  if (code.length > 40 || name.length > 120) return "too-long";
  if (UNSAFE.test(code) || UNSAFE.test(name) || CONTROL.test(code) ||
    CONTROL.test(name)) return "unsafe-text";
  return now !== undefined && now.code === code && now.name === name
    ? "no-change" : null;
}

/** Why a run may not be written down, or null when it may. */
export function whyNotRun(r: RunRecord): Why | null {
  if (!known(r.connector)) return "unknown-connector";
  const money = FILS.test(r.debit) && FILS.test(r.credit);
  const tie = r.what === "journal"
    ? r.debit === r.credit && r.records >= 1 && r.ok
    : r.debit === "0" && r.credit === "0";
  const faults = r.ok ? r.problems.length === 0 : r.problems.length >= 1;
  const ids = r.what === "journal" ? r.journalIds.length >= 1
    : r.journalIds.length === 0;
  const once = new Set(r.journalIds).size === r.journalIds.length;
  return HEX.test(r.hash) && money && tie && faults && ids && once &&
    r.file !== "" && r.records >= 0 ? null : "bad-run";
}

// ---- the sent guard ----------------------------------------------------

/** A journal file recorded as sent: a passing journal run that was sent. */
export const isSent = (r: Run): boolean => r.what === "journal" && r.ok &&
  r.sent === true;

/** The demo outbox: every journal file sent, newest first. */
export const outboxOf = (log: readonly ConnEvent[]): Run[] =>
  runsOf(log).filter(isSent).reverse();

/** The key a sent journal file is kept under: its connector and hash. */
export const sentKey = (connectorId: ConnectorId, fileSha256: string)
  : string => `${connectorId}:${fileSha256}`;

/** The keys of every journal file recorded as sent in the log. */
export function sentKeys(log: readonly ConnEvent[]): Set<string> {
  return new Set(runsOf(log).filter(isSent)
    .map((r) => sentKey(r.connector, r.hash)));
}
