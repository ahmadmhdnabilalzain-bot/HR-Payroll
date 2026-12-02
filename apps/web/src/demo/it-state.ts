/**
 * IT requests during the demo (owner's request). One append-only log of
 * what IT and the people around a request did: a status, a technician,
 * a device given, a note, a reminder, an escalation, a return, stock
 * received. Everything else (the status a request is in, the stock
 * left, the equipment a person holds, the history) is worked out from
 * the log and the request catalogue's own marks (src/it/model.ts), so
 * an undo is simply taking the entry off again.
 */
import { cleanReason, isDeclineReason } from "./decline-reason";

export type ItStatus = "waiting-signoff" | "ready-to-order" | "ordered" |
  "ready-to-collect" | "delivered" | "declined";

interface Base {
  seq: number;
  /** The request (`ask-<n>`); empty for stock received. */
  askId: string;
  by: string;
  /** ISO: the demo's today. */
  on: string;
}

export type ItEvent = Base & (
  | { kind: "status"; status: ItStatus; expected: string | null;
    reason: string | null }
  | { kind: "tech"; techId: string }
  | { kind: "device"; tag: string; serial: string; modelId: string;
    auto: boolean }
  | { kind: "note"; text: string }
  | { kind: "remind"; toId: string; auto: boolean }
  | { kind: "escalate"; toId: string }
  | { kind: "return"; tag: string }
  | { kind: "restock"; modelId: string; qty: number });

type Drop<E> = E extends ItEvent ? Omit<E, "seq"> : never;
export type ItDraft = Drop<ItEvent>;

export interface ItSlice {
  itLog: ItEvent[];
  /** Counter for seq: made in the reducer (StrictMode safe). */
  nextIt: number;
}

export type ItAction =
  | { type: "it-log"; event: ItDraft }
  | { type: "it-unlog"; seq: number };

export const IT_INITIAL: ItSlice = { itLog: [], nextIt: 1 };

export function reduceIt<S extends ItSlice>(s: S, a: ItAction): S {
  switch (a.type) {
    case "it-log":
      // A decline is recorded only with its reason (decline-reason.ts).
      if (a.event.kind === "status" && a.event.status === "declined") {
        if (!isDeclineReason(a.event.reason)) return s;
        return { ...s, itLog: [...s.itLog, { ...a.event,
          reason: cleanReason(a.event.reason), seq: s.nextIt } as ItEvent],
        nextIt: s.nextIt + 1 };
      }
      return { ...s, itLog: [...s.itLog, { ...a.event,
        seq: s.nextIt } as ItEvent], nextIt: s.nextIt + 1 };
    case "it-unlog":
      return { ...s, itLog: s.itLog.filter((e) => e.seq !== a.seq) };
  }
}
