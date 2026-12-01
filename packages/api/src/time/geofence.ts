import {
  distanceBand,
  insideFence,
  metresBetween,
  nearestSite,
  type DistanceBand,
  type FenceReading,
  type WorkSite,
} from "@payroll/contract";

export interface GeofenceOutcome {
  result: "inside" | "outside" | "no-location" | "not-applied";
  siteId: string | null;
  distanceBand: DistanceBand | null;
}

export type GeofenceMode = "off" | "record" | "require";
export type Reading = FenceReading;

/**
 * Mode off: not applied (the reading is ignored). No reading or no
 * active site: no-location. Else the nearest active site, and the one
 * shared rule (`insideFence`, in @payroll/contract) decides inside or
 * outside. The distance is returned as a band only; neither the exact
 * metres nor the reading is returned.
 */
export function evaluateGeofence(mode: GeofenceMode, sites: WorkSite[],
  reading: Reading | null, allowanceM: number): GeofenceOutcome {
  if (mode === "off") {
    return { result: "not-applied", siteId: null, distanceBand: null };
  }
  const active = sites.filter((s) => s.status === "active");
  const site = reading === null ? null : nearestSite(reading, active);
  if (reading === null || site === null) {
    return { result: "no-location", siteId: null, distanceBand: null };
  }
  const inside = insideFence(reading, site, allowanceM);
  return { result: inside ? "inside" : "outside", siteId: site.id,
    distanceBand: distanceBand(metresBetween(reading, site.point)) };
}
