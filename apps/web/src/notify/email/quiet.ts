/**
 * Quiet hours on the demo clock, same meaning as the server's
 * channels/quiet.ts: a window [start, end) that may cross midnight;
 * a mail sent inside it is held until `end`. Times are UAE local
 * (fixed UTC+4), written "HH:MM"; days are ISO dates. Pure.
 */
export interface Quiet {
  enabled: boolean;
  start: string;
  end: string;
}

export const DEFAULT_QUIET: Quiet = { enabled: true, start: "22:00",
  end: "07:00" };

export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

const mins = (t: string): number =>
  Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

const LEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const leap = (y: number): boolean =>
  (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** The next ISO day (no Date object, no clock). */
export function nextDay(iso: string): string {
  let y = Number(iso.slice(0, 4));
  let m = Number(iso.slice(5, 7));
  let d = Number(iso.slice(8, 10)) + 1;
  const len = m === 2 && leap(y) ? 29 : LEN[m - 1]!;
  if (d > len) {
    d = 1;
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  const p = (n: number, w: number): string => String(n).padStart(w, "0");
  return `${p(y, 4)}-${p(m, 2)}-${p(d, 2)}`;
}

/** "YYYY-MM-DDTHH:MM" strings compare in time order. */
export const stamp = (day: string, at: string): string => `${day}T${at}`;

/**
 * Null when the mail may go now; else the local day and time it may go.
 */
export function quietRelease(day: string, at: string, q: Quiet)
  : { day: string; at: string } | null {
  if (!q.enabled || !HHMM.test(q.start) || !HHMM.test(q.end)) return null;
  const now = mins(at);
  const s = mins(q.start);
  const e = mins(q.end);
  if (s === e) return null;
  const inside = s < e ? now >= s && now < e : now >= s || now < e;
  if (!inside) return null;
  const crossesToTomorrow = s > e && now >= s;
  return { day: crossesToTomorrow ? nextDay(day) : day, at: q.end };
}

/** The company's digest time, UAE local. */
export const DIGEST_AT = "17:00";

/**
 * The stamp a held digest notice waits for: today's digest time when the
 * notice is made at or before it, else tomorrow's. Pure (no clock).
 */
export const digestRelease = (day: string, at: string): string =>
  at <= DIGEST_AT ? stamp(day, DIGEST_AT) : stamp(nextDay(day), DIGEST_AT);
