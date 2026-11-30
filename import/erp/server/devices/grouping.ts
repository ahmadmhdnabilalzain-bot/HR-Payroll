/**
 * Turning raw device punches into working days, as plain functions (unit tested).
 *
 * Rules:
 *  - A shift starts with a punch and takes every later punch up to 16 hours after that first punch,
 *    so a night shift from 20:00 to 06:00 is one shift on the day it started.
 *  - A punch known to be an exit (an OUT turnstile, or status "check out" on a turnstile) up to
 *    20 hours after the shift began closes that shift instead of starting a new one.
 *  - The first punch of a shift is the check-in and the last is the check-out; one punch alone is a
 *    check-in without a check-out.
 *  - A second punch by the same person within a minute of the previous one is a double tap: it is
 *    kept in the raw log but not counted.
 */

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const UAE_OFFSET_MS = 4 * HOUR_MS;

export const MAX_SHIFT_HOURS = 16;
export const MAX_EXIT_HOURS = 20;
export const DOUBLE_TAP_SECONDS = 60;

export type Direction = "IN" | "OUT" | null;

export type GroupablePunch = { id: string; at: Date; direction: Direction };

export type Shift = {
  punchIds: string[];
  /** The UAE calendar day the shift started on, as UTC midnight. */
  workDate: Date;
  checkIn: Date;
  checkOut: Date | null;
  /** True when the check-out falls on a later UAE day than the check-in (night shift). */
  crossesMidnight: boolean;
};

/** The UAE calendar day an instant falls on, as UTC midnight. */
export function uaeWorkDate(instant: Date): Date {
  const local = new Date(instant.getTime() + UAE_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
}

/**
 * Whether a punch is an entry or an exit, when that is known. A device fitted as an entry or an exit
 * reader decides it; a two-way turnstile uses the punch status (0 check in, 1 check out). Status on a
 * desk terminal is ignored: most staff never press the in/out key, so every punch reads "check in".
 */
export function directionOf(
  status: number | null,
  device: { kind: "ATTENDANCE_TERMINAL" | "TURNSTILE"; direction: "IN" | "OUT" | "BOTH" },
): Direction {
  if (device.direction !== "BOTH") return device.direction;
  if (device.kind !== "TURNSTILE") return null;
  if (status === 0) return "IN";
  if (status === 1) return "OUT";
  return null;
}

/** Ids of punches that repeat the person's previous counted punch within a minute. */
export function findDoubleTaps(punches: GroupablePunch[], windowSeconds = DOUBLE_TAP_SECONDS): Set<string> {
  const sorted = [...punches].sort((a, b) => a.at.getTime() - b.at.getTime());
  const taps = new Set<string>();
  let lastKept: GroupablePunch | null = null;
  for (const punch of sorted) {
    if (lastKept && punch.at.getTime() - lastKept.at.getTime() < windowSeconds * 1000) {
      taps.add(punch.id);
      continue;
    }
    lastKept = punch;
  }
  return taps;
}

function closeShift(punches: GroupablePunch[]): Shift {
  const checkIn = punches[0].at;
  const last = punches[punches.length - 1].at;
  const checkOut = last.getTime() > checkIn.getTime() ? last : null;
  const workDate = uaeWorkDate(checkIn);
  return {
    punchIds: punches.map((punch) => punch.id),
    workDate,
    checkIn,
    checkOut,
    crossesMidnight: checkOut !== null && uaeWorkDate(checkOut).getTime() !== workDate.getTime(),
  };
}

/** Groups one person's punches into shifts (see the rules at the top of this file). */
export function buildShifts(punches: GroupablePunch[]): Shift[] {
  const sorted = [...punches].sort((a, b) => a.at.getTime() - b.at.getTime());
  const shifts: Shift[] = [];
  let current: GroupablePunch[] = [];
  for (const punch of sorted) {
    if (current.length > 0) {
      const sinceStart = punch.at.getTime() - current[0].at.getTime();
      const withinShift = sinceStart <= MAX_SHIFT_HOURS * HOUR_MS;
      const closingExit = punch.direction === "OUT" && sinceStart <= MAX_EXIT_HOURS * HOUR_MS;
      if (withinShift || closingExit) {
        current.push(punch);
        continue;
      }
      shifts.push(closeShift(current));
    }
    current = [punch];
  }
  if (current.length > 0) shifts.push(closeShift(current));
  return shifts;
}

/* ------------------------------------------------------------ PIN matching ---------------------- */

export type PinEmployee = { id: string; code: string; devicePin: string | null };

/** "0042" → "42", "EMP-0042" → "42"; null when there are no digits. Leading zeros never matter. */
export function digitsKey(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  return digits.replace(/^0+(?=\d)/, "");
}

/**
 * Finds the employee a device PIN belongs to: first an employee whose device PIN is set to it
 * (leading zeros ignored), then the one employee whose code has the same digits (EMP-0042 for PIN
 * 42), skipping employees who have a device PIN of their own. Null when nobody, or more than one
 * person, fits: a PIN is never guessed.
 */
export function buildPinResolver(employees: PinEmployee[]): (pin: string) => PinEmployee | null {
  const explicit = new Map<string, PinEmployee>();
  const byCode = new Map<string, PinEmployee[]>();
  for (const employee of employees) {
    if (employee.devicePin) {
      explicit.set(employee.devicePin.trim(), employee);
      const key = digitsKey(employee.devicePin);
      if (key && /^\d+$/.test(employee.devicePin.trim())) explicit.set(`#${key}`, employee);
      continue;
    }
    const key = digitsKey(employee.code);
    if (key) byCode.set(key, [...(byCode.get(key) ?? []), employee]);
  }
  return (pin: string) => {
    const trimmed = pin.trim();
    const key = /^\d+$/.test(trimmed) ? digitsKey(trimmed) : null;
    const direct = explicit.get(trimmed) ?? (key ? explicit.get(`#${key}`) : undefined);
    if (direct) return direct;
    if (!key || !/^\d+$/.test(trimmed)) return null;
    const candidates = byCode.get(key) ?? [];
    return candidates.length === 1 ? candidates[0] : null;
  };
}

/* --------------------------------------------------------------- monitoring ---------------------- */

/** Devices count as online when seen within this many minutes. */
export const ONLINE_MINUTES = 5;
/** Devices unseen for this long during working hours raise an alert. */
export const ALERT_MINUTES = 30;
const WORK_START_HOUR = 6;
const WORK_END_HOUR = 20;

export function isOnline(lastSeenAt: Date | null, now: Date): boolean {
  return lastSeenAt !== null && now.getTime() - lastSeenAt.getTime() <= ONLINE_MINUTES * MINUTE_MS;
}

/** Monday to Saturday, 06:00 to 20:00 in the device's own time zone. */
export function isWorkingHours(now: Date, offsetMinutes: number): boolean {
  const local = new Date(now.getTime() + offsetMinutes * MINUTE_MS);
  const hour = local.getUTCHours();
  return local.getUTCDay() !== 0 && hour >= WORK_START_HOUR && hour < WORK_END_HOUR;
}

/** True when an enabled device has been silent for 30 minutes or more during working hours. */
export function needsAlert(
  device: { enabled: boolean; lastSeenAt: Date | null; timeZoneOffsetMinutes: number },
  now: Date,
): boolean {
  if (!device.enabled || !isWorkingHours(now, device.timeZoneOffsetMinutes)) return false;
  return device.lastSeenAt === null || now.getTime() - device.lastSeenAt.getTime() >= ALERT_MINUTES * MINUTE_MS;
}
