/**
 * Continuous location punching for field staff: the shapes the pure
 * helpers share. Times are local wall-clock text in the UAE
 * (`YYYY-MM-DDTHH:MM`), so no helper needs a clock or a time zone.
 */

/** A work site's geofence: a centre and a radius in metres. */
export interface TrailSite {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radiusM: number;
}

/** One fictional place the Demo location source can report. */
export interface TrailPlace {
  id: string;
  name: string;
  /** Rounded to 3 decimals (about 100 m), never finer. */
  lat: number;
  lng: number;
}

/** One sampled point. */
export interface TrailSample {
  /** Local time, `YYYY-MM-DDTHH:MM`. */
  at: string;
  lat: number;
  lng: number;
  /** The place the point is nearest to, as the source names it. */
  placeName: string;
}

/** A shift on one day, in minutes from midnight. */
export interface ShiftWindow {
  date: string;
  startMin: number;
  endMin: number;
}

/** One entry of a person's append-only consent record. */
export interface ConsentEvent {
  decision: "agree" | "withdraw";
  /** Local time of the decision, `YYYY-MM-DDTHH:MM`. */
  at: string;
}

/** What `classifyPoint` returns: the nearest site and the distance. */
export interface PointClass {
  inside: boolean;
  siteId: string | null;
  /** Metres to the nearest site's centre, whole metres; null when
   * there is no site. */
  distanceM: number | null;
}

/** One row of a day trail (no map: words and times only). */
export interface TrailRow {
  placeName: string;
  at: string;
  inside: boolean;
  /** The work site the point is inside, or null when outside. */
  siteId: string | null;
  siteName: string | null;
  distanceM: number | null;
}
