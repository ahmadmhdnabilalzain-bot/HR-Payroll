import { round3 } from "./geo";
import type { TrailPlace, TrailSample, TrailSite } from "./types";

/**
 * The Demo location source: fictional places in the UAE, fixed in this
 * table, with coordinates rounded to 3 decimals. No device is read and
 * no real place, company or person is named. The same person and the
 * same times always give the same points.
 */
export const DEMO_PLACES: readonly TrailPlace[] = [
  { id: "pl-1", name: "Sahra Trading Yard", lat: 25.197, lng: 55.274 },
  { id: "pl-2", name: "Falaj Business Park", lat: 25.118, lng: 55.2 },
  { id: "pl-3", name: "Marjan Service Centre", lat: 24.454, lng: 54.377 },
  { id: "pl-4", name: "Ghaf Tree Warehouse", lat: 25.346, lng: 55.421 },
  { id: "pl-5", name: "Dana Bay Depot", lat: 25.405, lng: 55.513 },
  { id: "pl-6", name: "Wadi Shams Workshop", lat: 25.789, lng: 55.943 },
];

/** The demo's two fictional work sites, each on one of the places. */
export const DEMO_SITES: readonly TrailSite[] = [
  { id: "site-hq", name: "Head office site", lat: 25.197, lng: 55.274,
    radiusM: 250 },
  { id: "site-ad", name: "Abu Dhabi branch site", lat: 24.454,
    lng: 54.377, radiusM: 250 },
];

/** A small stable number from text (not a secret, not random). */
export function seedOf(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i++) {
    h = (h * 31 + text.charCodeAt(i)) % 100003;
  }
  return h;
}

export class DemoLocationSource {
  readonly kind = "demo" as const;
  readonly label = "Demo location source";
  private readonly seed: number;

  constructor(seedText: string) {
    this.seed = seedOf(seedText);
  }

  /** The point for the n-th sample of a day: a place on the route and
   * a drift of 0 to 2 thousandths of a degree north (0 to about 220 m),
   * which keeps a point at a work site inside its 250 m fence. */
  pointAt(at: string, n: number): TrailSample {
    const place = DEMO_PLACES[(this.seed + n) % DEMO_PLACES.length]!;
    const drift = ((this.seed + n * 7) % 3) / 1000;
    return { at, lat: round3(place.lat + drift), lng: round3(place.lng),
      placeName: place.name };
  }

  /** Points for the given times, numbering from `from`. */
  batch(times: readonly string[], from = 0): TrailSample[] {
    return times.map((at, i) => this.pointAt(at, from + i));
  }
}
