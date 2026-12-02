import { useDemo } from "../demo/state";
import { alertsToday } from "./alerts";
import type { ClockAlert } from "./model";

/** The Time boards' clock alerts. Empty for a role that may not read
 * them. Statuses on the screens come from clock/team-status.ts. */
export function useClockOverlay(): {
  alerts(people: readonly string[]): ClockAlert[] } {
  const { data, state } = useDemo();
  return { alerts: (people) => alertsToday(data, state, people) };
}
