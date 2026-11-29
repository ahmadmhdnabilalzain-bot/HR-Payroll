/**
 * What a screen reader is told while the countdown runs. The number on
 * screen changes every second; the live region does not: it speaks when
 * the dialog opens and again at 60, 30 and 10 seconds.
 */
export const ANNOUNCE_AT: readonly number[] = [60, 30, 10];

/** Whole seconds left, rounded up, never below zero. */
export const secondsOf = (ms: number): number =>
  Math.max(0, Math.ceil(ms / 1000));

/**
 * The seconds to announce now, or null. `last` is what was announced
 * before (null: nothing yet, so announce where the countdown is). After
 * that, the first mark below the last one that `seconds` has reached.
 */
export function nextAnnounce(last: number | null, seconds: number):
  number | null {
  if (last === null) return seconds;
  const mark = ANNOUNCE_AT.find((m) => m < last && seconds <= m);
  return mark ?? null;
}

/** "1:05", for the number on screen. */
export function mmss(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
