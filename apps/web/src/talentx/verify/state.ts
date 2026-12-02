import type { Role } from "../../demo/state";
import { applyEvent, foldEvents, liveOf, type Op, type VerifyStamp,
  type VerifyEvent } from "./model";
import { SEED_EVENTS } from "./seed";

/**
 * Background-check cases as an append-only event log: every step names
 * who, their role and the demo's date, and has an undo (it takes back
 * the case's latest live step). A refused step returns the same state
 * object, so no audit line is written for it.
 */
export interface BgCheckSlice { verifyLog: VerifyEvent[];
  verifyNext: number }

export const BGCHECK_INITIAL: BgCheckSlice = { verifyLog: [],
  verifyNext: 1 };

type St = VerifyStamp;
export type BgCheckAction =
  | { type: "verify-open"; candidateId: string; checks: string[]; st: St }
  | { type: "verify-consent"; caseId: string; date: string; note: string;
    st: St }
  | { type: "verify-start"; caseId: string; st: St }
  | { type: "verify-doc"; caseId: string; docId: string;
    step: "requested" | "received" | "checked"; st: St }
  | { type: "verify-send"; caseId: string; st: St }
  | { type: "verify-result"; caseId: string; check: string; st: St }
  | { type: "verify-decide"; caseId: string; verdict: "cleared" | "held";
    reason: string; st: St }
  | { type: "verify-signoff"; caseId: string;
    verdict: "signed" | "declined"; reason: string; st: St }
  | { type: "verify-close"; caseId: string; st: St }
  | { type: "verify-retention"; months: number; st: St }
  | { type: "verify-type-on"; id: string; on: boolean; st: St }
  | { type: "verify-type-add"; name: string; st: St }
  | { type: "verify-undo"; caseId: string; st: St };

export const BGCHECK_TYPES = {
  "verify-open": true, "verify-consent": true, "verify-start": true,
  "verify-doc": true, "verify-send": true, "verify-result": true,
  "verify-decide": true, "verify-signoff": true, "verify-close": true,
  "verify-retention": true, "verify-type-on": true,
  "verify-type-add": true, "verify-undo": true,
} as const;

export const SETTINGS_CASE = "settings";

function opOf(a: BgCheckAction, seq: number): { caseId: string; op: Op } {
  switch (a.type) {
    case "verify-open": return { caseId: `ver-${seq}`, op: { k: "open",
      candidateId: a.candidateId, checks: a.checks } };
    case "verify-consent": return { caseId: a.caseId, op: { k: "consent",
      date: a.date, note: a.note } };
    case "verify-start": return { caseId: a.caseId, op: { k: "start" } };
    case "verify-doc": return { caseId: a.caseId, op: { k: "doc",
      docId: a.docId, step: a.step } };
    case "verify-send": return { caseId: a.caseId, op: { k: "send" } };
    case "verify-result": return { caseId: a.caseId, op: { k: "result",
      check: a.check } };
    case "verify-decide": return { caseId: a.caseId, op: { k: "decide",
      verdict: a.verdict, reason: a.reason } };
    case "verify-signoff": return { caseId: a.caseId, op: { k: "signoff",
      verdict: a.verdict, reason: a.reason } };
    case "verify-close": return { caseId: a.caseId, op: { k: "close" } };
    case "verify-retention": return { caseId: SETTINGS_CASE,
      op: { k: "retention", months: a.months } };
    case "verify-type-on": return { caseId: SETTINGS_CASE,
      op: { k: "type-on", id: a.id, on: a.on } };
    case "verify-type-add": return { caseId: SETTINGS_CASE,
      op: { k: "type-add", id: `custom-${seq}`, name: a.name } };
    case "verify-undo": return { caseId: a.caseId,
      op: { k: "undo", of: 0 } };
  }
}

export function reduceBgCheck<S extends BgCheckSlice>(s: S,
  a: BgCheckAction): S {
  const seq = s.verifyNext;
  const { caseId, op } = opOf(a, seq);
  const base = [...SEED_EVENTS, ...s.verifyLog];
  let ev: VerifyEvent = { seq, caseId, by: a.st.by, role: a.st.role,
    on: a.st.on, op };
  if (a.type === "verify-undo") {
    const mine = liveOf(s.verifyLog).filter((e) => e.caseId === caseId);
    const last = mine[mine.length - 1];
    if (last === undefined || last.role !== a.st.role) return s;
    ev = { ...ev, op: { k: "undo", of: last.seq } };
    const before = foldEvents(base).skipped;
    if (foldEvents([...base, ev]).skipped !== before) return s;
  } else {
    const { fold } = foldEvents(base);
    if (applyEvent(fold, ev) === null) return s;
  }
  return { ...s, verifyLog: [...s.verifyLog, ev], verifyNext: seq + 1 };
}

export const stampOf = (by: string, role: Role, on: string): VerifyStamp =>
  ({ by, role, on });
