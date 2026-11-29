import { dayView, todayOf } from "../clock/model";
import { minuteOf } from "../demo/clock-state";
import { peekTime } from "../demo/data/time-load";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { requestRows } from "../demo/time-off";
import { noShowKey } from "./state";

/**
 * Unexplained absence (24bb): a person who was due to work today (the
 * roster and the clock), has no attendance logged, no leave record, no approved
 * absence and no HR record, once the company's cut-off time has passed.
 * Before the cut-off nothing is an unexplained absence, so a fresh demo
 * has none; the demo clock (Clock card, "Demo controls") moves the day.
  *
 * Who is checked: people whose day the clock decides (they start the
 * day with no attendance logged, or have logged today) and anyone the
 * Time data shows with no record for today and no leave. The Time data
 * is a chunk that may not have loaded yet; until it has, only the
 * clock's people count.
 */
export interface Unexplained {
  /** `${employeeId}|${date}`, also the item page's id (with `:`). */
  key: string;
  employeeId: string;
  date: string;
  /** Shift start, minutes from midnight; null when no shift is known. */
  shiftStart: number | null;
  /** Kept open by HR for now. */
  keptOpen: boolean;
}

const covers = (r: { startDate: string; endDate: string }, date: string):
  boolean => r.startDate <= date && date <= r.endDate;

/** Seeded and session leave that explains today (booked or waiting). */
function onLeave(d: DemoData, s: DemoState, id: string, date: string):
  boolean {
  return requestRows(d, s).some((r) => r.employeeId === id &&
    (r.state === "booked" || r.state === "waiting") && covers(r, date));
}

function candidates(d: DemoData, date: string): string[] {
  const t = peekTime();
  const ids = new Set<string>();
  if (t !== null) {
    for (const id of t.activeToday) {
      const day = t.days.find((x) => x.employeeId === id &&
        x.date === date);
      if (day === undefined) ids.add(id);
    }
  }
  for (const p of d.people.people()) {
    if (d.clock.startsNotIn(p.id)) ids.add(p.id);
  }
  return [...ids];
}

/** Today's unexplained absences, oldest key first. */
export function unexplainedToday(d: DemoData, s: DemoState): Unexplained[] {
  const date = todayOf(d);
  if (minuteOf(s.clockNow) < minuteOf(s.absenceSettings.cutoff)) return [];
  const out: Unexplained[] = [];
  for (const id of candidates(d, date)) {
    const p = d.people.person(id);
    if (p === null || p.status === "left" || p.joinedOn > date) continue;
    const shift = d.clock.shift(id, date);
    if (shift !== null && !shift.working) continue;
    if (dayView(d, s, id, date).inMinute !== null) continue;
    if (onLeave(d, s, id, date)) continue;
    if (s.absences.some((r) => !r.voided && r.employeeId === id &&
      covers(r, date))) continue;
    const key = noShowKey(id, date);
    const mark = s.absenceMarks[key];
    if (mark?.status === "settled") continue;
    out.push({ key, employeeId: id, date, shiftStart: shift?.start ?? null,
      keptOpen: mark?.status === "kept-open" });
  }
  return out.sort((a, b) => a.key.localeCompare(b.key));
}

/** The item page id of an unexplained absence (no "|" in a link). */
export const itemIdOf = (u: { employeeId: string; date: string }): string =>
  `${u.employeeId}:${u.date}`;

export function parseItemId(id: string): { employeeId: string;
  date: string } | null {
  const [employeeId, date, extra] = id.split(":");
  if (employeeId === undefined || date === undefined ||
    extra !== undefined || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return { employeeId, date };
}
