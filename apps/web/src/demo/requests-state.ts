import { cleanReason, isDeclineReason } from "./decline-reason";
import type { Role } from "./state";

/**
 * Decisions, new requests and replies on the requests screens
 * (profile changes, travel, the help desk, access requests) and the
 * approval splits and resets. One slice in the demo store, like
 * papers-state.ts: every entry names who did it, in which role and on
 * which demo date, and has an undo.
 */
export interface ReqStep {
  /** The new status word key, e.g. "done", "declined", "booked". */
  status: string;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
  /** A reason or a note the person typed; may be empty. */
  note: string;
}

export type ReqKind = "profile" | "travel" | "ticket" | "access";

export interface ReqMade {
  id: string;
  kind: ReqKind;
  employeeId: string;
  raisedOn: string;
  /** What the form held, by field key. */
  values: Record<string, string>;
  by: string;
  role: Role;
}

export interface ReqReply {
  id: string;
  ticketId: string;
  from: "employee" | "hr";
  byId: string;
  role: Role;
  on: string;
  text: string;
}

export interface ApprStamp {
  by: string;
  role: Role;
  on: string;
  reason: string;
  /** A split names the second checker. */
  secondId: string | null;
}

export interface RequestsSlice {
  /** Record id to the latest step taken on it. */
  reqSteps: Record<string, ReqStep>;
  reqMade: ReqMade[];
  reqReplies: ReqReply[];
  /** Approval id to who sent it back to waiting. */
  apprResets: Record<string, ApprStamp>;
  /** Approval id to who split it between two checkers. */
  apprSplits: Record<string, ApprStamp>;
  /** Counter for ids: made in the reducer, so StrictMode stays sound. */
  nextReq: number;
  /** Access request id to its signatures so far, in order (line
   * manager, HR, IT: access-chain.ts). Append only; undo drops the last. */
  reqChain: Record<string, ReqStep[]>;
}

export type RequestsAction =
  | { type: "req-step"; id: string; step: ReqStep }
  /** A decline is recorded only with its reason in the step's note. */
  | { type: "req-decline"; id: string; step: ReqStep }
  | { type: "req-undo"; id: string }
  /** The person took a waiting change back (to send a replacement). */
  | { type: "req-withdraw"; id: string; step: ReqStep; employeeId: string;
    field: string }
  | { type: "req-new"; draft: Omit<ReqMade, "id"> }
  | { type: "req-new-undo"; id: string }
  | { type: "req-reply"; draft: Omit<ReqReply, "id"> }
  | { type: "req-reply-undo"; id: string }
  | { type: "appr-reset"; id: string; stamp: ApprStamp }
  | { type: "appr-reset-undo"; id: string }
  | { type: "appr-split"; id: string; stamp: ApprStamp }
  | { type: "appr-split-undo"; id: string }
  | { type: "req-chain-step"; id: string; step: ReqStep }
  | { type: "req-chain-undo"; id: string };

export const REQUESTS_INITIAL: RequestsSlice = { reqSteps: {},
  reqMade: [], reqReplies: [], apprResets: {}, apprSplits: {},
  nextReq: 1, reqChain: {} };

const PREFIX: Record<ReqKind, string> = { profile: "pc", travel: "tv",
  ticket: "tk", access: "ar" };

function without<T>(r: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _gone, ...rest } = r;
  return rest;
}

export function reduceRequests<S extends RequestsSlice>(s: S,
  a: RequestsAction): S {
  switch (a.type) {
    case "req-step":
      return { ...s, reqSteps: { ...s.reqSteps, [a.id]: a.step } };
    case "req-decline":
      // The one rule for every decline: no valid reason, no decline.
      if (!isDeclineReason(a.step.note)) return s;
      return { ...s, reqSteps: { ...s.reqSteps, [a.id]: { ...a.step,
        note: cleanReason(a.step.note) } } };
    case "req-undo": return { ...s, reqSteps: without(s.reqSteps, a.id) };
    case "req-withdraw":
      return { ...s, reqSteps: { ...s.reqSteps, [a.id]: a.step } };
    case "req-new":
      return { ...s, reqMade: [{ ...a.draft,
        id: `${PREFIX[a.draft.kind]}-new-${String(s.nextReq)}` },
      ...s.reqMade], nextReq: s.nextReq + 1 };
    case "req-new-undo":
      return { ...s, reqMade: s.reqMade.filter((x) => x.id !== a.id),
        reqSteps: without(s.reqSteps, a.id),
        reqChain: without(s.reqChain, a.id) };
    case "req-reply":
      return { ...s, reqReplies: [...s.reqReplies, { ...a.draft,
        id: `rp-${String(s.nextReq)}` }], nextReq: s.nextReq + 1 };
    case "req-reply-undo":
      return { ...s, reqReplies: s.reqReplies.filter((x) =>
        x.id !== a.id) };
    case "appr-reset":
      return { ...s, apprResets: { ...s.apprResets, [a.id]: a.stamp } };
    case "appr-reset-undo":
      return { ...s, apprResets: without(s.apprResets, a.id) };
    case "appr-split":
      return { ...s, apprSplits: { ...s.apprSplits, [a.id]: a.stamp } };
    case "appr-split-undo":
      return { ...s, apprSplits: without(s.apprSplits, a.id) };
    case "req-chain-step": {
      // A decline is recorded only with its reason, kept as the note.
      if (a.step.status === "declined") {
        if (!isDeclineReason(a.step.note)) return s;
        return { ...s, reqChain: { ...s.reqChain,
          [a.id]: [...(s.reqChain[a.id] ?? []), { ...a.step,
            note: cleanReason(a.step.note) }] } };
      }
      return { ...s, reqChain: { ...s.reqChain,
        [a.id]: [...(s.reqChain[a.id] ?? []), a.step] } };
    }
    case "req-chain-undo": {
      const left = (s.reqChain[a.id] ?? []).slice(0, -1);
      return { ...s, reqChain: left.length === 0 ? without(s.reqChain, a.id)
        : { ...s.reqChain, [a.id]: left } };
    }
  }
}
