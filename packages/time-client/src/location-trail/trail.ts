import { classifyPoint } from "./geo";
import type { TrailRow, TrailSample, TrailSite } from "./types";

/**
 * One day's trail as a list (no map): each point's place name, time,
 * and whether it was inside a work-site geofence, oldest first.
 */
export function buildDayTrail(samples: readonly TrailSample[],
  date: string, sites: readonly TrailSite[]): TrailRow[] {
  return samples.filter((s) => s.at.slice(0, 10) === date)
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((s) => {
      const c = classifyPoint(s.lat, s.lng, sites);
      const site = c.inside ? sites.find((x) => x.id === c.siteId) : null;
      return { placeName: s.placeName, at: s.at, inside: c.inside,
        siteId: site?.id ?? null, siteName: site?.name ?? null,
        distanceM: c.distanceM };
    });
}

/** How many rows were inside and outside (for "Why this figure"). */
export function trailCounts(rows: readonly TrailRow[])
  : { total: number; inside: number; outside: number } {
  const inside = rows.filter((r) => r.inside).length;
  return { total: rows.length, inside, outside: rows.length - inside };
}
