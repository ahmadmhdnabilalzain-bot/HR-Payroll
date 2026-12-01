/**
 * Work-site areas and the clock-in decision, pure. Where one location
 * reading lies against a site (a circle, or its polygon when it has
 * one), how the reading's accuracy is allowed for, and what the site's
 * rule does with a clock-in that is outside or cannot be placed. No
 * device, clock or storage is read here. The app passes the reading in,
 * uses the result once and keeps only the outcome, never the coordinates.
 *
 * Geometry: distances between points use the great-circle (haversine)
 * formula on a sphere of mean radius. Polygon tests use a local flat
 * projection around the polygon's first point, which is accurate for a
 * site (a few kilometres). Polygons must not cross the 180 degree
 * meridian. A polygon, when present, is the site's area; the centre and
 * radius are then kept for display only.
 */

export interface GeoPoint { lat: number; lng: number }

/** A site's area: its centre and radius, or its polygon when it has one. */
export interface SiteArea {
  centre: GeoPoint;
  radiusM: number;
  polygon: readonly GeoPoint[] | null;
}

/** One location reading: where, and how sure (the radius in metres). */
export interface Fix extends GeoPoint { accuracyM: number }

/** A reading less sure than this cannot place a person at all. */
export const MAX_ACCURACY_M = 100;

/** Where a reading puts a person against one site. */
export type Placement =
  | { kind: "inside" }
  | { kind: "outside"; distanceM: number }
  | { kind: "unreliable"; accuracyM: number | null }
  | { kind: "none" };

/** What a site does with a clock-in that is not inside it. */
export type SiteRule = "block" | "reason" | "flag";

export type ClockInDecision =
  | { action: "allow"; flagged: boolean }
  | { action: "refuse" }
  | { action: "needs-reason" };

const EARTH_RADIUS_M = 6371008.8;
const EPS_M = 1e-6;
const MAX_POLYGON_POINTS = 50;
const rad = (d: number): number => d * Math.PI / 180;

/** Great-circle distance between two points, in metres. Pure. */
export function metresBetween(a: GeoPoint, b: GeoPoint): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) *
    Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function isValidPoint(p: GeoPoint): boolean {
  return Number.isFinite(p.lat) && Number.isFinite(p.lng) &&
    Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
}

export function isValidFix(f: Fix): boolean {
  return isValidPoint(f) && Number.isFinite(f.accuracyM) &&
    f.accuracyM >= 0;
}

interface Plane { x: number; y: number }

/** Metres east (x) and north (y) of `p` from `origin`, flat near it. */
function toPlane(p: GeoPoint, origin: GeoPoint): Plane {
  return {
    x: rad(p.lng - origin.lng) * EARTH_RADIUS_M * Math.cos(rad(origin.lat)),
    y: rad(p.lat - origin.lat) * EARTH_RADIUS_M,
  };
}

/** Twice the signed area of the ring in square metres (0 when flat). */
function twiceArea(pts: readonly Plane[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    s += a.x * b.y - b.x * a.y;
  }
  return s;
}

/** Distance from a point to a segment, in the plane (metres). */
function segmentM(p: Plane, a: Plane, b: Plane): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 :
    Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** A polygon: 3 to 50 valid points, no span over 180 degrees of
 * longitude, and a real area (not three points on one line). */
export function isValidPolygon(ring: readonly GeoPoint[]): boolean {
  if (ring.length < 3 || ring.length > MAX_POLYGON_POINTS) return false;
  if (!ring.every(isValidPoint)) return false;
  const lngs = ring.map((p) => p.lng);
  if (Math.max(...lngs) - Math.min(...lngs) > 180) return false;
  const origin = ring[0]!;
  return Math.abs(twiceArea(ring.map((p) => toPlane(p, origin)))) > EPS_M;
}

/** Inside a polygon, the boundary included. Planar, around the ring. */
function insidePlane(p: Plane, pts: readonly Plane[]): boolean {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    if (segmentM(p, a, b) <= EPS_M) return true;
  }
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i]!;
    const b = pts[j]!;
    if ((a.y > p.y) !== (b.y > p.y) &&
      p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/** Distance from a point to the site's area in metres: 0 inside it. */
export function distanceToAreaM(p: GeoPoint, area: SiteArea): number {
  if (area.polygon !== null) {
    const origin = area.polygon[0]!;
    const pts = area.polygon.map((q) => toPlane(q, origin));
    const here = toPlane(p, origin);
    if (insidePlane(here, pts)) return 0;
    let best = Infinity;
    for (let i = 0; i < pts.length; i++) {
      best = Math.min(best, segmentM(here, pts[i]!,
        pts[(i + 1) % pts.length]!));
    }
    return best;
  }
  const d = metresBetween(p, area.centre);
  return d <= area.radiusM ? 0 : d - area.radiusM;
}

/**
 * Where one reading puts a person against one site. No reading is
 * `none`. An unsure reading (accuracy over MAX_ACCURACY_M, or a
 * reading that is not valid) is `unreliable`. A reading whose accuracy
 * circle reaches the area cannot tell inside from outside, so it is
 * `unreliable` too. Otherwise `inside` (boundary included) or `outside`
 * with the distance to the area's edge in whole metres (at least 1).
 */
export function placeFix(f: Fix | null, area: SiteArea): Placement {
  if (f === null) return { kind: "none" };
  if (!isValidFix(f)) return { kind: "unreliable", accuracyM: null };
  const acc = Math.round(f.accuracyM);
  if (f.accuracyM > MAX_ACCURACY_M) return { kind: "unreliable",
    accuracyM: acc };
  const d = distanceToAreaM(f, area);
  if (d === 0) return { kind: "inside" };
  if (d <= f.accuracyM) return { kind: "unreliable", accuracyM: acc };
  return { kind: "outside", distanceM: Math.max(1, Math.round(d)) };
}

export interface SiteRef { id: string; area: SiteArea }

export interface SitePlacement { siteId: string; placement: Placement }

/** The site the reading is in, else the nearest one (ties by id). */
export function placeAtSites(f: Fix | null, sites: readonly SiteRef[])
  : SitePlacement | null {
  if (sites.length === 0) return null;
  const valid = f !== null && isValidFix(f);
  const ranked = sites.map((s) => ({ s, d: valid
    ? distanceToAreaM(f, s.area) : Infinity }))
    .sort((a, b) => a.d - b.d || (a.s.id < b.s.id ? -1 : a.s.id > b.s.id
      ? 1 : 0));
  const best = ranked[0]!.s;
  return { siteId: best.id, placement: placeFix(f, best.area) };
}

/**
 * What the site's rule does with the clock-in. Inside: allowed, not
 * flagged. Otherwise: `block` refuses; `reason` asks for a reason first
 * and then allows it, flagged; `flag` allows it, flagged. A missing or
 * unreliable reading follows the same rule as an outside one.
 */
export function decideClockIn(rule: SiteRule, p: Placement,
  reasonGiven: boolean): ClockInDecision {
  if (p.kind === "inside") return { action: "allow", flagged: false };
  if (rule === "block") return { action: "refuse" };
  if (rule === "reason") {
    return reasonGiven ? { action: "allow", flagged: true }
      : { action: "needs-reason" };
  }
  return { action: "allow", flagged: true };
}
