import type { Fils } from "@payroll/engine";
import type {
  ProAskKind,
  ProCompany,
  ProFeeKind,
  ProUrgency,
} from "./data/pro-types";
import { isValidIsoDate } from "@payroll/engine";
import { billOf, world } from "../payables/world";
import type { PayablesSlice } from "../payables/model";
import type { Role } from "./state";
import { cleanReason, isDeclineReason } from "./decline-reason";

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
  /** A decline's reason (decline-reason.ts); none on a sent answer. */
  reason?: string;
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
  /** Days the PRO promises the work will take, counted from the day
   * Finance accepts the quotation (LEDGER 24df); null on an invoice, or
   * when HR attached the quotation from a document that did not say. */
  days: number | null;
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
  /** Closing only: the paper's new end date, written to its row. */
  expiresOn?: string;
}

/** Finance's own acceptance of a quotation as quoted (not HR's). */
export interface ProFinance extends ProDecision { n: number }

/** The quotation reached payables as a bill on this case reference. */
export interface ProHandoff {
  n: number;
  caseId: string;
  quoteId: string;
  supplierId: string;
  billId: string;
  by: string;
  role: Role;
  on: string;
}

export type PayMethod = "transfer" | "cheque";

/** How it was paid, once payables shows the bill paid. */
export interface ProPayment {
  n: number;
  caseId: string;
  method: PayMethod;
  /** The cheque number, "" for a bank transfer. */
  chequeNo: string;
  /** The copy of the cheque (a name and size only), or null. */
  chequeFile: { name: string; size: string } | null;
  by: string;
  role: Role;
  on: string;
}

/** A paper's new end date, written back when its case closed. */
export interface ProRenewal {
  caseId: string;
  rowId: string;
  expiresOn: string;
  by: string;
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
  /** Quotation id to Finance's own acceptance. */
  proFinance: Record<string, ProFinance>;
  /** Case id to the payable made from its quotation. */
  proHandoffs: Record<string, ProHandoff>;
  /** Case id to how it was paid. */
  proPayments: Record<string, ProPayment>;
  /** Paper (expiry row) id to the new end date its case wrote back. */
  proRenewed: Record<string, ProRenewal>;
  /** Counter for ids and case numbers (made in the reducer). */
  nextPro: number;
}

export type ProAction =
  | { type: "pro-share"; draft: ProCaseDraft }
  | { type: "pro-unshare"; caseId: string }
  | { type: "pro-seen"; caseId: string; on: string }
  | { type: "pro-say"; msg: Omit<ProMessage, "id"> }
  | { type: "pro-ask"; ask: Omit<ProRequest, "id"> }
  | { type: "pro-answer"; answer: ProAnswer }
  | { type: "pro-unanswer"; requestId: string }
  | { type: "pro-quote"; quote: Omit<ProQuote, "id"> }
  | { type: "pro-decide"; decision: ProDecision }
  | { type: "pro-undecide"; quoteId: string }
  | { type: "pro-move"; move: Omit<ProMove, "id"> }
  | { type: "pro-unmove"; id: string }
  | { type: "pro-fin-decide"; decision: ProDecision }
  | { type: "pro-fin-undecide"; quoteId: string }
  | { type: "pro-handoff"; handoff: Omit<ProHandoff, "n"> }
  | { type: "pro-unhandoff"; caseId: string }
  | { type: "pro-pay"; payment: Omit<ProPayment, "n"> }
  | { type: "pro-unpay"; caseId: string }
  | { type: "pro-set"; pro: ProCompany | "none" | null };

export const PRO_INITIAL: ProSlice = { proAssigned: null, proCases: [],
  proSeen: {}, proMessages: [], proRequests: [], proAnswers: {},
  proQuotes: [], proDecisions: {}, proMoves: [], proFinance: {},
  proHandoffs: {}, proPayments: {}, proRenewed: {}, nextPro: 1 };

function without<T>(r: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _gone, ...rest } = r;
  return rest;
}

/** The id the next record gets. */
export const proIdOf = (s: ProSlice, prefix: string): string =>
  `${prefix}-${s.nextPro}`;

/** A decline needs a valid reason; a sign-off carries none. */
const decisionOk = (d: ProDecision): boolean =>
  d.outcome === "signed-off" || isDeclineReason(d.reason);
const keptDecision = (d: ProDecision): ProDecision =>
  d.outcome === "signed-off" ? { ...d, reason: "" }
    : { ...d, reason: cleanReason(d.reason) };
const answerOk = (a: ProAnswer): boolean =>
  a.outcome === "sent" || isDeclineReason(a.reason);
const keptAnswer = (a: ProAnswer): ProAnswer =>
  a.outcome === "sent" ? a
    : { ...a, reason: cleanReason(a.reason ?? "") };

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

/** The quotation HR signed off, if any (the one that is paid). */
export const acceptedQuote = (s: ProSlice, caseId: string)
  : ProQuote | undefined => [...s.proQuotes].reverse().find((q) =>
  q.caseId === caseId && q.kind === "quotation" &&
  s.proDecisions[q.id]?.outcome === "signed-off");

/** Has Finance accepted it as quoted? */
export const financeAccepted = (s: ProSlice, quoteId: string): boolean =>
  s.proFinance[quoteId]?.outcome === "signed-off";

/**
 * What still stops a case closing (LEDGER 24df): once a quotation is
 * accepted, Finance accepts it, it is handed to payables, paid and
 * invoiced, and HR signs the invoice off. Codes, never words; the
 * screens say them in the reader's language.
 */
export function closeGaps(s: ProSlice, caseId: string): string[] {
  const q = acceptedQuote(s, caseId);
  if (q === undefined) return [];
  const out: string[] = [];
  if (!financeAccepted(s, q.id)) out.push("finance");
  if (s.proHandoffs[caseId] === undefined) out.push("handoff");
  if (s.proPayments[caseId] === undefined) out.push("payment");
  if (!s.proQuotes.some((x) => x.caseId === caseId && x.kind === "invoice"
    && s.proDecisions[x.id]?.outcome === "signed-off")) out.push("invoice");
  return out;
}

/** May the PRO share the invoice now? The quotation is accepted by HR
 * and Finance and the PRO says the work is done (the second link). */
export function invoiceReady(s: ProSlice, caseId: string): boolean {
  const q = acceptedQuote(s, caseId);
  return q !== undefined && financeAccepted(s, q.id) &&
    hasMove(s, caseId, "returned");
}

/** A promised duration is a whole number of days, 1 to 365. */
export const daysOk = (n: number | null): n is number =>
  n !== null && Number.isInteger(n) && n >= 1 && n <= 365;

export function reducePro<S extends ProSlice & PayablesSlice>(s: S,
  a: ProAction): S {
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
      const fin = { ...s.proFinance };
      quotes.forEach((id) => delete fin[id]);
      const renewed = Object.fromEntries(Object.entries(s.proRenewed)
        .filter(([, r]) => r.caseId !== a.caseId));
      return { ...s, proAnswers: answers, proDecisions: decisions,
        proFinance: fin, proHandoffs: without(s.proHandoffs, a.caseId),
        proPayments: without(s.proPayments, a.caseId), proRenewed: renewed,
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
    case "pro-ask": {
      const detail = a.ask.detail.trim();
      return !open(s, a.ask.caseId) || detail === "" ? s
        : { ...s, nextPro: next, proRequests: [...s.proRequests,
          { ...a.ask, detail, id: `pr-${s.nextPro}` }] };
    }
    case "pro-answer": {
      const r = s.proRequests.find((x) => x.id === a.answer.requestId);
      return r === undefined || !open(s, r.caseId) ||
        s.proAnswers[r.id] !== undefined || !answerOk(a.answer) ? s
        : { ...s, proAnswers: { ...s.proAnswers, [r.id]: keptAnswer(
          a.answer) } };
    }
    case "pro-unanswer":
      return s.proAnswers[a.requestId] === undefined ? s
        : { ...s, proAnswers: without(s.proAnswers, a.requestId) };
    case "pro-quote": {
      const q = a.quote;
      const pending = s.proQuotes.some((x) => x.caseId === q.caseId &&
        s.proDecisions[x.id] === undefined);
      const paid = acceptedQuote(s, q.caseId);
      // A quotation carries its promised days; the invoice comes on the
      // second link, once the work is done, after both acceptances.
      const kindOk = q.kind === "quotation"
        ? (paid === undefined || s.proFinance[paid.id]?.outcome ===
          "declined") && (q.days === null || daysOk(q.days))
        : q.days === null && invoiceReady(s, q.caseId);
      return !open(s, q.caseId) || pending || q.total <= 0n || !kindOk ||
        q.fileName.trim() === "" ? s
        : { ...s, nextPro: next, proQuotes: [...s.proQuotes,
          { ...q, id: `pq-${s.nextPro}` }] };
    }
    case "pro-decide": {
      const caseId = caseOfQuote(s, a.decision.quoteId);
      return caseId === undefined || !open(s, caseId) ||
        s.proDecisions[a.decision.quoteId] !== undefined ||
        !decisionOk(a.decision) ? s
        : { ...s, proDecisions: { ...s.proDecisions,
          [a.decision.quoteId]: keptDecision(a.decision) } };
    }
    case "pro-undecide": {
      const caseId = caseOfQuote(s, a.quoteId);
      return caseId === undefined || !open(s, caseId) ||
        s.proDecisions[a.quoteId] === undefined ||
        s.proFinance[a.quoteId] !== undefined ? s
        : { ...s, proDecisions: without(s.proDecisions, a.quoteId) };
    }
    case "pro-move": {
      const m = a.move;
      if (!open(s, m.caseId) || hasMove(s, m.caseId, m.step)) return s;
      if (m.step === "returned" && !hasMove(s, m.caseId, "in-progress")) {
        return s;
      }
      if (m.step !== "closed") {
        return { ...s, nextPro: next, proMoves: [...s.proMoves,
          { ...m, id: `pv-${s.nextPro}` }] };
      }
      const c = s.proCases.find((x) => x.id === m.caseId);
      const day = m.expiresOn ?? "";
      if (c === undefined || m.by !== "hr" ||
        !hasMove(s, m.caseId, "returned") || !isValidIsoDate(day) ||
        day <= m.on || closeGaps(s, m.caseId).length > 0) return s;
      return { ...s, nextPro: next, proMoves: [...s.proMoves,
        { ...m, id: `pv-${s.nextPro}` }],
      proRenewed: { ...s.proRenewed, [c.rowId]: { caseId: c.id,
        rowId: c.rowId, expiresOn: day, by: m.who, on: m.on } } };
    }
    case "pro-unmove": {
      const m = s.proMoves.find((x) => x.id === a.id);
      const last = m === undefined ? undefined : [...s.proMoves].reverse()
        .find((x) => x.caseId === m.caseId);
      if (m === undefined || last?.id !== m.id) return s;
      const c = s.proCases.find((x) => x.id === m.caseId);
      return { ...s, proMoves: s.proMoves.filter((x) => x.id !== a.id),
        proRenewed: m.step === "closed" && c !== undefined
          ? without(s.proRenewed, c.rowId) : s.proRenewed };
    }
    case "pro-fin-decide": {
      const d = a.decision;
      const caseId = caseOfQuote(s, d.quoteId);
      const q = s.proQuotes.find((x) => x.id === d.quoteId);
      const hr = s.proDecisions[d.quoteId];
      return caseId === undefined || !open(s, caseId) ||
        q?.kind !== "quotation" || hr?.outcome !== "signed-off" ||
        hr.by === d.by || s.proFinance[d.quoteId] !== undefined ||
        !decisionOk(d) ? s
        : { ...s, nextPro: next, proFinance: { ...s.proFinance,
          [d.quoteId]: { ...keptDecision(d), n: s.nextPro } } };
    }
    case "pro-fin-undecide": {
      const caseId = caseOfQuote(s, a.quoteId);
      return caseId === undefined || !open(s, caseId) ||
        s.proFinance[a.quoteId] === undefined ||
        acceptedQuote(s, caseId)?.id !== a.quoteId ||
        s.proQuotes.some((x) => x.caseId === caseId && x.kind ===
          "quotation" && s.proDecisions[x.id] === undefined) ||
        s.proHandoffs[caseId] !== undefined ? s
        : { ...s, proFinance: without(s.proFinance, a.quoteId) };
    }
    case "pro-handoff": {
      const h = a.handoff;
      const q = s.proQuotes.find((x) => x.id === h.quoteId);
      return q === undefined || q.caseId !== h.caseId ||
        billOf(world(s.payables), h.billId) === undefined ||
        !open(s, h.caseId) || !financeAccepted(s, q.id) ||
        s.proHandoffs[h.caseId] !== undefined ||
        h.billId === "" || h.supplierId === "" ? s
        : { ...s, nextPro: next, proHandoffs: { ...s.proHandoffs,
          [h.caseId]: { ...h, n: s.nextPro } } };
    }
    case "pro-unhandoff": {
      // A bill payables declined is taken off the case so it can be sent
      // again; a paid or still live bill stays.
      const h = s.proHandoffs[a.caseId];
      const bill = h === undefined ? undefined
        : billOf(world(s.payables), h.billId);
      return h === undefined || !open(s, a.caseId) ||
        s.proPayments[a.caseId] !== undefined ||
        (bill !== undefined && bill.state !== "declined") ? s
        : { ...s, proHandoffs: without(s.proHandoffs, a.caseId) };
    }
    case "pro-pay": {
      const p = a.payment;
      const h = s.proHandoffs[p.caseId];
      const bill = h === undefined ? undefined
        : billOf(world(s.payables), h.billId);
      const cheque = p.method === "cheque";
      return h === undefined || !open(s, p.caseId) ||
        s.proPayments[p.caseId] !== undefined || bill?.state !== "paid" ||
        !isValidIsoDate(p.on) ||
        (cheque ? p.chequeNo.trim().length < 4 || p.chequeFile === null
          : p.chequeNo !== "" || p.chequeFile !== null) ? s
        : { ...s, nextPro: next, proPayments: { ...s.proPayments,
          [p.caseId]: { ...p, chequeNo: p.chequeNo.trim(),
            n: s.nextPro } } };
    }
    case "pro-unpay": {
      const free = !s.proQuotes.some((x) => x.caseId === a.caseId &&
        x.kind === "invoice");
      return !open(s, a.caseId) || s.proPayments[a.caseId] === undefined ||
        !free ? s : { ...s, proPayments: without(s.proPayments, a.caseId) };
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
