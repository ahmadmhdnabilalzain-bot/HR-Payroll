/**
 * The geofence switch (Setup > Devices) is OFF by default. The
 * navigation registry has no state in hand (its functions take only a
 * role), so the clock slice writes the switch here whenever it changes
 * and at each render (the same pattern as talentx/switch/mirror.ts), and
 * `geoAreaOn` reads it. With the switch off the work-sites page leaves
 * no panel entry, search hit or bar word, and its route is refused.
 */

/** Area ids that exist only while the geofence switch is on. */
export const GEO_AREA_IDS: readonly string[] = ["time.work-sites"];

let geoOn = false;

export function mirrorGeo(on: boolean): void {
  geoOn = on;
}

export function geoAreaOn(areaId: string): boolean {
  return !GEO_AREA_IDS.includes(areaId) || geoOn;
}

/** Tests: back to off. */
export function resetGeo(): void {
  geoOn = false;
}
