/**
 * The internal window: a position is "internal first" from its sign-off
 * date for a number of whole days. The window closes on the sign-off
 * date plus those days; from that day the position is open to external
 * posting too. Pure: dates are ISO strings (YYYY-MM-DD), compared as
 * text, and added with the caller's own day arithmetic.
 */
export const WINDOW_MIN = 0;
export const WINDOW_MAX = 60;
export const WINDOW_DEFAULT = 7;

export const isWholeDays = (n: number): boolean =>
  Number.isInteger(n) && n >= WINDOW_MIN && n <= WINDOW_MAX;

/** The day the window closes, or null when there is no sign-off date. */
export function closesOn(signedOffIso: string | null, days: number,
  addDays: (iso: string, n: number) => string): string | null {
  return signedOffIso === null ? null : addDays(signedOffIso, days);
}

/** True while the day is before the close: the last internal day is
 * the one before it, so a zero-day window is never internal. */
export function internalFirst(asOf: string, closes: string | null): boolean {
  return closes !== null && asOf < closes;
}
