import {
  attendees, endTime, meetsOn, type Meeting,
} from "../../meetings/model";
import { addDaysIso, daysBetweenIso } from "../ctx";
import type { CalendarEvent, CalendarPort } from "./port";

/**
 * The demo adapter: it reads the app's own Meetings feed and nothing
 * else, and keeps only when, how long and who (the port's contract).
 * A real adapter is a later job that needs the company's own calendar
 * account.
 */
export function demoCalendar(items: readonly Meeting[], asOf: string)
  : CalendarPort {
  return {
    info: { id: "demo-calendar", demo: true, asOf },
    events: (from, to) => {
      const n = daysBetweenIso(from, to);
      const out: CalendarEvent[] = [];
      for (let i = 0; i <= n; i++) {
        const day = addDaysIso(from, i);
        for (const m of items) {
          if (!meetsOn(m, day)) continue;
          out.push({ ref: `${m.id}@${day}`, date: day, start: m.time,
            end: endTime(m.time, m.durationMin),
            organiserId: m.organiserId, attendeeIds: attendees(m) });
        }
      }
      return out.sort((a, b) => a.date.localeCompare(b.date) ||
        a.start.localeCompare(b.start) || a.ref.localeCompare(b.ref));
    },
  };
}
