import { PHONE_CLOCK_PACKS } from "../rules/phone-clock-pack";
import { requireParam, selectPack } from "../rules/select";
import type { ParamValue } from "../rules/types";

/**
 * Phone clock-in with a location fence. The phone reports where it
 * is; this measures the distance to each site's fence and decides.
 * Pure. The position comes from the phone, which can be told to
 * report anything: the checks make faking harder and the caller keeps
 * every attempt on record. Where punches are disputed, use a device.
 */
export type Point = { latitude: number; longitude: number };
export type FencedSite = Point &
  { id: string; name: string; fenceMeters: number };

export type PhoneParams = {
  maxAccuracyMeters: number;
  maxSpeedKmh: number;
  minTravelKm: number;
};

export function phoneParams(
  onDate: string,
  overrides?: Record<string, ParamValue>,
): PhoneParams {
  const pack = selectPack(PHONE_CLOCK_PACKS, onDate);
  const n = (k: string): number =>
    Number(requireParam(pack, k, overrides).value);
  return {
    maxAccuracyMeters: n("phoneMaxAccuracyMeters"),
    maxSpeedKmh: n("phoneMaxSpeedKmh"),
    minTravelKm: n("phoneMinTravelKm"),
  };
}

const EARTH_RADIUS_M = 6_371_000;
const radians = (d: number): number => (d * Math.PI) / 180;

/** Great-circle distance in whole metres (haversine). */
export function distanceMeters(a: Point, b: Point): number {
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.latitude)) *
    Math.cos(radians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h)));
}

export type FenceVerdict =
  | { ok: true; site: FencedSite; distance: number }
  | {
    ok: false;
    code: string;
    params: Record<string, string>;
    site: FencedSite | null;
    distance: number | null;
  };

/** True for coordinates on Earth. */
export function validPoint(p: Point): boolean {
  return Number.isFinite(p.latitude) && Number.isFinite(p.longitude) &&
    Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180;
}

const refuse = (code: string, params: Record<string, string> = {},
  site: FencedSite | null = null, distance: number | null = null):
  FenceVerdict => ({ ok: false, code, params, site, distance });

/** Inside the fence of any site? The nearest decides; weak fix refused. */
export function checkFence(
  position: Point & { accuracyMeters: number | null },
  sites: FencedSite[],
  p: PhoneParams,
): FenceVerdict {
  if (!validPoint(position)) return refuse("PHONE_NO_POSITION");
  if (sites.length === 0) return refuse("PHONE_NO_FENCE");
  const acc = position.accuracyMeters;
  if (acc !== null && acc > p.maxAccuracyMeters) {
    return refuse("PHONE_WEAK_FIX", {
      accuracy: String(acc), max: String(p.maxAccuracyMeters) });
  }
  const nearest = sites
    .map((site) => ({ site, distance: distanceMeters(position, site) }))
    .sort((a, b) => a.distance - b.distance)[0]!;
  if (nearest.distance > nearest.site.fenceMeters) {
    return refuse("PHONE_OUTSIDE_FENCE", {
      distance: String(nearest.distance), site: nearest.site.name,
      fence: String(nearest.site.fenceMeters) },
      nearest.site, nearest.distance);
  }
  return { ok: true, site: nearest.site, distance: nearest.distance };
}

/** True when the move between two punches is faster than a road vehicle. */
export function impossibleTravel(
  from: { point: Point; at: Date },
  to: { point: Point; at: Date },
  p: PhoneParams,
): boolean {
  const hours = Math.max((to.at.getTime() - from.at.getTime()) / 3_600_000,
    1 / 3600);
  const km = distanceMeters(from.point, to.point) / 1000;
  return km / hours > p.maxSpeedKmh && km > p.minTravelKm;
}
