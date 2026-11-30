/**
 * Phone clock-in with a location fence (gap HF-3). The browser reports where the phone is; the server measures the
 * distance to each site's fence and decides. Pure.
 *
 * What this can and cannot prove: the position comes from the phone's browser, and a phone with a mock-location
 * app or a browser with its location overridden reports whatever it is told. The checks below make faking harder
 * and leave a trail (every attempt is stored with its position, accuracy and distance): a poor fix is refused, a
 * jump that no vehicle could make between two punches is refused, and HR can review the list. For sites where
 * punches are disputed, use the biometric device; the phone clock-in is a convenience for sites without one.
 */

export type Point = { latitude: number; longitude: number };
export type FencedSite = Point & { id: string; name: string; fenceMeters: number };

const EARTH_RADIUS_M = 6_371_000;
/** A fix less accurate than this (metres) says too little about where the person is. */
export const MAX_ACCURACY_METERS = 100;
/** Faster than this between two punches (km/h) is not travel by road. */
export const MAX_SPEED_KMH = 160;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle distance in metres (haversine). */
export function distanceMeters(a: Point, b: Point): number {
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h)));
}

export type FenceVerdict =
  | { ok: true; site: FencedSite; distance: number }
  | { ok: false; reason: string; site: FencedSite | null; distance: number | null };

/** True for coordinates on Earth. */
export function validPoint(p: Point): boolean {
  return (
    Number.isFinite(p.latitude) &&
    Number.isFinite(p.longitude) &&
    Math.abs(p.latitude) <= 90 &&
    Math.abs(p.longitude) <= 180
  );
}

/** Whether a position is inside the fence of any site: the nearest site decides, and a weak fix is refused. */
export function checkFence(position: Point & { accuracyMeters: number | null }, sites: FencedSite[]): FenceVerdict {
  if (!validPoint(position))
    return { ok: false, reason: "The phone did not report a usable position.", site: null, distance: null };
  if (sites.length === 0)
    return { ok: false, reason: "No site has a location fence yet. Ask HR to set one.", site: null, distance: null };
  if (position.accuracyMeters !== null && position.accuracyMeters > MAX_ACCURACY_METERS)
    return {
      ok: false,
      reason: `The phone's position is only accurate to ${position.accuracyMeters} m. Move to open sky and try again (at most ${MAX_ACCURACY_METERS} m).`,
      site: null,
      distance: null,
    };
  const nearest = sites
    .map((site) => ({ site, distance: distanceMeters(position, site) }))
    .sort((a, b) => a.distance - b.distance)[0];
  if (nearest.distance > nearest.site.fenceMeters)
    return {
      ok: false,
      reason: `You are ${nearest.distance} m from ${nearest.site.name}; the fence is ${nearest.site.fenceMeters} m.`,
      site: nearest.site,
      distance: nearest.distance,
    };
  return { ok: true, site: nearest.site, distance: nearest.distance };
}

/** True when the move from the last accepted punch to this one is faster than a road vehicle could go. */
export function impossibleTravel(from: { point: Point; at: Date }, to: { point: Point; at: Date }): boolean {
  const hours = Math.max((to.at.getTime() - from.at.getTime()) / 3_600_000, 1 / 3600);
  const km = distanceMeters(from.point, to.point) / 1000;
  return km / hours > MAX_SPEED_KMH && km > 1;
}
