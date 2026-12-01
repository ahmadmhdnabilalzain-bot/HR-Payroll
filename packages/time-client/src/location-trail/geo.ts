import type { PointClass, TrailSite } from "./types";

/**
 * Great-circle distance, copied from the api's time/geofence.ts (the
 * time client cannot import the api package). Mean Earth radius in
 * metres (IUGG): a unit choice, not a rule.
 */
const EARTH_RADIUS_M = 6371008.8;
const rad = (d: number): number => d * Math.PI / 180;

export function haversineMeters(a: { lat: number; lng: number },
  b: { lat: number; lng: number }): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** A coordinate rounded to 3 decimals (about 100 m). */
export const round3 = (v: number): number => Math.round(v * 1000) / 1000;

/**
 * The nearest site to a point, and whether the point is inside its
 * geofence: inside when the distance is at most the site's radius
 * (the edge itself counts as inside). With no site, outside and null.
 */
export function classifyPoint(lat: number, lng: number,
  sites: readonly TrailSite[]): PointClass {
  if (sites.length === 0) {
    return { inside: false, siteId: null, distanceM: null };
  }
  const best = sites.map((s) => ({ s, d: haversineMeters({ lat, lng },
    s) })).sort((x, y) => x.d - y.d || x.s.id.localeCompare(y.s.id))[0]!;
  return { inside: best.d <= best.s.radiusM, siteId: best.s.id,
    distanceM: Math.round(best.d) };
}
