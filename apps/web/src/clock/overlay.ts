import { useDemo } from "../demo/state";
import type { LiveOf } from "../ops/model";
import { alertsToday, liveRow, type ClockAlert } from "./model";

/** What the Time boards read: today's rows as the clock has them, and
 * the clock's alerts. Both are empty for a role that may not read them. */
export function useClockOverlay(): { live: LiveOf;
  alerts(people: readonly string[]): ClockAlert[] } {
  const { data, state } = useDemo();
  return {
    live: (id) => liveRow(data, state, id),
    alerts: (people) => alertsToday(data, state, people),
  };
}
