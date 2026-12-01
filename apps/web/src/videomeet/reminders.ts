/**
 * The two reminders of an interview with a video link: 24 hours and 15
 * minutes before its start. Pure. An interview's moment is its own date
 * and "HH:MM"; "now" is the demo clock (the demo's date and its clock
 * time). Moments compare as "YYYY-MM-DD HH:MM" text, so no Date is made.
 */
export type ReminderKey = "day" | "quarter";

export const REMINDER_KEYS: readonly ReminderKey[] = ["day", "quarter"];

export interface Moment { iso: string; time: string }

export type ReminderState = "scheduled" | "due" | "sent";

const pad = (n: number): string => String(n).padStart(2, "0");

const minutesOf = (t: string): number => Number(t.slice(0, 2)) * 60 +
  Number(t.slice(3, 5));

const clockOf = (m: number): string => `${pad(Math.floor(m / 60))}:` +
  pad(m % 60);

/** The moment a reminder is due. The 15-minute one may fall on the day
 * before (an interview at 00:10). */
export function reminderAt(iso: string, time: string, key: ReminderKey,
  addDays: (iso: string, n: number) => string): Moment {
  if (key === "day") return { iso: addDays(iso, -1), time };
  const left = minutesOf(time) - 15;
  return left >= 0 ? { iso, time: clockOf(left) }
    : { iso: addDays(iso, -1), time: clockOf(left + 1440) };
}

const text = (m: Moment): string => `${m.iso} ${m.time}`;

/** Due when the demo's clock has reached the moment (equal counts). */
export const isDue = (at: Moment, now: Moment): boolean =>
  text(now) >= text(at);

export function reminderState(at: Moment, now: Moment, sent: boolean)
  : ReminderState {
  if (sent) return "sent";
  return isDue(at, now) ? "due" : "scheduled";
}
