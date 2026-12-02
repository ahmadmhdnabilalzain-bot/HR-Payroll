import {
  checkerRoleFor,
  effectiveFrom,
  fraudSettings,
  ROUTE_SAMPLES,
  ROUTE_SCENARIO_AWAY,
  routeStep,
  settingValue,
  stepSettings,
} from "../../demo/data/governance";
import type { Effective, FraudFinding, RouteSample, RouteVerdict }
  from "../../demo/data/governance-types";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { holderOf } from "../../item/owners";
import { awayToday } from "../../okr/store";
import type { GovEvent, StepDraft } from "./log";
import { requestIdOf } from "./log";

/** Everything here is a function of the seed and the log (log.ts). */

type Of<K extends GovEvent["kind"]> = Extract<GovEvent, { kind: K }>;

/** The latest value of each setting; the rest fall back to defaults. */
export function storedSettings(s: Pick<DemoState, "govLog">)
  : Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of s.govLog) if (e.kind === "setting") out[e.key] = e.value;
  return out;
}

export const settingNow = (s: Pick<DemoState, "govLog">, key: string)
  : number => settingValue(key, storedSettings(s));

/* ---------------------------------------------------------------- *
 * 1. Payroll checks
 * ---------------------------------------------------------------- */

export interface FindingRow {
  f: FraudFinding;
  done: Of<"fraud-resolve"> | null;
}

export function findingRows(d: DemoData, s: Pick<DemoState, "govLog">)
  : FindingRow[] {
  const found = d.governance.findings(fraudSettings(storedSettings(s)));
  return found.map((f) => ({ f, done: [...s.govLog].reverse().find((e):
    e is Of<"fraud-resolve"> => e.kind === "fraud-resolve" &&
    e.findingId === f.id) ?? null }));
}

/** A person named in a finding never reviews it (a conflict). */
export const namedIn = (f: FraudFinding, viewerId: string): boolean =>
  f.people.includes(viewerId);

/* ---------------------------------------------------------------- *
 * 2. Step-up requests
 * ---------------------------------------------------------------- */

export type StepStage = "waiting" | "confirm" | "done" | "declined";

export interface StepReq {
  id: string;
  seq: number;
  draft: StepDraft;
  makerId: string;
  raisedOn: string;
  checkerRole: "hr" | "gm";
  checkerId: string | null;
  /** Why nobody can decide it, or null. */
  blockedWhy: string | null;
  stage: StepStage;
  decidedBy: string | null;
  decideSeq: number | null;
  /** The reason it was declined with, or null (none for an approval). */
  declineReason: string | null;
  effective: Effective | null;
}

export function stepRequests(d: DemoData, s: Pick<DemoState, "govLog">)
  : StepReq[] {
  const p = d.people.personas();
  const cfg = stepSettings(storedSettings(s));
  return s.govLog.filter((e): e is Of<"step-raise"> =>
    e.kind === "step-raise").map((e) => {
    const id = requestIdOf(e.seq);
    const role = checkerRoleFor(e.draft.makerRole);
    const checkerId = role === "hr" ? p.hrId : p.gmId;
    const decide = s.govLog.find((x): x is Of<"step-decide"> =>
      x.kind === "step-decide" && x.requestId === id);
    const confirm = s.govLog.find((x): x is Of<"step-confirm"> =>
      x.kind === "step-confirm" && x.requestId === id);
    const blockedWhy = checkerId === e.by
      ? "The person who asked cannot also decide." : checkerId ===
        e.draft.personId ? "The person it is for cannot decide it." : null;
    const stage: StepStage = decide === undefined ? "waiting"
      : decide.verdict === "decline" ? "declined"
        : confirm === undefined ? "confirm" : "done";
    return { id, seq: e.seq, draft: e.draft, makerId: e.by,
      raisedOn: e.on, checkerRole: role, checkerId: blockedWhy === null
        ? checkerId : null, blockedWhy, stage, decidedBy: decide?.by ?? null,
      decideSeq: decide?.seq ?? null,
      declineReason: decide?.verdict === "decline" ? decide.reason : null,
      effective: stage === "done" && e.draft.kind === "iban-change"
        && confirm !== undefined ? effectiveFrom(confirm.on, cfg) : null };
  });
}

/* ---------------------------------------------------------------- *
 * 6. Routing
 * ---------------------------------------------------------------- */

export interface RouteRow {
  sample: RouteSample;
  verdict: RouteVerdict;
  applied: Of<"route-apply"> | null;
  confirmed: Of<"route-confirm"> | null;
}

export function routeRows(d: DemoData, s: DemoState): RouteRow[] {
  const away = new Set([...awayToday(d, s), ...ROUTE_SCENARIO_AWAY]);
  const gone = new Set<string>(d.people.people().filter((x) =>
    x.leftOn !== null && x.leftOn <= d.people.asOf).map((x) => x.id));
  const slaHours = settingNow(s, "routing.slaHours");
  return ROUTE_SAMPLES.map((sample) => {
    const verdict = routeStep(sample, { away, gone, slaHours,
      holderOf: (role) => holderOf(d, role, sample.aboutId) });
    const last = <K extends "route-apply" | "route-confirm">(k: K) =>
      [...s.govLog].reverse().find((e): e is Of<K> => e.kind === k &&
        e.stepId === sample.id) ?? null;
    return { sample, verdict, applied: last("route-apply"),
      confirmed: last("route-confirm") };
  });
}

/* ---------------------------------------------------------------- *
 * 7. Law watch
 * ---------------------------------------------------------------- */

export interface LawDraft {
  seq: number;
  by: string;
  on: string;
  event: Of<"law-draft">;
  signoff: Of<"law-signoff"> | null;
}

export function lawDrafts(s: Pick<DemoState, "govLog">): LawDraft[] {
  return s.govLog.filter((e): e is Of<"law-draft"> =>
    e.kind === "law-draft").map((e) => ({ seq: e.seq, by: e.by, on: e.on,
    event: e, signoff: s.govLog.find((x): x is Of<"law-signoff"> =>
      x.kind === "law-signoff" && x.draftSeq === e.seq) ?? null }));
}

/** When a person last checked a source by hand, or null. */
export function lastChecked(s: Pick<DemoState, "govLog">, id: string)
  : Of<"law-check"> | null {
  return [...s.govLog].reverse().find((e): e is Of<"law-check"> =>
    e.kind === "law-check" && e.sourceId === id) ?? null;
}

/* ---------------------------------------------------------------- *
 * 4. Binder access log
 * ---------------------------------------------------------------- */

export type BinderEvent = Of<"binder-open"> | Of<"binder-compile"> |
  Of<"binder-download">;

export function binderLog(s: Pick<DemoState, "govLog">, employeeId: string)
  : BinderEvent[] {
  return s.govLog.filter((e): e is BinderEvent =>
    (e.kind === "binder-open" || e.kind === "binder-compile" ||
      e.kind === "binder-download") && e.employeeId === employeeId);
}

/** The case this person opened for the employee, or null. */
export function openCase(s: Pick<DemoState, "govLog">, employeeId: string,
  viewerId: string): Of<"binder-open"> | null {
  return [...s.govLog].reverse().find((e): e is Of<"binder-open"> =>
    e.kind === "binder-open" && e.employeeId === employeeId &&
    e.by === viewerId) ?? null;
}
