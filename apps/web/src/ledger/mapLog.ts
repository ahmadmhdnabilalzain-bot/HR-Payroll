import { isDeclineReason } from "../demo/decline-reason";
import {
  EXPENSE_MAP_PACKS,
  mapChanges,
  validateExpenseMap,
  type MapContext,
  type MapIssue,
  type MapOverrides,
} from "@payroll/engine";
import { ACCOUNTS } from "./accounts";
import type { Why } from "./periods";

/**
 * The expense category map in the ledger's log (LEDGER 24bn). A change
 * to the map is one request by a person, with a reason, and one
 * decision by another person; nothing applies before the decision, and a
 * claim signed off before a change keeps the account it was posted to
 * (the decision lists those claims, as a period close lists the
 * journals already posted). Append only, like the rest of the log: an
 * old change is never edited, a mistake is put right by a new request.
 */
/** A value of one map key: an account, a code, a flag or a word. */
export type ParamValue = string | number | boolean;

export interface MapChange {
  key: string;
  /** The new value, or null to go back to the shipped one. */
  to: ParamValue | null;
}

export interface MapAsk {
  seq: number;
  by: string;
  on: string;
  changes: MapChange[];
  reason: string;
}

export interface MapDecision {
  seq: number;
  by: string;
  on: string;
  of: number;
  verdict: "sign" | "decline";
  note: string;
  /** The ids of the claims already signed off: they keep their account. */
  claims: string[];
}

export type MapItem = ({ kind: "map-ask" } & MapAsk)
  | ({ kind: "map-decide" } & MapDecision);

export type AnyLog = readonly { kind: string; seq: number }[];

export const mapItems = (log: AnyLog): MapItem[] =>
  log.filter((e): e is MapItem & { kind: string } =>
    e.kind === "map-ask" || e.kind === "map-decide") as MapItem[];

/** The tax codes of the demo's company table (payables' five). */
export const TAX_CODES: readonly string[] = ["SR", "ZR", "EX", "OOS",
  "UND"];

/** What the map checks an account against: the demo chart's own facts. */
export const MAP_CONTEXT: MapContext = {
  accounts: new Map(ACCOUNTS.filter((a) => a.profile === undefined)
    .map((a) => [a.code, { type: a.type, class: a.cls, active: true }])),
  taxCodes: new Set(TAX_CODES) };

const apply = (base: Record<string, ParamValue>, changes: readonly
  MapChange[]): Record<string, ParamValue> => {
  const out = { ...base };
  for (const c of changes) {
    if (c.to === null) delete out[c.key];
    else out[c.key] = c.to;
  }
  return out;
};

/**
 * The client's overrides in force for a claim. A signed change applies
 * unless the claim was already signed off when it was signed (its id is
 * on the decision). `claimId` null means "now, for a claim not yet
 * signed off".
 */
export function overridesFor(all: AnyLog, claimId: string | null)
  : Record<string, ParamValue> {
  const log = mapItems(all);
  const asks = new Map<number, MapAsk>();
  let now: Record<string, ParamValue> = {};
  for (const e of log) {
    if (e.kind === "map-ask") {
      asks.set(e.seq, e);
      continue;
    }
    const ask = asks.get(e.of);
    if (ask === undefined || e.verdict !== "sign") continue;
    if (claimId !== null && e.claims.includes(claimId)) continue;
    now = apply(now, ask.changes);
  }
  return now;
}

/** The overrides in force today, for what is shown on the screen. */
export const currentOverrides = (log: AnyLog): MapOverrides =>
  overridesFor(log, null);

/** The requests nobody has decided yet, oldest first. */
export function waitingMapAsks(all: AnyLog): MapAsk[] {
  const log = mapItems(all);
  const decided = new Set(log.flatMap((e) =>
    e.kind === "map-decide" ? [e.of] : []));
  return log.flatMap((e) => e.kind === "map-ask" &&
    !decided.has(e.seq) ? [e] : []);
}

const proposed = (changes: readonly MapChange[]): Record<string,
  ParamValue> => Object.fromEntries(changes.flatMap((c) =>
  c.to === null ? [] : [[c.key, c.to] as const]));

/** The problems of a set of changes, against the chart and the codes. */
export const issuesOf = (changes: readonly MapChange[]): MapIssue[] =>
  validateExpenseMap(proposed(changes), MAP_CONTEXT);

/** A value the same as the shipped one is no override: it goes. */
const shipped = (c: MapChange): MapChange => {
  const p = EXPENSE_MAP_PACKS[0]!.params[c.key];
  return p !== undefined && p.value === c.to ? { key: c.key, to: null }
    : c;
};

/** The changes that really differ from what is in force. */
export function realChanges(log: AnyLog, changes: readonly MapChange[])
  : MapChange[] {
  const base = currentOverrides(log);
  const next = apply({ ...base }, changes.map(shipped));
  return mapChanges(base, next).map((c) => ({ key: c.key, to: c.to }));
}

/** Why a change may not be asked for, or null when it may. */
export function whyNotMapAsk(log: AnyLog, changes: readonly MapChange[],
  reason: string): Why | null {
  if (reason.trim().length < 3) return "need-reason";
  if (waitingMapAsks(log).length > 0) return "map-waiting";
  if (realChanges(log, changes).length === 0) return "map-nothing";
  return issuesOf(changes).length > 0 ? "map-invalid" : null;
}

/** Why a decision may not be made, or null when it may. */
export function whyNotMapDecide(all: AnyLog, by: string, of: number,
  verdict: "sign" | "decline", note: string): Why | null {
  const log = mapItems(all);
  const ask = log.find((e): e is { kind: "map-ask" } & MapAsk =>
    e.kind === "map-ask" && e.seq === of);
  if (ask === undefined) return "no-request";
  if (log.some((e) => e.kind === "map-decide" && e.of === of)) {
    return "already-decided";
  }
  if (ask.by === by) return "same-person";
  if (verdict === "decline") {
    return isDeclineReason(note) ? null : "need-decline-reason";
  }
  return issuesOf(ask.changes).length > 0 ? "map-invalid" : null;
}
