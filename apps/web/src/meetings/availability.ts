import {
  DAY_FROM,
  DAY_TO,
  attendees,
  meetsOn,
  minutesOf,
  overlaps,
  timeOf,
  type Meeting,
} from "./model";

/**
 * Who is free for a meeting slot (pure). A person is free, busy at
 * another meeting, or not working that day (on leave, a weekend, a
 * public holiday, not rostered) or off shift at that hour. Not working
 * is a warning on the form, never a block: the organiser may invite.
 */
export type Kind = "free" | "busy" | "leave" | "offShift" |
  "notRostered" | "weekend" | "holiday";

export interface Status { kind: Kind; title?: string; name?: string }

/** The roster's word for one person on one day: the hours worked
 * (minutes after midnight, none for a day off), or null with no roster. */
export type Work = { parts: { start: number; end: number }[] } | null;

export interface Facts {
  meetings: readonly Meeting[];
  holiday(day: string): string | null;
  onLeave(personId: string, day: string): boolean;
  roster(personId: string, day: string): Work;
  /** May the viewer read this meeting? Only then is its title shown;
   * without it a busy hour is a plain "Busy". */
  canSee?(m: Meeting): boolean;
}

const WORKING: readonly Kind[] = ["free", "busy", "offShift"];

/** The person works that day (a busy or off-shift hour still counts). */
export const isWorking = (k: Kind): boolean => WORKING.includes(k);

export const isFree = (s: Status): boolean => s.kind === "free";

/** 0 Monday to 6 Sunday, from an ISO day. */
export const weekdayOf = (iso: string): number =>
  (new Date(Date.UTC(Number(iso.slice(0, 4)),
    Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))).getUTCDay()
    + 6) % 7;

export const addDays = (iso: string, n: number): string =>
  new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10)) + n)).toISOString().slice(0, 10);

export const isWeekend = (iso: string): boolean => weekdayOf(iso) >= 5;

function dayKind(f: Facts, id: string, day: string): Status | null {
  const name = f.holiday(day);
  if (name !== null) return { kind: "holiday", name };
  if (f.onLeave(id, day)) return { kind: "leave" };
  const w = f.roster(id, day);
  if (w === null) return isWeekend(day) ? { kind: "weekend" } : null;
  return w.parts.length === 0 ? { kind: "notRostered" } : null;
}

const within = (w: Work, at: number, mins: number): boolean =>
  w === null || w.parts.some((p) => at >= p.start && at + mins <= p.end);

/** One person's status for a slot on a day. */
export function statusOf(f: Facts, id: string, day: string, time: string,
  durationMin: number): Status {
  const off = dayKind(f, id, day);
  if (off !== null) return off;
  const at = minutesOf(time);
  if (at !== null && !within(f.roster(id, day), at, durationMin)) {
    return { kind: "offShift" };
  }
  const hit = f.meetings.find((m) => meetsOn(m, day) &&
    attendees(m).includes(id) && overlaps(m.time, m.durationMin, time,
    durationMin));
  return hit === undefined ? { kind: "free" }
    : f.canSee?.(hit) === true ? { kind: "busy", title: hit.title }
      : { kind: "busy" };
}

/** The hourly cells of a person's day, from DAY_FROM to DAY_TO. */
export function strip(f: Facts, id: string, day: string):
  { time: string; status: Status }[] {
  const out: { time: string; status: Status }[] = [];
  const to = minutesOf(DAY_TO) ?? 0;
  for (let at = minutesOf(DAY_FROM) ?? 0; at < to; at += 60) {
    out.push({ time: timeOf(at), status: statusOf(f, id, day, timeOf(at),
      60) });
  }
  return out;
}

export interface Slot { date: string; time: string }

/** The first time on `day` that everyone is free, or null. */
export function firstFree(f: Facts, ids: readonly string[], day: string,
  durationMin: number): string | null {
  const last = (minutesOf(DAY_TO) ?? 0) - durationMin;
  for (let at = minutesOf(DAY_FROM) ?? 0; at <= last; at += 30) {
    const time = timeOf(at);
    if (ids.every((id) => isFree(statusOf(f, id, day, time,
      durationMin)))) return time;
  }
  return null;
}

/** Up to `count` slots where every person is free, one a day, over the
 * next `days` working days (not weekends or public holidays) from `from`
 * (the day itself counts). */
export function findFree(f: Facts, ids: readonly string[], from: string,
  durationMin: number, count = 3, days = 10): Slot[] {
  const out: Slot[] = [];
  let day = from;
  for (let seen = 0, guard = 0; seen < days && out.length < count &&
    guard < 40; guard += 1, day = addDays(day, 1)) {
    if (isWeekend(day) || f.holiday(day) !== null) continue;
    seen += 1;
    const time = firstFree(f, ids, day, durationMin);
    if (time !== null) out.push({ date: day, time });
  }
  return out;
}
