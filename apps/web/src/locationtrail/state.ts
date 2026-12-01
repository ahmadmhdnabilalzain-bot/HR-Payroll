import {
  consentActive,
  dayCutoff,
  DemoLocationSource,
  purgeBefore,
  retentionOk,
  samplingAllowed,
  sampleSchedule,
  TRAIL_RETENTION_DEFAULT_DAYS,
  withinConsent,
  type ConsentEvent,
  type ShiftWindow,
  type TrailSample,
} from "@payroll/time-client/location-trail";

/**
 * Continuous location punching for field staff, in the demo store (one
 * slice, one key). OFF by default for the company and for every
 * person: the switch starts off and nobody has agreed, so the default
 * story has no point and no new text. Nothing here reads a clock:
 * every action carries the demo's date, and decision times come from
 * a counter. Separate from the work-from-home agent (wfhagent).
 */
export interface LtSampleRec extends TrailSample {
  id: string;
  employeeId: string;
}

export interface LtState {
  companyOn: boolean;
  retentionDays: number;
  /** Append-only per person: each decision is a new entry. */
  consents: Record<string, ConsentEvent[]>;
  /** Points in view (the person's own page and HR's view). */
  samples: LtSampleRec[];
  /** Points moved out of every view by a withdrawal; still deleted
   * by the retention limit. */
  archived: LtSampleRec[];
  /** Points ever sampled, and ever deleted by retention. */
  sampled: number;
  deleted: number;
  seq: number;
}

export interface LtSlice { locTrail: LtState }

export const LT_INITIAL: LtSlice = { locTrail: { companyOn: false,
  retentionDays: TRAIL_RETENTION_DEFAULT_DAYS, consents: {}, samples: [],
  archived: [], sampled: 0, deleted: 0, seq: 0 } };

/** The demo shift every field person works: 08:00 to 17:00. */
export const shiftOf = (date: string): ShiftWindow =>
  ({ date, startMin: 8 * 60, endMin: 17 * 60 });
/** One point an hour at most, ten points a shift at most. */
export const INTERVAL_MIN = 60;
export const SHIFT_CAP = 10;
/** Points one press of "Run the Demo location source" adds. */
export const BATCH = 3;

export type LtAction =
  | { type: "lt-company"; on: boolean; date: string }
  | { type: "lt-retention"; days: number; date: string }
  | { type: "lt-purge"; date: string }
  | { type: "lt-consent"; employeeId: string;
    decision: ConsentEvent["decision"]; date: string }
  | { type: "lt-sample"; employeeId: string; date: string };

const pad = (n: number): string => String(n).padStart(2, "0");

/** A decision's time on the demo day: before the 08:00 shift, one
 * minute later per decision, so the record keeps its order. */
function decisionAt(date: string, seq: number): string {
  const m = 6 * 60 + Math.min(seq, 119);
  return `${date}T${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

export const eventsOf = (w: LtState, id: string): ConsentEvent[] =>
  w.consents[id] ?? [];

/** What the next press of the Demo location source would add. */
export function nextBatch(w: LtState, id: string, date: string)
  : TrailSample[] {
  const events = eventsOf(w, id);
  if (!samplingAllowed(w.companyOn, events)) return [];
  const times = sampleSchedule(shiftOf(date), INTERVAL_MIN, SHIFT_CAP);
  const have = w.samples.filter((s) => s.employeeId === id &&
    s.at.slice(0, 10) === date).length;
  const next = times.slice(have, have + BATCH);
  const pts = new DemoLocationSource(id).batch(next, have);
  return withinConsent(pts, events);
}

function consent(w: LtState, a: Extract<LtAction,
  { type: "lt-consent" }>): LtState {
  const events = eventsOf(w, a.employeeId);
  const active = consentActive(events);
  if ((a.decision === "agree") === active) return w;
  const seq = w.seq + 1;
  const ev: ConsentEvent = { decision: a.decision,
    at: decisionAt(a.date, seq) };
  const next = { ...w, seq, consents: { ...w.consents,
    [a.employeeId]: [...events, ev] } };
  if (a.decision === "agree") return next;
  // Withdrawal stops sampling and archives the person's points.
  const mine = w.samples.filter((s) => s.employeeId === a.employeeId);
  return { ...next, samples: w.samples.filter((s) =>
    s.employeeId !== a.employeeId), archived: [...w.archived, ...mine] };
}

function sample(w: LtState, a: Extract<LtAction,
  { type: "lt-sample" }>): LtState {
  const pts = nextBatch(w, a.employeeId, a.date);
  if (pts.length === 0) return w;
  const seq = w.seq + 1;
  const added = pts.map((p, i) => ({ ...p, employeeId: a.employeeId,
    id: `lt-${seq}-${i + 1}` }));
  return { ...w, seq, samples: [...w.samples, ...added],
    sampled: w.sampled + added.length };
}

/** What "delete samples older than" would remove, and from which day
 * points are kept. */
export function purgePreview(w: LtState, date: string)
  : { cutoff: string; removed: number } {
  const cutoff = dayCutoff(date, w.retentionDays);
  return { cutoff, removed: purgeBefore(w.samples, cutoff).removedCount +
    purgeBefore(w.archived, cutoff).removedCount };
}

function purge(w: LtState, date: string): LtState {
  const cutoff = dayCutoff(date, w.retentionDays);
  const a = purgeBefore(w.samples, cutoff);
  const b = purgeBefore(w.archived, cutoff);
  const gone = a.removedCount + b.removedCount;
  if (gone === 0) return w;
  return { ...w, samples: a.kept, archived: b.kept,
    deleted: w.deleted + gone };
}

function step(w: LtState, a: LtAction): LtState {
  switch (a.type) {
    case "lt-company":
      return w.companyOn === a.on ? w : { ...w, companyOn: a.on };
    case "lt-retention":
      return !retentionOk(a.days) || a.days === w.retentionDays ? w
        : { ...w, retentionDays: a.days };
    case "lt-purge": return purge(w, a.date);
    case "lt-consent": return consent(w, a);
    case "lt-sample": return sample(w, a);
  }
}

export function reduceLocTrail<S extends LtSlice>(s: S, a: LtAction): S {
  const next = step(s.locTrail, a);
  return next === s.locTrail ? s : { ...s, locTrail: next };
}
