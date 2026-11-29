import type { Fils } from "@payroll/engine";
import type {
  ProAskKind,
  ProCompany,
  ProFeeKind,
  ProUrgency,
} from "./data/pro-types";
import type { Role } from "./state";

/**
 * The PRO desk: what is done during the demo when HR shares a paper
 * with the external PRO and the PRO answers from the link. One slice,
 * like expiry-state.ts. Nothing is sent: every record is in memory
 * and every step has an undo. Nothing here is a decision counted in
 * "Waiting for a decision", and no amount is ever written to the audit
 * trail. Files are names and sizes only, never bytes.
 *
 * An illegal or repeated move returns the same state, so the provider
 * adds no audit line for it (it skips an unchanged state).
 */

/** A PRO's step, in the order a case runs. */
export type MoveStep = "in-progress" | "returned" | "closed";

export interface ProCase {
  id: string;
  /** The case number: the counter when it was shared. */
  seq: number;
  token: string;
  ref: string;
  rowId: string;
  /** The firm as assigned when the case was shared. */
  pro: ProCompany;
  sharedBy: string;
  sharedRole: Role;
  sharedOn: string;
  note: string;
  deadline: string;
  urgency: ProUrgency;
  requestType: string;
}

export type ProCaseDraft = Omit<ProCase, "id">;

export interface ProMessage {
  id: string;
  caseId: string;
  from: "pro" | "hr";
  /** The name shown: the PRO's firm or the HR person. */
  who: string;
  text: string;
  on: string;
}

export interface ProRequest {
  id: string;
  caseId: string;
  kind: ProAskKind;
  detail: string;
  who: string;
  on: string;
}

export interface ProAnswer {
  requestId: string;
  outcome: "sent" | "declined";
  by: string;
  role: Role;
  on: string;
  note: string;
  /** The file HR sent (a name only), or null when declined. */
  fileName: string | null;
}

export interface ProQuote {
  id: string;
  caseId: string;
  kind: "quotation" | "invoice";
  fees: Record<ProFeeKind, Fils>;
  total: Fils;
  description: string;
  validUntil: string;
  fileName: string;
  fileSize: string;
  who: string;
  on: string;
}

export interface ProDecision {
  quoteId: string;
  outcome: "signed-off" | "declined";
  by: string;
  role: Role;
  on: string;
  reason: string;
}

export interface ProMove {
  id: string;
  caseId: string;
  step: MoveStep;
  by: "pro" | "hr";
  who: string;
  on: string;
}

export interface ProSlice {
  /** The firm HR assigned in Setup; null is the data's default and
   * "none" is a company with no PRO (sharing is switched off). */
  proAssigned: ProCompany | "none" | null;
  proCases: ProCase[];
  /** Case id to the day the PRO first opened the link. */
  proSeen: Record<string, string>;
  proMessages: ProMessage[];
  proRequests: ProRequest[];
  proAnswers: Record<string, ProAnswer>;
  proQuotes: ProQuote[];
  proDecisions: Record<string, ProDecision>;
  proMoves: ProMove[];
  /** Counter for ids and case numbers (made in the reducer). */
  nextPro: number;
}

export type ProAction =
  | { type: "pro-share"; draft: ProCaseDraft }
  | { type: "pro-unshare"; caseId: string }
  | { type: "pro-seen"; caseId: string; on: string }
  | { type: "pro-say"; msg: Omit<ProMessage, "id"> }
  | { type: "pro-unsay"; id: string }
  | { type: "pro-ask"; ask: Omit<ProRequest, "id"> }
  | { type: "pro-unask"; id: string }
  | { type: "pro-answer"; answer: ProAnswer }
  | { type: "pro-unanswer"; requestId: string }
  | { type: "pro-quote"; quote: Omit<ProQuote, "id"> }
  | { type: "pro-unquote"; id: string }
  | { type: "pro-decide"; decision: ProDecision }
  | { type: "pro-undecide"; quoteId: string }
  | { type: "pro-move"; move: Omit<ProMove, "id"> }
  | { type: "pro-unmove"; id: string }
  | { type: "pro-set"; pro: ProCompany | "none" | null };

export const PRO_INITIAL: ProSlice = { proAssigned: null, proCases: [],
  proSeen: {}, proMessages: [], proRequests: [], proAnswers: {},
  proQuotes: [], proDecisions: {}, proMoves: [], nextPro: 1 };

function without<T>(r: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _gone, ...rest } = r;
  return rest;
}

/** The id the next record gets. */
export const proIdOf = (s: ProSlice, prefix: string): string =>
  `${prefix}-${s.nextPro}`;

const isClosed = (s: ProSlice, caseId: string): boolean =>
  s.proMoves.some((m) => m.caseId === caseId && m.step === "closed");

const hasMove = (s: ProSlice, caseId: string, step: MoveStep): boolean =>
  s.proMoves.some((m) => m.caseId === caseId && m.step === step);

/** A case that exists and is still open to changes. */
const open = (s: ProSlice, caseId: string): boolean =>
  s.proCases.some((c) => c.id === caseId) && !isClosed(s, caseId);

/** The case a quote or request belongs to. */
const caseOfQuote = (s: ProSlice, quoteId: string): string | undefined =>
  s.proQuotes.find((q) => q.id === quoteId)?.caseId;

export function reducePro<S extends ProSlice>(s: S, a: ProAction): S {
  const next = s.nextPro + 1;
  switch (a.type) {
    case "pro-share": {
      const d = a.draft;
      const busy = s.proCases.some((c) => c.rowId === d.rowId &&
        !isClosed(s, c.id));
      if (busy || d.seq !== s.nextPro) return s;
      return { ...s, nextPro: next,
        proCases: [...s.proCases, { ...d, id: `pc-${s.nextPro}` }] };
    }
    case "pro-unshare": {
      if (!s.proCases.some((c) => c.id === a.caseId)) return s;
      const reqs = s.proRequests.filter((r) => r.caseId === a.caseId)
        .map((r) => r.id);
      const quotes = s.proQuotes.filter((q) => q.caseId === a.caseId)
        .map((q) => q.id);
      const answers = { ...s.proAnswers };
      reqs.forEach((id) => delete answers[id]);
      const decisions = { ...s.proDecisions };
      quotes.forEach((id) => delete decisions[id]);
      return { ...s, proAnswers: answers, proDecisions: decisions,
        proCases: s.proCases.filter((c) => c.id !== a.caseId),
        proSeen: without(s.proSeen, a.caseId),
        proMessages: s.proMessages.filter((m) => m.caseId !== a.caseId),
        proRequests: s.proRequests.filter((r) => r.caseId !== a.caseId),
        proQuotes: s.proQuotes.filter((q) => q.caseId !== a.caseId),
        proMoves: s.proMoves.filter((m) => m.caseId !== a.caseId) };
    }
    case "pro-seen":
      return !open(s, a.caseId) || s.proSeen[a.caseId] !== undefined ? s
        : { ...s, proSeen: { ...s.proSeen, [a.caseId]: a.on } };
    case "pro-say": {
      const text = a.msg.text.trim();
      return !open(s, a.msg.caseId) || text === "" ? s
        : { ...s, nextPro: next, proMessages: [...s.proMessages,
          { ...a.msg, text, id: `pm-${s.nextPro}` }] };
    }
    case "pro-unsay":
      return s.proMessages.some((m) => m.id === a.id)
        ? { ...s, proMessages: s.proMessages.filter((m) => m.id !== a.id) }
        : s;
    case "pro-ask": {
      const detail = a.ask.detail.trim();
      return !open(s, a.ask.caseId) || detail === "" ? s
        : { ...s, nextPro: next, proRequests: [...s.proRequests,
          { ...a.ask, detail, id: `pr-${s.nextPro}` }] };
    }
    case "pro-unask": {
      const r = s.proRequests.find((x) => x.id === a.id);
      return r === undefined || s.proAnswers[a.id] !== undefined ? s
        : { ...s, proRequests: s.proRequests.filter((x) => x.id !== a.id) };
    }
    case "pro-answer": {
      const r = s.proRequests.find((x) => x.id === a.answer.requestId);
      return r === undefined || !open(s, r.caseId) ||
        s.proAnswers[r.id] !== undefined ? s
        : { ...s, proAnswers: { ...s.proAnswers, [r.id]: a.answer } };
    }
    case "pro-unanswer":
      return s.proAnswers[a.requestId] === undefined ? s
        : { ...s, proAnswers: without(s.proAnswers, a.requestId) };
    case "pro-quote": {
      const q = a.quote;
      const pending = s.proQuotes.some((x) => x.caseId === q.caseId &&
        s.proDecisions[x.id] === undefined);
      return !open(s, q.caseId) || pending || q.total <= 0n ||
        q.fileName.trim() === "" ? s
        : { ...s, nextPro: next, proQuotes: [...s.proQuotes,
          { ...q, id: `pq-${s.nextPro}` }] };
    }
    case "pro-unquote": {
      const q = s.proQuotes.find((x) => x.id === a.id);
      return q === undefined || s.proDecisions[q.id] !== undefined ? s
        : { ...s, proQuotes: s.proQuotes.filter((x) => x.id !== a.id) };
    }
    case "pro-decide": {
      const caseId = caseOfQuote(s, a.decision.quoteId);
      return caseId === undefined || !open(s, caseId) ||
        s.proDecisions[a.decision.quoteId] !== undefined ? s
        : { ...s, proDecisions: { ...s.proDecisions,
          [a.decision.quoteId]: a.decision } };
    }
    case "pro-undecide": {
      const caseId = caseOfQuote(s, a.quoteId);
      return caseId === undefined || !open(s, caseId) ||
        s.proDecisions[a.quoteId] === undefined ? s
        : { ...s, proDecisions: without(s.proDecisions, a.quoteId) };
    }
    case "pro-move": {
      const m = a.move;
      if (!open(s, m.caseId) || hasMove(s, m.caseId, m.step)) return s;
      if (m.step === "returned" && !hasMove(s, m.caseId, "in-progress")) {
        return s;
      }
      if (m.step === "closed" && (m.by !== "hr" ||
        !hasMove(s, m.caseId, "returned"))) return s;
      return { ...s, nextPro: next, proMoves: [...s.proMoves,
        { ...m, id: `pv-${s.nextPro}` }] };
    }
    case "pro-unmove": {
      const m = s.proMoves.find((x) => x.id === a.id);
      const last = m === undefined ? undefined : [...s.proMoves].reverse()
        .find((x) => x.caseId === m.caseId);
      return m === undefined || last?.id !== m.id ? s
        : { ...s, proMoves: s.proMoves.filter((x) => x.id !== a.id) };
    }
    case "pro-set": {
      const x = a.pro;
      const y = s.proAssigned;
      const same = x === y || (typeof x === "object" && x !== null &&
        typeof y === "object" && y !== null && x.id === y.id &&
        x.name === y.name && x.contactName === y.contactName &&
        x.email === y.email);
      return same ? s : { ...s, proAssigned: a.pro };
    }
  }
}
