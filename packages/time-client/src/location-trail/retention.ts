/**
 * The retention limit: samples are kept for a number of whole days
 * (today counts as one) and deleted after that. Dates are local
 * `YYYY-MM-DD` text; the arithmetic uses UTC midnights so no time
 * zone or clock is read.
 */
export const TRAIL_RETENTION_MIN_DAYS = 1;
export const TRAIL_RETENTION_MAX_DAYS = 90;
export const TRAIL_RETENTION_DEFAULT_DAYS = 30;

export const retentionOk = (days: number): boolean =>
  Number.isInteger(days) && days >= TRAIL_RETENTION_MIN_DAYS &&
  days <= TRAIL_RETENTION_MAX_DAYS;

const DAY_MS = 86_400_000;

function parseDay(d: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
  if (m === null) throw new Error(`dayCutoff: bad date ${d}`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/**
 * The first day still kept when samples are kept `days` days, counting
 * `now`'s day as the first: 2026-12-01 kept 1 day keeps 2026-12-01
 * only; kept 30 days keeps from 2026-11-02. `now` may carry a time.
 */
export function dayCutoff(now: string, days: number): string {
  const n = Math.max(TRAIL_RETENTION_MIN_DAYS, Math.floor(days));
  return new Date(parseDay(now) - (n - 1) * DAY_MS).toISOString()
    .slice(0, 10);
}

export interface Purged<S> {
  kept: S[];
  keptCount: number;
  removedCount: number;
}

/** Removes every sample from a day before the cutoff day. */
export function purgeBefore<S extends { at: string }>(
  samples: readonly S[], cutoff: string): Purged<S> {
  const kept = samples.filter((s) => s.at.slice(0, 10) >= cutoff);
  return { kept, keptCount: kept.length,
    removedCount: samples.length - kept.length };
}
