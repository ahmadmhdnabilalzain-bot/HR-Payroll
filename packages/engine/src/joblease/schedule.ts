import type { JobParams } from "./params";

/**
 * When a scheduled job is due. Pure functions (no database). Daily
 * times are read in the fixed offset held in the rule pack.
 */
export type Schedule =
  | { kind: "every"; minutes: number }
  | { kind: "daily"; hour: number; minute: number };

export type LastRun = {
  startedAtMs: number;
  status: "RUNNING" | "SUCCEEDED" | "FAILED" | "SKIPPED";
  /** Failed runs in a row up to and including this one. */
  consecutiveFailures?: number;
} | null;

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** The latest daily slot (UTC epoch ms) at or before `nowMs`. */
export function latestDailySlot(
  p: JobParams, hour: number, minute: number, nowMs: number,
): number {
  const offset = p.utcOffsetMinutes * MINUTE;
  const local = nowMs + offset;
  const dayStart = Math.floor(local / DAY) * DAY;
  const slot = dayStart + (hour * 60 + minute) * MINUTE - offset;
  return slot <= nowMs ? slot : slot - DAY;
}

function intervalMinutes(schedule: Schedule): number {
  return schedule.kind === "every" ? schedule.minutes : 24 * 60;
}

/**
 * Wait before trying a failing job again: the first wait (or the
 * job's own interval when shorter), doubling each time, capped.
 */
export function retryDelayMinutes(
  p: JobParams, failures: number, interval: number,
): number {
  const first = Math.min(p.retryFirstMinutes, interval);
  const doubled = first * 2 ** Math.max(0, Math.min(failures, 10) - 1);
  return Math.min(doubled, Math.max(p.retryMaxMinutes, first));
}

/**
 * The moment the job should next start. A job that runs every few
 * minutes and never ran is due now. A DAILY job that never ran starts
 * only within the grace window after its slot, else it waits for the
 * next one, so a fresh database does not start every daily job at once.
 */
export function nextDue(
  p: JobParams, schedule: Schedule, last: LastRun, nowMs: number,
): number {
  if (!last) {
    if (schedule.kind === "every") return nowMs;
    const slot = latestDailySlot(p, schedule.hour, schedule.minute, nowMs);
    const late = nowMs - slot;
    return late <= p.firstRunGraceMinutes * MINUTE ? slot : slot + DAY;
  }
  if (last.status === "FAILED") {
    const wait = retryDelayMinutes(p, last.consecutiveFailures ?? 1,
      intervalMinutes(schedule));
    return last.startedAtMs + wait * MINUTE;
  }
  if (schedule.kind === "every") {
    return last.startedAtMs + schedule.minutes * MINUTE;
  }
  const slot = latestDailySlot(p, schedule.hour, schedule.minute, nowMs);
  return last.startedAtMs < slot ? slot : slot + DAY;
}

export function isDue(
  p: JobParams, schedule: Schedule, last: LastRun, nowMs: number,
): boolean {
  if (last?.status === "RUNNING") return false;
  return nextDue(p, schedule, last, nowMs) <= nowMs;
}

const two = (n: number): string => String(n).padStart(2, "0");

export type ScheduleLabel = { code: string; params: Record<string, string> };

/** A stable code plus params for a schedule; wording is in messages. */
export function describeSchedule(schedule: Schedule): ScheduleLabel {
  if (schedule.kind === "daily") {
    return { code: "SCHEDULE_DAILY", params: {
      time: `${two(schedule.hour)}:${two(schedule.minute)}` } };
  }
  if (schedule.minutes === 60) return { code: "SCHEDULE_HOURLY", params: {} };
  if (schedule.minutes % 60 === 0) {
    return { code: "SCHEDULE_HOURS",
      params: { hours: String(schedule.minutes / 60) } };
  }
  return { code: "SCHEDULE_MINUTES",
    params: { minutes: String(schedule.minutes) } };
}
