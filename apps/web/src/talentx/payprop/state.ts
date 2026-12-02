import { cleanReason, isDeclineReason } from "../../demo/decline-reason";
import type { Role } from "../../demo/state";
import {
  bandOf,
  budgetLines,
  incrementOf,
  DEFAULT_TABLE,
  whyBadTable,
  withinBand,
  type Band,
  type ProposalStatus,
} from "./model";

/**
 * The slice of performance pay proposals: the rating table, a pool per
 * cycle, and one proposal per person and cycle. Append-only in spirit:
 * every step names who, their role and the demo's date, and has an
 * undo until the proposal is booked. A refused action returns the same
 * state object, so no audit line is written. Booking records a revision
 * proposal handed to HR; it never touches pay.
 */
export interface Stamp { by: string; role: Role; on: string }

export interface TableEdit extends Stamp {
  id: number; bands: Band[]; undone: boolean }

export interface PoolEdit extends Stamp {
  id: number; cycleId: string; amount: bigint; undone: boolean }

export interface Proposal {
  cycleId: string;
  employeeId: string;
  /** The final rating and the basic when it was prepared. */
  rating: number;
  basic: bigint;
  bp: number;
  /** Why HR moved off the table's own figure (empty when it did not). */
  reason: string;
  seq: number;
  prepared: Stamp;
  /** The line manager's comment, recorded by HR as read-only text. */
  comment: (Stamp & { text: string; from: string }) | null;
  submitted: Stamp | null;
  /** The decision; a decline carries its reason, a sign-off none. */
  decision: (Stamp & { verdict: "signed" | "declined"; reason: string })
    | null;
  booked: Stamp | null;
}

export interface PayPropSlice {
  ppTable: TableEdit[];
  ppPools: PoolEdit[];
  ppProposals: Record<string, Proposal>;
  nextPp: number;
}

export type PayPropAction =
  | { type: "payprop-table-set"; bands: Band[]; stamp: Stamp }
  | { type: "payprop-table-undo"; id: number }
  | { type: "payprop-pool-set"; cycleId: string; amount: bigint;
    stamp: Stamp }
  | { type: "payprop-pool-undo"; id: number }
  | { type: "payprop-prepare"; cycleId: string; employeeId: string;
    rating: number; basic: bigint; bp: number; reason: string;
    stamp: Stamp }
  | { type: "payprop-unprepare"; key: string }
  | { type: "payprop-comment"; key: string; text: string; from: string;
    stamp: Stamp }
  | { type: "payprop-uncomment"; key: string }
  | { type: "payprop-submit"; key: string; stamp: Stamp; pool: bigint }
  | { type: "payprop-unsubmit"; key: string }
  | { type: "payprop-decide"; key: string; verdict: "signed" | "declined";
    reason: string; stamp: Stamp }
  | { type: "payprop-undecide"; key: string }
  | { type: "payprop-book"; key: string; stamp: Stamp }
  | { type: "payprop-unbook"; key: string };

export const PAYPROP_TYPES = {
  "payprop-table-set": true, "payprop-table-undo": true,
  "payprop-pool-set": true, "payprop-pool-undo": true,
  "payprop-prepare": true, "payprop-unprepare": true,
  "payprop-comment": true, "payprop-uncomment": true,
  "payprop-submit": true, "payprop-unsubmit": true,
  "payprop-decide": true, "payprop-undecide": true,
  "payprop-book": true, "payprop-unbook": true,
} as const;

export const PAYPROP_INITIAL: PayPropSlice = { ppTable: [], ppPools: [],
  ppProposals: {}, nextPp: 1 };

export const keyOf = (cycleId: string, employeeId: string): string =>
  `${cycleId}:${employeeId}`;

/** The table in force: the newest edit not undone, else the defaults. */
export const tableOf = (s: Pick<PayPropSlice, "ppTable">):
  readonly Band[] =>
  s.ppTable.find((e) => !e.undone)?.bands ?? DEFAULT_TABLE;

/** The pool the General manager entered for a cycle, or null. */
export const poolOf = (s: Pick<PayPropSlice, "ppPools">, cycleId: string):
  bigint | null =>
  s.ppPools.find((e) => e.cycleId === cycleId && !e.undone)?.amount ??
    null;

export function statusOf(p: Proposal | undefined): ProposalStatus {
  if (p === undefined) return "open";
  if (p.booked !== null) return "booked";
  if (p.decision !== null) return p.decision.verdict;
  return p.submitted !== null ? "waiting" : "draft";
}

/** Counting this proposal in the order prepared, it passes the pool. */
export function isOver(s: Pick<PayPropSlice, "ppProposals">, p: Proposal,
  pool: bigint): boolean {
  const lines = budgetLines(Object.entries(s.ppProposals)
    .filter(([, x]) => x.cycleId === p.cycleId && counts(x))
    .map(([key, x]) => ({ key, seq: x.seq,
      increment: incrementOf(x.basic, x.bp) })), pool);
  return lines.find((l) => l.key === keyOf(p.cycleId, p.employeeId))
    ?.over ?? false;
}

/** A declined proposal no longer counts against the pool. */
export const counts = (p: Proposal): boolean =>
  statusOf(p) !== "declined";

const mayTable = (r: Role): boolean => r === "hr" || r === "gm";

export function reducePayProp<S extends PayPropSlice>(s: S,
  a: PayPropAction): S {
  switch (a.type) {
    case "payprop-table-set":
      if (!mayTable(a.stamp.role) || whyBadTable(a.bands) !== null) return s;
      return { ...s, nextPp: s.nextPp + 1, ppTable: [{ ...a.stamp,
        id: s.nextPp, bands: a.bands, undone: false }, ...s.ppTable] };
    case "payprop-table-undo":
      return undo(s, "ppTable", a.id);
    case "payprop-pool-set":
      if (a.stamp.role !== "gm" || a.amount <= 0n) return s;
      return { ...s, nextPp: s.nextPp + 1, ppPools: [{ ...a.stamp,
        id: s.nextPp, cycleId: a.cycleId, amount: a.amount,
        undone: false }, ...s.ppPools] };
    case "payprop-pool-undo":
      return undo(s, "ppPools", a.id);
    default: return reduceProposal(s, a);
  }
}

function undo<S extends PayPropSlice>(s: S, k: "ppTable" | "ppPools",
  id: number): S {
  const list = s[k] as { id: number; undone: boolean }[];
  const e = list.find((x) => x.id === id);
  if (e === undefined || e.undone) return s;
  return { ...s, [k]: list.map((x) => x.id === id ? { ...x, undone: true }
    : x) };
}

function reduceProposal<S extends PayPropSlice>(s: S,
  a: Exclude<PayPropAction, { type: "payprop-table-set" |
    "payprop-table-undo" | "payprop-pool-set" | "payprop-pool-undo" }>): S {
  if (a.type === "payprop-prepare") {
    if (a.stamp.role !== "hr") return s;
    const key = keyOf(a.cycleId, a.employeeId);
    const old = s.ppProposals[key];
    if (old !== undefined && statusOf(old) !== "draft" &&
      statusOf(old) !== "declined") return s;
    const band = bandOf(tableOf(s), a.rating);
    if (band === null || a.basic <= 0n || !withinBand(band, a.bp)) return s;
    const reason = a.reason.trim();
    if (a.bp !== band.defaultBp && reason === "") return s;
    const p: Proposal = { cycleId: a.cycleId, employeeId: a.employeeId,
      rating: a.rating, basic: a.basic, bp: a.bp,
      reason: a.bp === band.defaultBp ? "" : reason,
      seq: old?.seq ?? s.nextPp, prepared: a.stamp, comment: null,
      submitted: null, decision: null, booked: null };
    return { ...s, nextPp: old === undefined ? s.nextPp + 1 : s.nextPp,
      ppProposals: { ...s.ppProposals, [key]: p } };
  }
  const p = s.ppProposals[a.key];
  if (p === undefined) return s;
  const put = (n: Proposal): S => ({ ...s,
    ppProposals: { ...s.ppProposals, [a.key]: n } });
  const st = statusOf(p);
  switch (a.type) {
    case "payprop-unprepare": {
      if (st !== "draft" && st !== "declined") return s;
      const { [a.key]: _gone, ...rest } = s.ppProposals;
      return { ...s, ppProposals: rest };
    }
    case "payprop-comment":
      return a.stamp.role !== "hr" || a.text.trim() === "" ||
        st === "booked" ? s
        : put({ ...p, comment: { ...a.stamp, text: a.text.trim(),
          from: a.from } });
    case "payprop-uncomment":
      return p.comment === null || st === "booked" ? s
        : put({ ...p, comment: null });
    case "payprop-submit":
      return a.stamp.role !== "hr" || st !== "draft" ||
        isOver(s, p, poolOf(s, p.cycleId) ?? a.pool) ? s
        : put({ ...p, submitted: a.stamp });
    case "payprop-unsubmit":
      return st !== "waiting" ? s : put({ ...p, submitted: null });
    case "payprop-decide": {
      // A decline needs its reason; a sign-off keeps none.
      const declined = a.verdict === "declined";
      return a.stamp.role !== "gm" || st !== "waiting" ||
        (declined && !isDeclineReason(a.reason)) ? s
        : put({ ...p, decision: { ...a.stamp, verdict: a.verdict,
          reason: declined ? cleanReason(a.reason) : "" } });
    }
    case "payprop-undecide":
      return p.decision === null || p.booked !== null ? s
        : put({ ...p, decision: null });
    case "payprop-book":
      return a.stamp.role !== "hr" || st !== "signed" ? s
        : put({ ...p, booked: a.stamp });
    case "payprop-unbook":
      return p.booked === null ? s : put({ ...p, booked: null });
  }
}
