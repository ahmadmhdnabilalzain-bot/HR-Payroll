import { SEED_BY, SEED_ON } from "./seed-const";
import { activeOf, connectedOf, type DataKind, type InsEvent }
  from "./model";

/**
 * Scheduled imports from the Demo source. A schedule is only a rule that
 * says when a run is DUE (a cadence per kind of data); nothing runs by
 * itself, in the background or when a page opens. A run is two steps the
 * page sends: the run event here, then the import event of the
 * insights log (the demo source's rows, up to the `through` day). The
 * log is append-only; a refused step returns the state as it was. No
 * network, no key, no platform. Pure: no clock, no screen.
 */
export const CADENCES = ["off", "daily", "weekly"] as const;
export type Cadence = (typeof CADENCES)[number];

/** The demo source's first delivery (a Sunday) and its last day. */
export const DEMO_FIRST = "2026-09-20";
export const DEMO_END = "2026-10-25";

export type SchedDraft =
  | { kind: "set-cadence"; data: DataKind; cadence: Cadence }
  | { kind: "run"; data: DataKind; from: string | null; through: string;
    rows: number };
export type SchedEvent = SchedDraft & { seq: number; by: string;
  on: string };

export interface SchedSlice { insSched: SchedEvent[]; insSchedNext: number }
export const SCHED_INITIAL: SchedSlice = {
  insSched: (["website", "social"] as const).map((data, i): SchedEvent =>
    ({ kind: "set-cadence", data, cadence: "weekly", seq: i + 1,
      by: SEED_BY, on: SEED_ON })),
  insSchedNext: 3 };

export type SchedAction = { type: "insights-sched";
  event: SchedDraft & { by: string; on: string } };
export const SCHED_ACTIONS = ["insights-sched"] as const;

/** Why a step is refused: a stable code, never a sentence. */
export type SchedWhy = "SC_NO_CHANGE" | "SC_UP_TO_DATE" | "SC_BAD_THROUGH"
  | "SC_CSV_IN_FORCE";

const DAY = 86400000;
const ms = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)),
  Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
export const addDays = (iso: string, n: number): string =>
  new Date(ms(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string): number =>
  Math.round((ms(b) - ms(a)) / DAY);

/** The day the demo source delivers up to on the next run: the first
 * run through 2026-09-20, then one more week each, capped at the end. */
export function nextThrough(prev: string | null): string {
  if (prev === null || prev < DEMO_FIRST) return DEMO_FIRST;
  if (prev >= DEMO_END) return DEMO_END;
  const next = addDays(prev, 7);
  return next > DEMO_END ? DEMO_END : next;
}

const STEP: Record<Cadence, number | null> = { off: null, daily: 1,
  weekly: 7 };

/** Is a run due: never run, or a day (daily) or seven (weekly) have
 * passed since the last one. A schedule that is off is never due. */
export function dueOn(cadence: Cadence, lastRun: string | null,
  today: string): boolean {
  const step = STEP[cadence];
  if (step === null) return false;
  return lastRun === null || daysBetween(lastRun, today) >= step;
}

/** The day a run is next due, or null when the schedule is off. */
export function nextDueOn(cadence: Cadence, lastRun: string | null,
  today: string): string | null {
  const step = STEP[cadence];
  if (step === null) return null;
  return lastRun === null ? today : addDays(lastRun, step);
}

export function cadenceOf(log: readonly SchedEvent[], data: DataKind)
  : Cadence {
  let c: Cadence = "off";
  for (const e of log) {
    if (e.kind === "set-cadence" && e.data === data) c = e.cadence;
  }
  return c;
}

/** The latest run for a kind, or null. */
export function lastRunOf(log: readonly SchedEvent[], data: DataKind)
  : Extract<SchedEvent, { kind: "run" }> | null {
  let hit: Extract<SchedEvent, { kind: "run" }> | null = null;
  for (const e of log) if (e.kind === "run" && e.data === data) hit = e;
  return hit;
}

/** What a run would do now, read from the insights log: the day loaded
 * so far (null when nothing is), the day it would reach, and a reason
 * it cannot be done. A CSV import in force is never replaced. */
export function plannedRun(ins: readonly InsEvent[], data: DataKind)
  : { from: string | null; through: string; why: SchedWhy | null } {
  const a = activeOf(ins, data);
  if (a !== null && a.origin === "csv") {
    return { from: null, through: DEMO_FIRST, why: "SC_CSV_IN_FORCE" };
  }
  const connected = connectedOf(ins, data).length > 0;
  const from = a === null ? (connected ? DEMO_END : null)
    : (a.through ?? DEMO_END);
  const through = nextThrough(from);
  return { from, through,
    why: from !== null && from >= DEMO_END ? "SC_UP_TO_DATE" : null };
}

export function whyNot(log: readonly SchedEvent[], e: SchedDraft)
  : SchedWhy | null {
  if (e.kind === "set-cadence") {
    return cadenceOf(log, e.data) === e.cadence ? "SC_NO_CHANGE" : null;
  }
  if (e.from !== null && e.from >= DEMO_END) return "SC_UP_TO_DATE";
  return e.through === nextThrough(e.from) ? null : "SC_BAD_THROUGH";
}

export function reduceSched<S extends SchedSlice>(s: S, a: SchedAction)
  : S {
  if (whyNot(s.insSched, a.event) !== null) return s;
  return { ...s, insSched: [...s.insSched,
    { ...a.event, seq: s.insSchedNext } as SchedEvent],
  insSchedNext: s.insSchedNext + 1 };
}
