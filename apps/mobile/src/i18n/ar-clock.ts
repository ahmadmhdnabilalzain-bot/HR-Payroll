// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker. Western digits throughout.
import type { Msg } from "./types";

/** Arabic strings for the clock work; keys match en-clock.ts. */
export const arClock: Record<string, Msg> = {
  "today.shift.caption": "وردية اليوم",
  "today.shift.line":
    "وردية {label}، من {start} إلى {end}، استراحة {breakMinutes} د",
  "today.shift.lineNoBreak": "وردية {label}، من {start} إلى {end}",
  "today.shift.rest": "يوم راحة",
};
