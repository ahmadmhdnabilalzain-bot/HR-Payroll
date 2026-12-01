/**
 * Distance connector for mileage claims (B6-4). Pure: no clock, no
 * network. A connector answers one question: how far is it from one
 * place to another, in whole kilometres, and where did the answer come
 * from. The demo connector below reads a fixed table of fictional places;
 * a real connector would implement the same interface later.
 */
export type DistanceResult =
  | { ok: true; km: number; source: string }
  | { ok: false; reason: "unknown-place" | "same-place" };

export interface DistanceConnector {
  id: string;
  label: string;
  distanceKm(from: string, to: string): DistanceResult;
}

export interface DemoPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

/**
 * Fictional places in the UAE. The names are invented for the demo and
 * the coordinates only roughly place them in an emirate; they are not
 * real addresses.
 */
export const DEMO_PLACES: readonly DemoPlace[] = [
  { id: "p-palm-grove", name: "Palm Grove Offices, Dubai",
    lat: 25.1, lng: 55.15 },
  { id: "p-harbour-yard", name: "Harbour Yard Depot, Dubai",
    lat: 25.27, lng: 55.29 },
  { id: "p-sand-dunes", name: "Sand Dunes Clinic, Dubai",
    lat: 25.05, lng: 55.4 },
  { id: "p-falcon-heights", name: "Falcon Heights Tower, Abu Dhabi",
    lat: 24.47, lng: 54.37 },
  { id: "p-coral-bay", name: "Coral Bay Warehouse, Abu Dhabi",
    lat: 24.35, lng: 54.5 },
  { id: "p-desert-rose", name: "Desert Rose Site, Al Ain",
    lat: 24.21, lng: 55.76 },
  { id: "p-pearl-creek", name: "Pearl Creek Branch, Sharjah",
    lat: 25.35, lng: 55.4 },
  { id: "p-date-grove", name: "Date Grove Plant, Ajman",
    lat: 25.4, lng: 55.45 },
  { id: "p-cliff-view", name: "Cliff View Office, Ras Al Khaimah",
    lat: 25.79, lng: 55.96 },
  { id: "p-oasis-gate", name: "Oasis Gate Store, Fujairah",
    lat: 25.12, lng: 56.34 },
  { id: "p-mirage-park", name: "Mirage Park Centre, Umm Al Quwain",
    lat: 25.56, lng: 55.55 },
  { id: "p-sunset-port", name: "Sunset Port Yard, Abu Dhabi",
    lat: 24.8, lng: 54.65 },
];

/**
 * Roads are longer than the straight line between two points. The demo
 * multiplies the great-circle distance by this factor (our own rule of
 * thumb, not measured) and rounds to whole kilometres.
 */
export const ROAD_FACTOR = 1.2;

const EARTH_KM = 6371;
const rad = (d: number): number => d * Math.PI / 180;

/** Great-circle distance in km (haversine). */
export function greatCircleKm(a: DemoPlace, b: DemoPlace): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

export const DEMO_CONNECTOR_LABEL = "Demo distance connector";

/** The fixed-table connector: great circle x 1.2, whole km, symmetric. */
export const DemoDistanceConnector: DistanceConnector = {
  id: "demo-distance",
  label: DEMO_CONNECTOR_LABEL,
  distanceKm(from, to) {
    const a = DEMO_PLACES.find((p) => p.id === from);
    const b = DEMO_PLACES.find((p) => p.id === to);
    if (a === undefined || b === undefined) {
      return { ok: false, reason: "unknown-place" };
    }
    if (a.id === b.id) return { ok: false, reason: "same-place" };
    const km = Math.max(1, Math.round(greatCircleKm(a, b) * ROAD_FACTOR));
    return { ok: true, km, source: DEMO_CONNECTOR_LABEL };
  },
};
