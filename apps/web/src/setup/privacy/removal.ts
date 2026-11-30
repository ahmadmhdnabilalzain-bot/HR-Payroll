/**
 * Removal on request (LEDGER 24dc): a client policy setting, OFF unless
 * the client's policy says otherwise. Its own log, only ever added to:
 *
 * - the policy is changed only when HR asks (with a reason) and the
 *   General manager signs it off or declines it;
 * - while it is ON, a person's removal request goes HR, then the
 *   General manager (sign off or decline, never "approved"); after
 *   both sign off, the record is anonymised (engine anonymisePerson).
 *
 * Pure: no clock, no storage. A refusal returns the state unchanged;
 * `whyNot` names the reason with a stable code.
 */
import type { Role } from "../../demo/state";

interface Base {
  seq: number;
  /** The person's employee id. */
  by: string;
  role: Role;
  /** ISO: the demo's today. */
  on: string;
}

export type Verdict = "sign" | "decline";

export type RemovalEvent = Base & (
  | { kind: "policy-ask"; to: boolean; reason: string }
  | { kind: "policy-decide"; of: number; verdict: Verdict; note: string }
  | { kind: "step"; request: string; verdict: Verdict; note: string }
  | { kind: "anonymise"; request: string; employeeId: string;
    pseudonym: string });

type Drop<E> = E extends RemovalEvent ? Omit<E, "seq"> : never;
export type RemovalDraft = Drop<RemovalEvent>;

export interface RemovalSlice {
  removalLog: RemovalEvent[];
  nextRemoval: number;
}

export const REMOVAL_INITIAL: RemovalSlice = { removalLog: [],
  nextRemoval: 1 };

export type RemovalAction = { type: "removal"; event: RemovalDraft };

export type PolicyAsk = Extract<RemovalEvent, { kind: "policy-ask" }>;
export type PolicyDecision = Extract<RemovalEvent,
  { kind: "policy-decide" }>;
export type Step = Extract<RemovalEvent, { kind: "step" }>;
export type Anonymised = Extract<RemovalEvent, { kind: "anonymise" }>;

export type Why =
  | "role" | "reason" | "same" | "waiting" | "nothing-waiting"
  | "same-person" | "note" | "off" | "done" | "not-signed" | "anonymised";

// ---- what the log says --------------------------------------------------

const asks = (log: readonly RemovalEvent[]): PolicyAsk[] =>
  log.filter((e): e is PolicyAsk => e.kind === "policy-ask");

const decisionOf = (log: readonly RemovalEvent[], seq: number) =>
  log.find((e): e is PolicyDecision => e.kind === "policy-decide" &&
    e.of === seq);

/** The policy as it stands: the last signed ask, else the client's. */
export function policyOn(log: readonly RemovalEvent[], base: boolean)
  : boolean {
  let on = base;
  for (const e of log) {
    if (e.kind !== "policy-decide" || e.verdict !== "sign") continue;
    const a = asks(log).find((x) => x.seq === e.of);
    if (a !== undefined) on = a.to;
  }
  return on;
}

/** The policy change nobody has decided yet. */
export const waitingAsk = (log: readonly RemovalEvent[])
  : PolicyAsk | undefined =>
  asks(log).find((a) => decisionOf(log, a.seq) === undefined);

/** Policy asks with their decision, newest first. */
export const policyHistory = (log: readonly RemovalEvent[]) =>
  asks(log).map((a) => ({ ask: a, decision: decisionOf(log, a.seq) }))
    .reverse();

export const stepsOf = (log: readonly RemovalEvent[], request: string)
  : Step[] => log.filter((e): e is Step => e.kind === "step" &&
    e.request === request);

export const anonymisedOf = (log: readonly RemovalEvent[],
  request: string): Anonymised | undefined =>
  log.find((e): e is Anonymised => e.kind === "anonymise" &&
    e.request === request);

/** Employee id to pseudonym, for every anonymised person. */
export function pseudonyms(log: readonly RemovalEvent[])
  : Map<string, string> {
  const m = new Map<string, string>();
  for (const e of log) if (e.kind === "anonymise") {
    m.set(e.employeeId, e.pseudonym);
  }
  return m;
}

export type ChainState = "hr" | "gm" | "declined" | "signed" | "anonymised";

/** Where a removal request's chain is. */
export function chainState(log: readonly RemovalEvent[], request: string)
  : ChainState {
  if (anonymisedOf(log, request) !== undefined) return "anonymised";
  const s = stepsOf(log, request);
  if (s.some((x) => x.verdict === "decline")) return "declined";
  if (s.length === 0) return "hr";
  return s.length === 1 ? "gm" : "signed";
}

/** The role the next step of the chain waits for. */
export const nextRole = (c: ChainState): Role | null =>
  c === "hr" ? "hr" : c === "gm" ? "gm" : null;

// ---- the rules -------------------------------------------------------------

export function whyNot(s: RemovalSlice, base: boolean, e: RemovalDraft)
  : Why | null {
  const log = s.removalLog;
  switch (e.kind) {
    case "policy-ask":
      if (e.role !== "hr") return "role";
      if (e.reason.trim() === "") return "reason";
      if (waitingAsk(log) !== undefined) return "waiting";
      if (policyOn(log, base) === e.to) return "same";
      return null;
    case "policy-decide": {
      if (e.role !== "gm") return "role";
      const a = waitingAsk(log);
      if (a === undefined || a.seq !== e.of) return "nothing-waiting";
      if (a.by === e.by) return "same-person";
      if (e.verdict === "decline" && e.note.trim() === "") return "note";
      return null;
    }
    case "step": {
      if (!policyOn(log, base)) return "off";
      const c = chainState(log, e.request);
      const need = nextRole(c);
      if (need === null) return "done";
      if (e.role !== need) return "role";
      if (stepsOf(log, e.request).some((x) => x.by === e.by)) {
        return "same-person";
      }
      if (e.verdict === "decline" && e.note.trim() === "") return "note";
      return null;
    }
    case "anonymise": {
      if (!policyOn(log, base)) return "off";
      const c = chainState(log, e.request);
      if (c === "anonymised") return "anonymised";
      return c === "signed" ? null : "not-signed";
    }
  }
}

/** The reducer: a refused event leaves the state as it was. */
export function reduceRemoval<S extends RemovalSlice>(s: S,
  a: RemovalAction, base: boolean): S {
  if (whyNot(s, base, a.event) !== null) return s;
  const event = { ...a.event, seq: s.nextRemoval } as RemovalEvent;
  return { ...s, removalLog: [...s.removalLog, event],
    nextRemoval: s.nextRemoval + 1 };
}
