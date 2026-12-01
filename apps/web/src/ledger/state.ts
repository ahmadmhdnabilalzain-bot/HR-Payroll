import {
  checkBalanced,
  EngineError,
  placePosting,
  type LedgerFils,
} from "@payroll/engine";
import { accountOf } from "./accounts";
import { seatOfSession } from "../signoff/helpers";
import { SEED_WAITING } from "./claims-seed";
import {
  whyNotMapAsk,
  whyNotMapDecide,
  type MapAsk,
  type MapDecision,
} from "./mapLog";
import {
  statusesOf,
  waitingAsks,
  whyNotAsk,
  whyNotDecide,
  type PeriodAsk,
  type PeriodDecision,
  type Why,
} from "./periods";

/**
 * The ledger's own log. Everything a person does in the ledger is one
 * entry here, and it is only ever added to: a posted journal is never
 * edited or deleted, a mistake is put right by a reversal (a new
 * journal that swaps every side). The journals themselves are worked
 * out from this log and from the demo's own events (derive.ts), so the
 * same numbers show on every screen and an untouched demo has an empty
 * log. Nothing here is a decision in the approvals inbox, so HR's
 * "Waiting for a decision" never moves.
 */
export interface DraftLine {
  account: string;
  debit: LedgerFils;
  credit: LedgerFils;
  note: string;
}

export interface Draft {
  /** ISO date of the event the journal records. */
  date: string;
  memo: string;
  /** Why a person is booking this by hand (required). */
  reason: string;
  lines: DraftLine[];
  /** A journal that may post once (a provision): its key. While it is
   * waiting or signed, the same key is refused; a declined one may be
   * proposed again. */
  key?: string;
}

/** Where a keyed journal stands: none, waiting, signed or declined. */
export type KeyState =
  | { state: "none" }
  | { state: "waiting"; seq: number }
  | { state: "signed"; seq: number }
  | { state: "declined"; seq: number };

export function keyState(log: readonly LedgerEvent[], key: string)
  : KeyState {
  const p = log.filter((e): e is Extract<LedgerEvent,
    { kind: "j-prepare" }> => e.kind === "j-prepare" &&
    e.key === key).at(-1);
  if (p === undefined) return { state: "none" };
  const d = log.find((e) => e.kind === "j-decide" && e.of === p.seq);
  if (d === undefined) return { state: "waiting", seq: p.seq };
  return d.kind === "j-decide" && d.verdict === "sign"
    ? { state: "signed", seq: p.seq }
    : { state: "declined", seq: p.seq };
}

/** One line of the payroll journal report (its own words and figures). */
export interface PayLineIn {
  side: "debit" | "credit";
  /** The report's own text: "Salary cost: Overtime". */
  account: string;
  department: string;
  amount: bigint;
}

interface Base {
  seq: number;
  by: string;
  /** ISO: the demo's today. */
  on: string;
}

/** A period request or its decision (periods.ts has their shapes). */
type PeriodStep = ({ kind: "period-ask" } & Omit<PeriodAsk, keyof Base>)
  | ({ kind: "period-decide" } & Omit<PeriodDecision, keyof Base>);

/** A change to the expense category map, or its decision (mapLog.ts). */
type MapStep = ({ kind: "map-ask" } & Omit<MapAsk, keyof Base>)
  | ({ kind: "map-decide" } & Omit<MapDecision, keyof Base>);

/** A claim signed off when the pay file was marked as paid (sealed). */
export interface ClaimSeal {
  id: string;
  /** The claim in full, in fils (net and the VAT shown). */
  gross: bigint;
}

export type LedgerEvent = Base & (
  /** The pay file of a month was marked as paid at the payroll provider. The
   * seal is the payroll journal as it stood then, so an account detail
   * changed later cannot change a journal that is already posted. */
  | { kind: "paid"; run: string; seal: PayLineIn[];
    /** The claims signed off then: repaid with the run (Appendix B). */
    claims?: ClaimSeal[] }
  /** A manual journal, prepared; it waits for a second person. */
  | ({ kind: "j-prepare" } & Draft)
  | { kind: "j-decide"; of: number; verdict: "sign" | "decline";
    note: string }
  /** A reversal of a posted journal, by its id. */
  | { kind: "reverse"; of: string; reason: string }
  /** A seeded claim, signed off before the demo, booked to the ledger
   * (claims-seed.ts): its claim journal posts from this step. */
  | { kind: "claim-book"; claim: string }
  | PeriodStep | MapStep);

type Drop<E> = E extends LedgerEvent ? Omit<E, "seq"> : never;
/** An event as the reducer takes it: who and when named, no seq yet. */
export type LedgerDraftEvent = Drop<LedgerEvent>;
type Bare<E> = E extends LedgerEvent ? Omit<E, keyof Base> : never;
/** An event as a screen makes it: who and when are filled in. */
export type LedgerStep = Bare<LedgerEvent>;

export interface LedgerSlice {
  ledgerLog: LedgerEvent[];
  /** Counter for seq: made in the reducer (StrictMode stays sound). */
  nextLedger: number;
}

export type LedgerAction = { type: "ledger-log";
  event: LedgerDraftEvent };

export const LEDGER_INITIAL: LedgerSlice = { ledgerLog: [],
  nextLedger: 1 };

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True for a real calendar date. */
export function isDate(text: string): boolean {
  const m = DATE.exec(text);
  if (m === null) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const at = new Date(Date.UTC(y, mo - 1, d));
  return at.getUTCFullYear() === y && at.getUTCMonth() === mo - 1 &&
    at.getUTCDate() === d;
}

/** The ways the engine can refuse a journal, in the screen's words. */
const BALANCE: Record<string, Why> = {
  JOURNAL_TOO_FEW_LINES: "too-few-lines",
  JOURNAL_LINE_SIDES: "line-sides",
  JOURNAL_UNBALANCED: "unbalanced",
  LEDGER_OVERFLOW: "bad-amount" };

/** The check every journal passes before it posts: two lines or more,
 * one side a line, debits equal credits (the engine's own check). */
export function whyUnbalanced(lines: readonly DraftLine[]): Why | null {
  try {
    checkBalanced(lines);
    return null;
  } catch (e) {
    if (e instanceof EngineError) return BALANCE[e.code] ?? "bad-amount";
    throw e;
  }
}

/** Where a person's journal may be dated: the lock matrix. */
export function whyNotPlace(log: readonly LedgerEvent[], date: string)
  : Why | null {
  try {
    placePosting({ kind: "manual", date, statusOf: statusesOf(log),
      hasException: false, closePeriodHolder: false });
    return null;
  } catch (e) {
    if (!(e instanceof EngineError)) throw e;
    return e.code === "PERIOD_CLOSED" ? "closed-month"
      : e.code === "PERIOD_SOFT_CLOSED" ? "soft-closed-month"
        : "no-open-month";
  }
}

export function whyNotPrepare(log: readonly LedgerEvent[], d: Draft)
  : Why | null {
  if (!isDate(d.date)) return "bad-date";
  if (d.reason.trim().length < 3) return "need-reason";
  if (d.lines.some((l) => accountOf(l.account) === undefined)) {
    return "no-account";
  }
  return whyUnbalanced(d.lines) ?? whyNotPlace(log, d.date);
}

const prepared = (log: readonly LedgerEvent[], seq: number) =>
  log.find((e): e is Extract<LedgerEvent, { kind: "j-prepare" }> =>
    e.kind === "j-prepare" && e.seq === seq);

/** Why a step may not be added to the log, or null when it may. */
export function whyNot(log: readonly LedgerEvent[],
  e: LedgerDraftEvent): Why | null {
  switch (e.kind) {
    case "paid":
      return log.some((x) => x.kind === "paid" && x.run === e.run)
        ? "already-paid" : null;
    case "j-prepare": {
      const k = e.key === undefined ? { state: "none" as const }
        : keyState(log, e.key);
      if (k.state === "waiting" || k.state === "signed") {
        return "already-proposed";
      }
      return whyNotPrepare(log, e);
    }
    case "j-decide": {
      const p = prepared(log, e.of);
      if (p === undefined) return "no-journal";
      if (log.some((x) => x.kind === "j-decide" && x.of === e.of)) {
        return "not-waiting";
      }
      if (p.by === e.by) return "same-person";
      if (e.verdict === "decline") {
        return e.note.trim().length < 3 ? "need-decline-reason" : null;
      }
      return whyNotPlace(log, p.date);
    }
    case "reverse":
      if (e.of.startsWith("rev:")) return "is-reversal";
      if (log.some((x) => x.kind === "reverse" && x.of === e.of)) {
        return "already-reversed";
      }
      return e.reason.trim().length < 3 ? "need-reason" : null;
    case "claim-book":
      return !SEED_WAITING.has(e.claim) || log.some((x) =>
        x.kind === "claim-book" && x.claim === e.claim)
        ? "not-waiting" : null;
    case "period-ask": return whyNotAsk(log, e.period, e.to,
      e.reason);
    case "period-decide": return whyNotDecide(log, e.by, e.of,
      e.verdict, e.note);
    case "map-ask": return whyNotMapAsk(log, e.changes, e.reason);
    case "map-decide": return whyNotMapDecide(log, e.by, e.of, e.verdict,
      e.note);
  }
}

/** The manual journals prepared and not yet decided, oldest first. */
export function waitingJournals(log: readonly LedgerEvent[])
  : Extract<LedgerEvent, { kind: "j-prepare" }>[] {
  const decided = new Set(log.flatMap((e) =>
    e.kind === "j-decide" ? [e.of] : []));
  return log.flatMap((e) => e.kind === "j-prepare" &&
    !decided.has(e.seq) ? [e] : []);
}

export { waitingAsks };

/** Who may add to the ledger: a seat of its chain (HR, the General
 * manager or the finance seat), not read only. The one rule the screens
 * (useLedger, useMapEnv) and the reducer read. */
export const mayActInLedger = (s: { role: string; readOnly: boolean;
  seatGrants: readonly string[] }): boolean => seatOfSession(s) !== null;

export function reduceLedger<S extends LedgerSlice>(s: S,
  a: LedgerAction): S {
  if (whyNot(s.ledgerLog, a.event) !== null) return s;
  // Booking a claim is the ledger's own step: refused from other seats.
  const who = s as unknown as Partial<Parameters<typeof mayActInLedger>[0]>;
  if (a.event.kind === "claim-book" && (who.role === undefined ||
    !mayActInLedger({ role: who.role, readOnly: who.readOnly === true,
      seatGrants: who.seatGrants ?? [] }))) return s;
  return { ...s, ledgerLog: [...s.ledgerLog,
    { ...a.event, seq: s.nextLedger } as LedgerEvent],
  nextLedger: s.nextLedger + 1 };
}
