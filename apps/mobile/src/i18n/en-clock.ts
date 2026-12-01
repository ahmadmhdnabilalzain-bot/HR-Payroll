import type { Msg } from "./types";

/** English strings for the clock work (see docs/mobile/README.md). */
export const enClock = {
  "today.shift.caption": "Today's shift",
  "today.shift.line":
    "{label} shift, {start} to {end}, {breakMinutes} min break",
  "today.shift.lineNoBreak": "{label} shift, {start} to {end}",
  "today.shift.rest": "Rest day",
  "shift.sh-hq": "Head office day",
  "shift.sh-branch": "Branch day",
  "shift.sh-it-night": "IT upgrade window",
  "shift.sh-late": "Late",
  "shift.sh-night": "Night",
} as const satisfies Record<string, Msg>;
