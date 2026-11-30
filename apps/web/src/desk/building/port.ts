import type { PortAdapterInfo } from "../port";

/**
 * THE BUILDING-SYSTEMS PORT (occupancy sensors and energy meters,
 * LEDGER 24k: design the port, build when accounts exist).
 *
 * It returns, per ZONE and DAY, AGGREGATE numbers only:
 *   - occupancy as a COUNT of people in the zone (an average over the
 *     day and the day's peak), a plain number;
 *   - energy use in kWh.
 * NO FIELD MAY IDENTIFY A PERSON. The port never carries who was in a
 * zone, a badge, card or door event of a person, a device or Wi-Fi or
 * location trace, a name, an id of an employee, or a time stamp that
 * could single someone out. A real adapter must reduce its source to
 * these keys before it returns, and must not be given lone-worker or
 * door-alert feeds (those track individuals and are out of scope). A
 * unit test pins an adapter's output to exactly the keys below.
 */
export interface Zone {
  /** The zone's own code ("B3"), a place, never a person. */
  id: string;
  label: string;
  /** How many people the zone is set up for: a count of seats. */
  capacity: number;
}

export interface ZoneDay {
  /** A zone id. */
  zone: string;
  /** ISO date. */
  day: string;
  /** Average number of people present over the day (whole number). */
  average: number;
  /** The most people present at one time that day (whole number). */
  peak: number;
  /** Energy used by the zone that day, whole kWh. */
  kwh: number;
}

export interface BuildingPort {
  adapter: PortAdapterInfo;
  label: { en: string; ar: string };
  zones(): readonly Zone[];
  days(): readonly ZoneDay[];
}

/** The only keys a record may have (pinned by a unit test). */
export const ZONE_KEYS = ["id", "label", "capacity"] as const;
export const DAY_KEYS = ["zone", "day", "average", "peak", "kwh"] as const;
