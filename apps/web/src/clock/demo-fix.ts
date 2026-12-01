import type { ClockPlace } from "../demo/data/clock-types";
import type { Fix } from "@payroll/time-client/clock";
import type { DemoFix } from "../demo/clock-state";

/**
 * The demo's stand-in for one location reading. The demo never asks the
 * device for a place: the Demo location choice names one of these fixes,
 * and the geofence checks it the same way it would a real one. Pure: the
 * sites come in as arguments, nothing is read from a device or a clock.
 */

const EARTH_RADIUS_M = 6371008.8;
const DEMO_ACCURACY_M = 12;
const OUTSIDE_BY_M = 180;
const HQ = "hq-abu-dhabi";
const KHALIDIYA = "br-khalidiya";

/** The point `metres` due north of a site's centre. */
function northOf(site: ClockPlace, metres: number): Fix {
  const deg = metres / EARTH_RADIUS_M * 180 / Math.PI;
  return { lat: site.lat + deg, lng: site.lng, accuracyM: 15 };
}

/**
 * The fix for one demo choice, or null when the person did not allow the
 * location (or the site is not in the list). `hq-180m` sits north of the
 * head office by its radius plus 180 m, so it reads 180 m outside.
 */
export function demoFixToFix(demoFix: DemoFix,
  sites: readonly ClockPlace[]): Fix | null {
  if (demoFix === "denied") return null;
  const at = (id: string): ClockPlace | undefined =>
    sites.find((s) => s.id === id);
  if (demoFix === "hq-inside") {
    const hq = at(HQ);
    return hq === undefined ? null : { lat: hq.lat, lng: hq.lng,
      accuracyM: DEMO_ACCURACY_M };
  }
  if (demoFix === "hq-180m") {
    const hq = at(HQ);
    return hq === undefined ? null : northOf(hq, hq.radiusM + OUTSIDE_BY_M);
  }
  const khalidiya = at(KHALIDIYA);
  return khalidiya === undefined ? null : { lat: khalidiya.lat,
    lng: khalidiya.lng, accuracyM: DEMO_ACCURACY_M };
}
