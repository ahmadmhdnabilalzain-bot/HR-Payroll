import { localDay, localWeekdayHour } from "./time";
import type { WireParams } from "./params";

/**
 * Punches into shifts, with every window from the pack and the device
 * offset passed in. A shift starts with a punch and takes later ones
 * up to the shift window after it; a known exit up to the exit window
 * closes it instead of starting a new one; a repeat inside the
 * double-tap window is kept in the log but not counted.
 */
export type Direction = "IN" | "OUT" | null;

export interface GroupablePunch {
  id: string;
  /** Epoch seconds. */
  at: number;
  direction: Direction;
}

export interface Shift {
  punchIds: string[];
  /** The device's calendar day the shift started on (ISO date). */
  workDate: string;
  checkIn: number;
  checkOut: number | null;
  /** True when the check-out is on a later device day. */
  crossesMidnight: boolean;
}

export interface DirectionDevice {
  kind: "ATTENDANCE_TERMINAL" | "TURNSTILE";
  direction: "IN" | "OUT" | "BOTH";
}

/**
 * Entry or exit when known: a fixed-direction reader decides; a
 * two-way turnstile reads status 0 (in) or 1 (out); a desk terminal's
 * status is ignored.
 */
export function directionOf(statusCode: number | null,
  device: DirectionDevice): Direction {
  if (device.direction !== "BOTH") return device.direction;
  if (device.kind !== "TURNSTILE") return null;
  if (statusCode === 0) return "IN";
  if (statusCode === 1) return "OUT";
  return null;
}

const byTime = (a: GroupablePunch, b: GroupablePunch): number => a.at - b.at;

/** Ids of punches that repeat the previous counted punch too soon. */
export function findDoubleTaps(punches: readonly GroupablePunch[],
  p: Pick<WireParams, "doubleTapSeconds">): Set<string> {
  const taps = new Set<string>();
  let last: GroupablePunch | null = null;
  for (const punch of [...punches].sort(byTime)) {
    if (last !== null && punch.at - last.at < p.doubleTapSeconds) {
      taps.add(punch.id);
      continue;
    }
    last = punch;
  }
  return taps;
}

function closeShift(punches: GroupablePunch[], offset: number): Shift {
  const checkIn = punches[0]!.at;
  const end = punches[punches.length - 1]!.at;
  const checkOut = end > checkIn ? end : null;
  const workDate = localDay(checkIn, offset);
  return { punchIds: punches.map((x) => x.id), workDate, checkIn, checkOut,
    crossesMidnight: checkOut !== null &&
      localDay(checkOut, offset) !== workDate };
}

/** Groups one person's punches into shifts. */
export function buildShifts(punches: readonly GroupablePunch[],
  offsetMinutes: number,
  p: Pick<WireParams, "maxShiftSeconds" | "maxExitSeconds">): Shift[] {
  const shifts: Shift[] = [];
  let current: GroupablePunch[] = [];
  for (const punch of [...punches].sort(byTime)) {
    if (current.length > 0) {
      const since = punch.at - current[0]!.at;
      const within = since <= p.maxShiftSeconds;
      const exit = punch.direction === "OUT" && since <= p.maxExitSeconds;
      if (within || exit) {
        current.push(punch);
        continue;
      }
      shifts.push(closeShift(current, offsetMinutes));
    }
    current = [punch];
  }
  if (current.length > 0) shifts.push(closeShift(current, offsetMinutes));
  return shifts;
}

/* ---------------------------------------------------- code matching */

export interface CodeEmployee {
  id: string;
  code: string;
  deviceCode: string | null;
}

/** "0042" -> "42", "EMP-0042" -> "42"; null with no digits. */
export function digitsKey(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (digits === "") return null;
  return digits.replace(/^0+(?=\d)/, "");
}

/**
 * Finds the employee a device code belongs to: first one whose device
 * code is set to it (leading zeros ignored), then the one employee
 * whose code has the same digits, skipping people with a device code
 * of their own. Null when nobody, or more than one, fits.
 */
export function buildCodeResolver(employees: readonly CodeEmployee[]):
  (code: string) => CodeEmployee | null {
  const explicit = new Map<string, CodeEmployee>();
  const byDigits = new Map<string, CodeEmployee[]>();
  for (const e of employees) {
    if (e.deviceCode) {
      explicit.set(e.deviceCode.trim(), e);
      const key = digitsKey(e.deviceCode);
      if (key && /^\d+$/.test(e.deviceCode.trim())) explicit.set(`#${key}`, e);
      continue;
    }
    const key = digitsKey(e.code);
    if (key) byDigits.set(key, [...(byDigits.get(key) ?? []), e]);
  }
  return (code) => {
    const t = code.trim();
    const numeric = /^\d+$/.test(t);
    const key = numeric ? digitsKey(t) : null;
    const direct = explicit.get(t) ??
      (key ? explicit.get(`#${key}`) : undefined);
    if (direct) return direct;
    if (!key) return null;
    const c = byDigits.get(key) ?? [];
    return c.length === 1 ? c[0]! : null;
  };
}

/* -------------------------------------------------------- monitoring */

export function isOnline(lastSeen: number | null, nowEpoch: number,
  p: Pick<WireParams, "onlineMinutes">): boolean {
  return lastSeen !== null && nowEpoch - lastSeen <= p.onlineMinutes * 60;
}

/** Working hours on the device's clock, except the quiet weekday. */
export function isWorkingHours(nowEpoch: number, offsetMinutes: number,
  p: Pick<WireParams, "workStartHour" | "workEndHour" | "quietWeekday">):
  boolean {
  const { weekday, hour } = localWeekdayHour(nowEpoch, offsetMinutes);
  return weekday !== p.quietWeekday && hour >= p.workStartHour &&
    hour < p.workEndHour;
}

/** True when an enabled device is silent too long in working hours. */
export function needsAlert(device: { enabled: boolean;
  lastSeen: number | null; offsetMinutes: number }, nowEpoch: number,
  p: Pick<WireParams, "alertMinutes" | "workStartHour" | "workEndHour"
    | "quietWeekday">): boolean {
  if (!device.enabled ||
    !isWorkingHours(nowEpoch, device.offsetMinutes, p)) return false;
  return device.lastSeen === null ||
    nowEpoch - device.lastSeen >= p.alertMinutes * 60;
}
