/**
 * When a scheduled job is due. Pure functions (no database), so they are unit-tested.
 * Daily times are UAE time (UTC+4, no daylight saving).
 */

export type Schedule = { kind: "every"; minutes: number } | { kind: "daily"; hourUae: number; minute: number };

export type LastRun = {
  startedAt: Date;
  status: "RUNNING" | "SUCCEEDED" | "FAILED" | "SKIPPED";
  /** Failed runs in a row up to and including this one (1 when only the last failed). */
  consecutiveFailures?: number;
} | null;

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const UAE_OFFSET_MS = 4 * 60 * MINUTE;
/** A daily job that never ran is started only within this long after its slot (see nextDue). */
const FIRST_RUN_GRACE_MS = 2 * 60 * MINUTE;
/** A failed run is tried again after this long (or its own interval when that is shorter), then twice as long each time. */
const RETRY_AFTER_FAILURE_MINUTES = 30;
/** The longest wait between two tries of a failing job. */
const MAX_RETRY_WAIT_MINUTES = 240;

/** The latest daily slot (as a UTC instant) at or before `now`. */
export function latestDailySlot(hourUae: number, minute: number, now: Date): Date {
  const uaeNow = new Date(now.getTime() + UAE_OFFSET_MS);
  const slotUae = Date.UTC(uaeNow.getUTCFullYear(), uaeNow.getUTCMonth(), uaeNow.getUTCDate(), hourUae, minute);
  const slot = slotUae - UAE_OFFSET_MS;
  return new Date(slot <= now.getTime() ? slot : slot - DAY);
}

function intervalMinutes(schedule: Schedule): number {
  return schedule.kind === "every" ? schedule.minutes : 24 * 60;
}

/**
 * How long to wait before trying a job again after `failures` failed runs in a row: 30 minutes (or the job's own
 * interval when shorter), doubling each time, never more than 4 hours. Pure, unit-tested.
 */
export function retryDelayMinutes(failures: number, intervalMinutes: number): number {
  const first = Math.min(RETRY_AFTER_FAILURE_MINUTES, intervalMinutes);
  const doubled = first * 2 ** Math.max(0, Math.min(failures, 10) - 1);
  return Math.min(doubled, Math.max(MAX_RETRY_WAIT_MINUTES, first));
}

/**
 * The moment the job should next start, given its last run. A job that runs every few minutes and never ran is due
 * now. A DAILY job that never ran starts only within two hours after its slot, else it waits for the next one: otherwise the first call of the scheduler on a fresh or
 * rebuilt database starts every daily job at once (some of them post entries), in the one web process that is
 * serving the users (engineering audit D2, 24 Nov 2026).
 */
export function nextDue(schedule: Schedule, last: LastRun, now: Date): Date {
  if (!last) {
    if (schedule.kind === "every") return now;
    // Daily and never run: it is due only while we are within a short grace window after its slot; otherwise it waits
    // for the next slot, so the daily jobs start spread over the day at their own times.
    const slot = latestDailySlot(schedule.hourUae, schedule.minute, now);
    return now.getTime() - slot.getTime() <= FIRST_RUN_GRACE_MS ? slot : new Date(slot.getTime() + DAY);
  }
  if (last.status === "FAILED") {
    const retry = retryDelayMinutes(last.consecutiveFailures ?? 1, intervalMinutes(schedule));
    return new Date(last.startedAt.getTime() + retry * MINUTE);
  }
  if (schedule.kind === "every") return new Date(last.startedAt.getTime() + schedule.minutes * MINUTE);
  const slot = latestDailySlot(schedule.hourUae, schedule.minute, now);
  return last.startedAt < slot ? slot : new Date(slot.getTime() + DAY);
}

export function isDue(schedule: Schedule, last: LastRun, now: Date): boolean {
  if (last?.status === "RUNNING") return false;
  return nextDue(schedule, last, now).getTime() <= now.getTime();
}

function twoDigits(n: number): string {
  return String(n).padStart(2, "0");
}

/** "Every 10 minutes", "Every hour", "Daily at 06:30 UAE time". */
export function describeSchedule(schedule: Schedule): string {
  if (schedule.kind === "daily")
    return `Daily at ${twoDigits(schedule.hourUae)}:${twoDigits(schedule.minute)} UAE time`;
  if (schedule.minutes === 60) return "Every hour";
  if (schedule.minutes % 60 === 0) return `Every ${schedule.minutes / 60} hours`;
  return `Every ${schedule.minutes} minutes`;
}
