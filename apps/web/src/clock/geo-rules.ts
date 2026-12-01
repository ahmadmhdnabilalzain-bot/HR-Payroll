import {
  distanceBand,
  insideFence,
  metresBetween,
  nearestSite,
  type DistanceBand,
  type FenceReading,
  type FenceSite,
} from "../api/contract";
import type { ClockPlace } from "../demo/data/clock-types";
import type { GeoOutcome } from "../demo/clock-state";

/**
 * Where a clock-in is checked against the company's sites, and what the
 * company setting does with it. Pure: the places and the setting are
 * passed in. The in-fence rule itself is `insideFence` in
 * @payroll/contract (Ruling B); this file only chooses the site and
 * maps the result. A site is a point and a radius (Ruling D).
 */

/** The company's accuracy allowance in metres (the server's default). */
export const ACCURACY_ALLOWANCE_M = 50;

/** The sites as the shared rule reads them. */
export function sitesOf(places: readonly ClockPlace[]): FenceSite[] {
  return places.map((p) => ({ id: p.id, radiusM: p.radiusM,
    point: { lat: p.lat, lng: p.lng } }));
}

/** One clock-in checked against the nearest site. */
export interface GeoCheck {
  placeId: string;
  placeName: string;
  outcome: GeoOutcome;
  /** The distance band when outside: never exact metres. */
  distanceBand: DistanceBand | null;
  accuracyM: number | null;
}

/**
 * The check for one reading against the company's sites. Null when there
 * are no sites. No reading is `no-location`, checked against the first
 * site by id so the page can name it.
 */
export function checkAgainst(fix: FenceReading | null,
  places: readonly ClockPlace[],
  allowanceM: number = ACCURACY_ALLOWANCE_M): GeoCheck | null {
  const sites = sitesOf(places);
  if (sites.length === 0) return null;
  const site = fix === null
    ? [...sites].sort((a, b) => a.id < b.id ? -1 : 1)[0]!
    : nearestSite(fix, sites)!;
  const name = places.find((p) => p.id === site.id)?.name ?? site.id;
  if (fix === null) {
    return { placeId: site.id, placeName: name, outcome: "no-location",
      distanceBand: null, accuracyM: null };
  }
  const inside = insideFence(fix, site, allowanceM);
  return {
    placeId: site.id, placeName: name,
    outcome: inside ? "inside" : "outside",
    distanceBand: inside ? null
      : distanceBand(metresBetween(fix, site.point)),
    accuracyM: Math.round(fix.accuracyM),
  };
}

/** What the company setting does with a clock-in. */
export interface ClockInDecision {
  action: "allow" | "refuse";
  /** Allowed although outside or unplaced: flagged for HR review. */
  flagged: boolean;
}

/**
 * Inside is allowed and not flagged. Outside or unplaced is recorded and
 * flagged when the company setting is off (the default, Ruling A), and
 * refused when it is on.
 */
export function decideClockIn(outcome: GeoOutcome,
  refuseOutside: boolean): ClockInDecision {
  if (outcome === "inside") return { action: "allow", flagged: false };
  if (refuseOutside) return { action: "refuse", flagged: false };
  return { action: "allow", flagged: true };
}

/** Where the non-geofence record places a reading (no accuracy allowance,
 * as before). The same in-fence rule with an allowance of zero. */
export type Geofence =
  | { kind: "at"; place: ClockPlace; distanceM: number }
  | { kind: "away"; nearest: ClockPlace; distanceM: number }
  | { kind: "unknown" };

export function geofence(r: FenceReading | null,
  places: readonly ClockPlace[]): Geofence {
  if (r === null || places.length === 0) return { kind: "unknown" };
  const sites = sitesOf(places);
  const site = nearestSite(r, sites)!;
  const place = places.find((p) => p.id === site.id)!;
  const d = Math.round(metresBetween(r, site.point));
  return insideFence(r, site, 0) ? { kind: "at", place, distanceM: d }
    : { kind: "away", nearest: place, distanceM: d };
}

/** The store fields one geofenced clock event keeps (never coordinates). */
export interface GeoFields {
  placeId: string | null;
  placeName: string | null;
  away: boolean;
  /** The distance band of an outside reading (never metres). */
  distanceBand: DistanceBand | null;
  accuracyM: number | null;
  geoOutcome: GeoOutcome | null;
  geoFlagged: boolean;
}
