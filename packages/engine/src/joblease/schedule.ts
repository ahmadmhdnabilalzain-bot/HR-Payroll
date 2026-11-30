import type { JobParams } from "./params";

/**
 * When a scheduled job is due. Pure functions (no database). Daily
 * times are read in the fixed offset held in the rule pack.
 */
export type Schedule =
  | { kind: "every"; minutes: number }
  | { kind: "daily"; hour: number; minute: number };

export type LastRun = {
  startedAt: Date;
  status: "RUNNING" | "SUCCEEDED" | "FAILED" | "SKIPPED";
  /** Failed runs in a row up to and including this one. */
  consecutiveFailures?: number;
} | null;

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** The latest daily slot (a UTC instant) at or before `now`. */
export function latestDailySlot(
  p: JobParams, hour: number, minute: number, now: Date,
): Date {
  const offset = p.utcOffsetMinutes * MINUTE;
  const local = new Date(now.getTime() + offset);
  const slotLocal = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(),
    local.getUTCDate(), hour, minute);
  const slot = slotLocal - offset;
  return new Date(slot <= now.getTime() ? slot : slot - DAY);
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
  p: JobParams, schedule: Schedule, last: LastRun, now: Date,
): Date {
  if (!last) {
    if (schedule.kind === "every") return now;
    const slot = latestDailySlot(p, schedule.hour, schedule.minute, now);
    const late = now.getTime() - slot.getTime();
    return late <= p.firstRunGraceMinutes * MINUTE
      ? slot : new Date(slot.getTime() + DAY);
  }
  if (last.status === "FAILED") {
    const wait = retryDelayMinutes(p, last.consecutiveFailures ?? 1,
      intervalMinutes(schedule));
    return new Date(last.startedAt.getTime() + wait * MINUTE);
  }
  if (schedule.kind === "every") {
    return new Date(last.startedAt.getTime() + schedule.minutes * MINUTE);
  }
  const slot = latestDailySlot(p, schedule.hour, schedule.minute, now);
  return last.startedAt < slot ? slot : new Date(slot.getTime() + DAY);
}

export function isDue(
  p: JobParams, schedule: Schedule, last: LastRun, now: Date,
): boolean {
  if (last?.status === "RUNNING") return false;
  return nextDue(p, schedule, last, now).getTime() <= now.getTime();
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
