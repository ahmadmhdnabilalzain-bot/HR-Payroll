import type { ChangeNote, FraudOutcome, StepChannel, StepKind }
  from "../../demo/data/governance-types";
import { cleanReason, isDeclineReason } from "../../demo/decline-reason";

/**
 * Governance during the demo (spec 0). One append-only log of what
 * people did. Everything else (a finding's state, a request's stage, a
 * reroute, a setting) is worked out from the seed and this log, so an
 * undo is taking the entry off. Its own slice: nothing here is an
 * approval, so HR's "Waiting for a decision" never moves, and no pay
 * figure is read from or written to it.
 */

interface Base {
  seq: number;
  by: string;
  /** ISO: the demo's today. */
  on: string;
}

export interface StepDraft {
  kind: StepKind;
  /** The person the change or payment is for. */
  personId: string;
  makerRole: "hr" | "gm" | "finance";
  channel: StepChannel;
  reason: string;
  /** IBAN change: the new account (kept off screen; masked in views). */
  newIban: string;
  /** Off-cycle: whole dirhams. */
  amount: number;
}

export type GovEvent = Base & (
  | { kind: "fraud-resolve"; findingId: string; outcome: FraudOutcome;
    note: string }
  | { kind: "step-raise"; draft: StepDraft }
  | { kind: "step-decide"; requestId: string; verdict: "approve" }
  | { kind: "step-decide"; requestId: string; verdict: "decline";
    reason: string }
  | { kind: "step-confirm"; requestId: string }
  | { kind: "dispatch"; siteId: string; employeeId: string;
    acknowledged: boolean }
  | { kind: "binder-open"; employeeId: string; reasonId: string;
    note: string }
  | { kind: "binder-compile"; employeeId: string; code: string }
  | { kind: "binder-download"; employeeId: string; code: string }
  | { kind: "route-apply"; stepId: string; to: string; rule: string }
  | { kind: "route-confirm"; stepId: string }
  | { kind: "setting"; key: string; value: number }
  | { kind: "law-check"; sourceId: string }
  | { kind: "law-draft"; note: ChangeNote; sectionId: string;
    newText: string }
  | { kind: "law-signoff"; draftSeq: number; verdict: "approve" }
  | { kind: "law-signoff"; draftSeq: number; verdict: "decline";
    reason: string });

type Drop<E> = E extends GovEvent ? Omit<E, "seq"> : never;
export type GovDraftEvent = Drop<GovEvent>;

export interface GovSlice {
  govLog: GovEvent[];
  /** Counter for seq and new ids: made in the reducer (StrictMode). */
  nextGov: number;
}

export type GovAction =
  | { type: "gov-log"; event: GovDraftEvent }
  | { type: "gov-unlog"; seq: number };

export const GOV_INITIAL: GovSlice = { govLog: [], nextGov: 1 };

/** The id a step-up request made by this event has. */
export const requestIdOf = (seq: number): string => `sr-${String(seq)}`;

/** Steps that can be taken back. The binder's access log never is. */
export const UNDOABLE: readonly GovEvent["kind"][] = ["fraud-resolve",
  "step-raise", "step-decide", "dispatch", "route-apply", "route-confirm",
  "setting", "law-draft", "law-signoff"];

/** What an undo removes with it (steps that hang off a request). */
function dependants(log: readonly GovEvent[], e: GovEvent): number[] {
  if (e.kind === "step-raise") {
    const id = requestIdOf(e.seq);
    return log.filter((x) => (x.kind === "step-decide" ||
      x.kind === "step-confirm") && x.requestId === id).map((x) => x.seq);
  }
  if (e.kind === "step-decide" && e.verdict === "approve") {
    return log.filter((x) => x.kind === "step-confirm" &&
      x.requestId === e.requestId).map((x) => x.seq);
  }
  if (e.kind === "law-draft") {
    return log.filter((x) => x.kind === "law-signoff" &&
      x.draftSeq === e.seq).map((x) => x.seq);
  }
  return [];
}

/**
 * A decline of a step-up request or a law draft is refused without a
 * valid reason (decline-reason.ts). It is stored trimmed. Anything else
 * is stored as it comes.
 */
function declineChecked(e: GovDraftEvent): GovDraftEvent | null {
  if (e.kind !== "step-decide" && e.kind !== "law-signoff") return e;
  if (e.verdict !== "decline") return e;
  return isDeclineReason(e.reason)
    ? { ...e, reason: cleanReason(e.reason) } : null;
}

export function reduceGov<S extends GovSlice>(s: S, a: GovAction): S {
  switch (a.type) {
    case "gov-log": {
      const event = declineChecked(a.event);
      if (event === null) return s;
      return { ...s, govLog: [...s.govLog, { ...event,
        seq: s.nextGov } as GovEvent], nextGov: s.nextGov + 1 };
    }
    case "gov-unlog": {
      const e = s.govLog.find((x) => x.seq === a.seq);
      if (e === undefined || !UNDOABLE.includes(e.kind)) return s;
      const gone = new Set([a.seq, ...dependants(s.govLog, e)]);
      return { ...s, govLog: s.govLog.filter((x) => !gone.has(x.seq)) };
    }
  }
}
