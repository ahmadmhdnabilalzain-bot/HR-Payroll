import type { Mark, RunEntry, Schedule } from "./model";

/**
 * Scheduled reports in the demo store: one slice, append only. A
 * schedule someone makes is added; pausing, resuming and deleting are
 * marks on a schedule (the seeded ones included), and a run is a log
 * entry. Nothing here is a decision, so HR's "Waiting for a decision"
 * never moves. Everything else (next run, status, the seeded history)
 * is worked out from this and the demo clock (derive.ts, seed.ts).
 */
export interface SchedSlice {
  schedAdded: Schedule[];
  /** Schedule id to its latest mark (a resume marks it active). */
  schedMarks: Record<string, Mark>;
  schedRuns: RunEntry[];
  /** Counter for the ids of new schedules and runs. */
  schedSeq: number;
}

export type SchedAction =
  | { type: "sched-add"; schedule: Omit<Schedule, "id"> }
  | { type: "sched-pause"; id: string; by: string; on: string }
  | { type: "sched-resume"; id: string }
  | { type: "sched-delete"; id: string; by: string; on: string }
  | { type: "sched-run"; run: Omit<RunEntry, "id"> };

export const SCHED_INITIAL: SchedSlice = { schedAdded: [], schedMarks: {},
  schedRuns: [], schedSeq: 1 };

export function reduceSched<S extends SchedSlice>(s: S, a: SchedAction): S {
  switch (a.type) {
    case "sched-add":
      return { ...s, schedAdded: [...s.schedAdded,
        { ...a.schedule, id: `sched-${s.schedSeq}` }],
      schedSeq: s.schedSeq + 1 };
    case "sched-pause":
      return mark(s, a.id, { state: "paused", by: a.by, on: a.on });
    case "sched-delete":
      return mark(s, a.id, { state: "deleted", by: a.by, on: a.on });
    case "sched-resume":
      // An explicit "active" also overrides a seeded pause.
      return mark(s, a.id, { state: "active", by: "", on: "" });
    case "sched-run":
      return { ...s, schedRuns: [...s.schedRuns,
        { ...a.run, id: `run-${s.schedSeq}` }],
      schedSeq: s.schedSeq + 1 };
  }
}

function mark<S extends SchedSlice>(s: S, id: string, m: Mark): S {
  // A deleted schedule stays deleted: nothing resumes it.
  if (s.schedMarks[id]?.state === "deleted") return s;
  return { ...s, schedMarks: { ...s.schedMarks, [id]: m } };
}
