import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import { personFor } from "../demo/time-off";
import { ALL_AREAS } from "../nav/areas";
import { nextRun } from "./dates";
import type { Mark, RunEntry, Schedule, Source } from "./model";
import { NOW_TIME, seedMarks, seedRuns, seedSchedules } from "./seed";

/**
 * The schedules and the run log as the screens read them: the seeded
 * ones and the demo's own laid together, with the pause marks applied
 * and each next run worked out from the demo clock (the AS_OF day at
 * 09:00). Reading never changes anything.
 */
export type Status = "active" | "paused";

export interface Row {
  s: Schedule;
  status: Status;
  /** "YYYY-MM-DDTHH:MM", or null while paused. */
  next: string | null;
  /** The report it runs, resolved (a saved view names its template's). */
  areaId: string | null;
  /** The saved view's name, when the source is one. */
  viewName: string | null;
  /** Queued and failed runs in the log. */
  queued: number;
  failed: number;
}

export const clockNow = (d: DemoData): string =>
  `${d.people.asOf}T${NOW_TIME}`;

/** The report a source stands for: its area id, or null if gone. */
export function areaOf(d: DemoData, st: DemoState, src: Source)
  : string | null {
  if (src.kind === "report") return src.areaId;
  const v = st.savedViews.find((x) => x.id === src.viewId);
  return v === undefined ? null : d.checks.templates.find((t) =>
    t.id === v.templateId)?.areaId ?? null;
}

/** The report's name in the reader's language, from the registry. */
export function areaTitle(areaId: string | null, lang: "en" | "ar")
  : string {
  const a = ALL_AREAS.find((x) => x.id === areaId);
  return a === undefined ? "" : a.label[lang];
}

export const every = (d: DemoData, st: DemoState): Schedule[] =>
  [...seedSchedules(d), ...st.schedAdded];

const markOf = (d: DemoData, st: DemoState, id: string): Mark | undefined =>
  st.schedMarks[id] ?? seedMarks(d)[id];

/** The run log, newest first: the seeded history and the demo's runs. */
export function runLog(d: DemoData, st: DemoState): RunEntry[] {
  return [...seedRuns(d), ...st.schedRuns].sort((a, b) =>
    b.at.localeCompare(a.at) || b.id.localeCompare(a.id));
}

/** Every schedule not deleted, with its status, next run and counts. */
export function rowsOf(d: DemoData, st: DemoState): Row[] {
  const log = runLog(d, st);
  const now = clockNow(d);
  return every(d, st).flatMap((s): Row[] => {
    const mark = markOf(d, st, s.id);
    if (mark?.state === "deleted") return [];
    const status: Status = mark?.state === "paused" ? "paused" : "active";
    const mine = log.filter((r) => r.scheduleId === s.id);
    const view = s.source.kind === "view" ? s.source.viewId : null;
    return [{ s, status,
      next: status === "paused" ? null : nextRun(s, s.time, now),
      areaId: areaOf(d, st, s.source),
      viewName: view === null ? null
        : st.savedViews.find((v) => v.id === view)?.name ?? null,
      queued: mine.filter((r) => r.outcome === "queued").length,
      failed: mine.filter((r) => r.outcome === "failed").length }];
  });
}

/** The rows one viewer may see: office all, a manager their own. */
export function rowsFor(d: DemoData, st: DemoState): Row[] {
  const role: Role = st.role;
  const me = personFor(d, role);
  return rowsOf(d, st).filter((r) => role === "hr" || role === "gm" ||
    (role === "manager" && r.s.ownerId === me));
}

/** The log lines one viewer may see (deleted schedules' lines stay). */
export function logFor(d: DemoData, st: DemoState): RunEntry[] {
  const me = personFor(d, st.role);
  if (st.role === "hr" || st.role === "gm") return runLog(d, st);
  const ids = new Set(every(d, st).filter((s) => s.ownerId === me)
    .map((s) => s.id));
  return st.role !== "manager" ? []
    : runLog(d, st).filter((r) => ids.has(r.scheduleId));
}
