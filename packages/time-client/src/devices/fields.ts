import type { LineProblem, NormalPunch, PunchDirection } from "./types";

/** Field checks shared by the adapters. Pure. */
const DEVICE = /^[A-Z0-9][A-Z0-9-]{1,31}$/;
const BADGE = /^[A-Z0-9]{1,20}$/;

const pad = (n: number): string => String(n).padStart(2, "0");

/** A real calendar day (leap years included). */
export function validDay(y: number, m: number, d: number): boolean {
  if (!Number.isInteger(y) || y < 2000 || y > 2099) return false;
  if (!Number.isInteger(m) || m < 1 || m > 12) return false;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Number.isInteger(d) && d >= 1 && d <= last;
}

export function isoDay(y: number, m: number, d: number): string | null {
  return validDay(y, m, d) ? `${y}-${pad(m)}-${pad(d)}` : null;
}

/** `HH:MM` or `HH:MM:SS` (24 hours) to `HH:MM:SS`, else null. */
export function clockTime(h: number, mi: number, s = 0): string | null {
  const ok = [h, mi, s].every(Number.isInteger) && h >= 0 && h <= 23 &&
    mi >= 0 && mi <= 59 && s >= 0 && s <= 59;
  return ok ? `${pad(h)}:${pad(mi)}:${pad(s)}` : null;
}

export const num = (s: string | undefined): number =>
  s === undefined || !/^\d+$/.test(s) ? Number.NaN : Number(s);

/** Builds the punch, or names the first field that is wrong. */
export function build(device: string, badge: string, day: string | null,
  time: string | null, direction: PunchDirection | null | undefined)
  : NormalPunch | LineProblem {
  const code = device.trim().toUpperCase();
  const b = badge.trim().toUpperCase();
  if (!DEVICE.test(code)) return "device";
  if (!BADGE.test(b)) return "badge";
  if (day === null) return "date";
  if (time === null) return "time";
  if (direction === undefined) return "direction";
  return { deviceCode: code, badge: b, at: `${day}T${time}`, direction };
}

/** A badge without leading zeros, for comparing ("0017" is "17"). */
export function badgeKey(badge: string): string {
  return badge.trim().toUpperCase().replace(/^0+(?=.)/, "");
}
