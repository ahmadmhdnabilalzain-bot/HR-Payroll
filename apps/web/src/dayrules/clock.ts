/** "08:30" to minutes from midnight, or null when it is not a time. */
export function toMinute(hhmm: string | null | undefined): number | null {
  if (hhmm === null || hhmm === undefined) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (m === null) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  return h > 23 || mi > 59 ? null : h * 60 + mi;
}

/** Minutes from midnight as "08:30" (a value of a day or more wraps). */
export function fromMinute(minute: number): string {
  const x = ((Math.round(minute) % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, "0")}:` +
    String(x % 60).padStart(2, "0");
}

/** "6h 30m": the words for a count of minutes (as the absence pages). */
export function hmOf(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
