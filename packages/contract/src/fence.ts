/**
 * The one in-fence rule (controller Ruling B). Web, API and tests all
 * decide inside or outside with `insideFence`; no other copy exists.
 * Pure: no clock, device, storage or network is read here.
 *
 * A site is a point and a radius in metres (Ruling D: no polygons).
 * Distances use the great-circle (haversine) formula on a sphere of
 * mean radius, a unit choice and not law.
 */

/** Mean Earth radius in metres (IUGG). */
export const EARTH_RADIUS_M = 6371008.8;

export interface FencePoint {
  lat: number;
  lng: number;
}

/** A work site's fence: its centre and radius in metres. */
export interface FenceSite {
  id: string;
  point: FencePoint;
  radiusM: number;
}

/** One location reading: where, and how sure (the radius in metres). */
export interface FenceReading extends FencePoint {
  accuracyM: number;
}

const rad = (d: number): number => d * Math.PI / 180;

/** Great-circle distance between two points, in metres. Pure. */
export function metresBetween(a: FencePoint, b: FencePoint): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) *
    Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * THE in-fence rule. Inside when the distance from the reading to the
 * site's centre is at most the site's radius plus the reading's accuracy,
 * with that accuracy capped at the company allowance. The boundary is
 * inside. Outside otherwise.
 */
export function insideFence(reading: FenceReading, site: FenceSite,
  allowanceM: number): boolean {
  const slack = Math.min(reading.accuracyM, allowanceM);
  return metresBetween(reading, site.point) <= site.radiusM + slack;
}

/**
 * The site the reading is nearest to (ties broken by lower id). Null when
 * there is no site. Which site a reading is checked against; the rule
 * itself is `insideFence`.
 */
export function nearestSite<T extends FenceSite>(reading: FencePoint,
  sites: readonly T[]): T | null {
  let best: { s: T; d: number } | null = null;
  for (const s of sites) {
    const d = metresBetween(reading, s.point);
    if (best === null || d < best.d ||
      (d === best.d && s.id < best.s.id)) best = { s, d };
  }
  return best === null ? null : best.s;
}
