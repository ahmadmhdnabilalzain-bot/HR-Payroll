import type { DemoData } from "../demo/data/types";
import { addDays, runsBetween } from "./dates";
import type { Format, Mark, RunEntry, Schedule } from "./model";

/**
 * The four schedules the demo starts with, and the run log they have
 * left behind, all worked out from the demo clock (the AS_OF day, 09:00)
 * and the schedules' own rhythm: no wall clock, so the log is the same
 * on every load. The fourth schedule was paused on 24 October, so its
 * log stops there. Seeded row counts are the reports' own (a test holds
 * them equal to the row builders'); sizes follow one formula.
 */
export const NOW_TIME = "09:00";

/** How far back the seeded log reaches, and how many runs each keeps. */
const WINDOW_DAYS = 30;
const KEEP = 3;

export const SEED_IDS = ["sched-seed-1", "sched-seed-2", "sched-seed-3",
  "sched-seed-4"] as const;

export function seedSchedules(d: DemoData): Schedule[] {
  const p = d.people.personas();
  const base = { weekday: 1, day: 1 };
  return [
    { ...base, id: SEED_IDS[0], name: "Monday pay summary",
      source: { kind: "report", areaId: "reports.summary" },
      freq: "weekly", weekday: 1, time: "08:00", format: "pdf",
      recipients: [{ kind: "person", id: p.gmId },
        { kind: "person", id: p.hrId }],
      ownerId: p.hrId, createdOn: "2026-09-14" },
    { ...base, id: SEED_IDS[1], name: "Month-start cost by department",
      source: { kind: "report", areaId: "reports.departments" },
      freq: "monthly", day: 1, time: "07:30", format: "csv",
      recipients: [{ kind: "role", role: "gm" }],
      ownerId: p.gmId, createdOn: "2026-09-01" },
    { ...base, id: SEED_IDS[2], name: "Documents about to expire",
      source: { kind: "report", areaId: "reports.documents" },
      freq: "daily", time: "07:00", format: "csv",
      recipients: [{ kind: "role", role: "hr" }],
      ownerId: p.hrId, createdOn: "2026-10-05" },
    { ...base, id: SEED_IDS[3], name: "Headcount for the managers",
      source: { kind: "report", areaId: "reports.headcount" },
      freq: "weekly", weekday: 4, time: "16:00", format: "csv",
      recipients: [{ kind: "role", role: "manager" },
        { kind: "person", id: p.hrId }],
      ownerId: p.hrId, createdOn: "2026-09-17" },
  ];
}

/** What a seeded schedule's status is before anyone marks it. */
export function seedMarks(d: DemoData): Record<string, Mark> {
  return { [SEED_IDS[3]]: { state: "paused", by: d.people.personas().hrId,
    on: "2026-10-24" } };
}

/** The rows each seeded report has (the report builders' own count). */
export function seedRows(d: DemoData, areaId: string): number {
  switch (areaId) {
    case "reports.summary": return 6;
    case "reports.departments": return d.departments().length;
    case "reports.documents": return d.expiry.feed().length;
    default: return d.people.departments().length;
  }
}

/** One size formula for the seeded files (the manual runs measure). */
export const seedBytes = (format: Format, rows: number): number =>
  format === "pdf" ? 1800 + rows * 64 : 120 + rows * 58;

/** Runs of a seeded schedule that failed (by "YYYY-MM-DDTHH:MM"). */
const FAILED: Readonly<Record<string, string>> = {
  "sched-seed-3|2026-10-25T07:00": "The report could not be built at " +
    "that time. Nothing was queued.",
};

export function seedRuns(d: DemoData): RunEntry[] {
  const now = `${d.people.asOf}T${NOW_TIME}`;
  const from = `${addDays(d.people.asOf, -WINDOW_DAYS)}T00:00`;
  const marks = seedMarks(d);
  const out: RunEntry[] = [];
  for (const s of seedSchedules(d)) {
    const stop = marks[s.id]?.on;
    const end = stop === undefined ? now : `${stop}T00:00`;
    const start = from > `${s.createdOn}T${s.time}` ? from
      : `${s.createdOn}T${s.time}`;
    const area = s.source.kind === "report" ? s.source.areaId : "";
    const rows = seedRows(d, area);
    for (const at of runsBetween(s, s.time, start, end).slice(-KEEP)) {
      const reason = FAILED[`${s.id}|${at}`] ?? "";
      out.push({ id: `run-${s.id}-${at.slice(0, 10)}`, scheduleId: s.id,
        name: s.name, areaId: area, at,
        outcome: reason === "" ? "queued" : "failed", reason,
        recipients: s.recipients, format: s.format,
        rows: reason === "" ? rows : 0,
        bytes: reason === "" ? seedBytes(s.format, rows) : 0,
        manual: false, masked: false });
    }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at) ||
    a.id.localeCompare(b.id));
}
