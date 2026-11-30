import type { Clock } from "@payroll/time-client";

export type { Clock };

/** A clock fixed at an instant the caller built (tests, demo day). */
export const fixedClock = (at: Date): Clock => ({ now: () => at });

/** Minutes since local midnight: what the time-client rules take. */
export const minuteOfDay = (c: Clock): number => {
  const d = c.now();
  return d.getHours() * 60 + d.getMinutes();
};
