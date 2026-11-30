import type { EventState, MktEvent, MktRegistration } from "./model";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";

/** The moves state.ts allows (EVENT_MOVES there), for the buttons. */
export const EVENT_MOVES: Record<EventState, EventState[]> = {
  draft: ["open", "cancelled"], open: ["closed", "held", "cancelled"],
  closed: ["open", "held", "cancelled"], held: [], cancelled: [] };

export const stateWord = (say: Mkt["say"], st: string): string =>
  say(`core.es.${st}` as WordKey);
export const kindWord = (say: Mkt["say"], k: string): string =>
  say(`core.ek.${k}` as WordKey);
export const regWord = (say: Mkt["say"], st: MktRegistration["state"]):
  string => say(`core.rs.${st}` as WordKey);

/** Time of day and length as one short line: "10:00, 60 min". */
export const whenOf = (m: Mkt, x: MktEvent): string =>
  `${m.day(x.date)}, ${x.time}`;

/** Upcoming (today or later) soonest first, then past latest first. */
export function splitEvents(list: readonly MktEvent[], today: string):
  { up: MktEvent[]; past: MktEvent[] } {
  const by = (a: MktEvent, b: MktEvent): number =>
    a.date.localeCompare(b.date) || a.time.localeCompare(b.time);
  return { up: list.filter((x) => x.date >= today).sort(by),
    past: list.filter((x) => x.date < today).sort((a, b) => by(b, a)) };
}
