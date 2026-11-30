/**
 * Calendar arithmetic on ISO days ("2026-10-27"), pure and in UTC. The
 * demo's today is always passed in (people.asOf); nothing here reads a
 * clock.
 */
const DAY = 86_400_000;

const stamp = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

export function addDays(iso: string, n: number): string {
  return new Date(stamp(iso) + n * DAY).toISOString().slice(0, 10);
}

/** Add whole months; a 31st that does not exist moves to month end. */
export function addMonths(iso: string, n: number): string {
  const d = new Date(stamp(iso));
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1,
    0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}

/** Whole days from a to b (negative when b is before a). */
export const daysBetween = (a: string, b: string): number =>
  Math.round((stamp(b) - stamp(a)) / DAY);

export const isIsoDay = (x: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(stamp(x)) &&
  new Date(stamp(x)).toISOString().slice(0, 10) === x;
