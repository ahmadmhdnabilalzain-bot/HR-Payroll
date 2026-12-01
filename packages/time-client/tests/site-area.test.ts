import { describe, expect, it } from "vitest";
import {
  decideClockIn,
  distanceToAreaM,
  isValidPolygon,
  metresBetween,
  MAX_ACCURACY_M,
  placeAtSites,
  placeFix,
  type GeoPoint,
  type SiteArea,
} from "../src/site-area";

const HQ: GeoPoint = { lat: 24.4539, lng: 54.3773 };
/** Degrees of latitude for `m` metres on the package's sphere. */
const dLat = (m: number): number => m / 6371008.8 * 180 / Math.PI;
const north = (m: number): GeoPoint => ({ lat: HQ.lat + dLat(m),
  lng: HQ.lng });
const circle = (radiusM: number): SiteArea => ({ centre: HQ, radiusM,
  polygon: null });
const fix = (p: GeoPoint, accuracyM: number) => ({ ...p, accuracyM });

describe("distance", () => {
  it("0.01 degree of latitude is about 1112 m", () => {
    const d = metresBetween({ lat: 24, lng: 54 }, { lat: 24.01, lng: 54 });
    expect(d).toBeGreaterThan(1111.9);
    expect(d).toBeLessThan(1112.0);
  });

  it("is symmetric and zero for the same point", () => {
    const a = { lat: 24.2075, lng: 55.7447 };
    expect(metresBetween(a, a)).toBe(0);
    expect(metresBetween(a, HQ)).toBeCloseTo(metresBetween(HQ, a), 9);
  });

  it("is short across the 180 degree meridian", () => {
    expect(metresBetween({ lat: 0, lng: 179.9999 },
      { lat: 0, lng: -179.9999 })).toBeLessThan(30);
  });
});

describe("circle boundary", () => {
  it("a point on the edge is inside; a metre past it is outside", () => {
    const edge = placeFix(fix(north(149.9), 0), circle(150));
    expect(edge).toEqual({ kind: "inside" });
    const past = placeFix(fix(north(152), 1), circle(150));
    expect(past).toEqual({ kind: "outside", distanceM: 2 });
  });

  it("a zero radius admits only the exact centre", () => {
    expect(placeFix(fix(HQ, 0), circle(0))).toEqual({ kind: "inside" });
    expect(placeFix(fix(north(1), 0), circle(0)).kind).toBe("outside");
  });
});

describe("accuracy", () => {
  // Outside a 150 m circle by 180 m: the centre is 330 m away.
  const far = fix(north(330), 0);

  it("a reading 180 m out with 20 m accuracy is outside by 180 m", () => {
    expect(placeFix({ ...far, accuracyM: 20 }, circle(150)))
      .toEqual({ kind: "outside", distanceM: 180 });
  });

  it("an accuracy circle that reaches the area is unreliable", () => {
    expect(placeFix({ ...far, accuracyM: 190 }, circle(150)))
      .toEqual({ kind: "unreliable", accuracyM: 190 });
  });

  it("accuracy above the limit is unreliable; the limit itself is not",
    () => {
      expect(placeFix({ ...far, accuracyM: MAX_ACCURACY_M }, circle(150)))
        .toEqual({ kind: "outside", distanceM: 180 });
      expect(placeFix({ ...far, accuracyM: MAX_ACCURACY_M + 0.5 },
        circle(150)).kind).toBe("unreliable");
    });

  it("a sure reading inside the area stays inside", () => {
    expect(placeFix(fix(HQ, 90), circle(150))).toEqual({ kind: "inside" });
  });
});

const SQUARE: GeoPoint[] = [
  { lat: 24.45, lng: 54.37 }, { lat: 24.45, lng: 54.38 },
  { lat: 24.46, lng: 54.38 }, { lat: 24.46, lng: 54.37 },
];
const squareArea: SiteArea = { centre: HQ, radiusM: 10, polygon: SQUARE };
const mid = (a: GeoPoint, b: GeoPoint): GeoPoint => ({
  lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 });

describe("polygon", () => {
  it("interior, vertices and edge midpoints are inside", () => {
    expect(distanceToAreaM({ lat: 24.455, lng: 54.375 }, squareArea))
      .toBe(0);
    expect(distanceToAreaM(SQUARE[0]!, squareArea)).toBe(0);
    expect(distanceToAreaM(mid(SQUARE[0]!, SQUARE[1]!), squareArea))
      .toBe(0);
  });

  it("the polygon replaces the circle: the centre can be outside", () => {
    const off: SiteArea = { centre: HQ, radiusM: 500, polygon: [
      { lat: 24.40, lng: 54.30 }, { lat: 24.40, lng: 54.31 },
      { lat: 24.41, lng: 54.31 }] };
    expect(distanceToAreaM(HQ, off)).toBeGreaterThan(1000);
  });

  it("a notch in a concave shape is outside", () => {
    const L: GeoPoint[] = [
      { lat: 0, lng: 0 }, { lat: 0, lng: 2 }, { lat: 1, lng: 2 },
      { lat: 1, lng: 1 }, { lat: 2, lng: 1 }, { lat: 2, lng: 0 }];
    const area: SiteArea = { centre: L[0]!, radiusM: 1, polygon: L };
    expect(distanceToAreaM({ lat: 1.5, lng: 1.5 }, area)).toBeGreaterThan(0);
    expect(distanceToAreaM({ lat: 0.5, lng: 1.5 }, area)).toBe(0);
  });

  it("winding order does not matter", () => {
    const rev = { ...squareArea, polygon: [...SQUARE].reverse() };
    const p = { lat: 24.455, lng: 54.375 };
    expect(distanceToAreaM(p, rev)).toBe(distanceToAreaM(p, squareArea));
  });

  it("validity: needs three points, real area, no 180 span", () => {
    expect(isValidPolygon(SQUARE)).toBe(true);
    expect(isValidPolygon(SQUARE.slice(0, 2))).toBe(false);
    const line = [{ lat: 1, lng: 1 }, { lat: 1, lng: 2 }, { lat: 1, lng: 3 }];
    expect(isValidPolygon(line)).toBe(false);
    expect(isValidPolygon([{ lat: 0, lng: -170 }, { lat: 1, lng: 170 },
      { lat: 1, lng: 0 }])).toBe(false);
    expect(isValidPolygon([{ lat: 91, lng: 0 }, { lat: 0, lng: 1 },
      { lat: 1, lng: 1 }])).toBe(false);
    expect(isValidPolygon(Array.from({ length: 51 }, (_, i) => ({
      lat: 0, lng: i * 0.001 + (i % 2) * 0.001 })))).toBe(false);
  });
});

describe("reading that cannot be placed", () => {
  it("no reading is none", () => {
    expect(placeFix(null, circle(150))).toEqual({ kind: "none" });
  });

  it("an invalid reading is unreliable with no accuracy", () => {
    expect(placeFix({ lat: 95, lng: 0, accuracyM: 5 }, circle(150)))
      .toEqual({ kind: "unreliable", accuracyM: null });
    expect(placeFix({ ...HQ, accuracyM: Number.NaN }, circle(150)).kind)
      .toBe("unreliable");
    expect(placeFix({ ...HQ, accuracyM: -1 }, circle(150)).kind)
      .toBe("unreliable");
  });
});

describe("nearest site", () => {
  const near = { id: "b", area: circle(150) };
  const far = { id: "a", area: { centre: north(3000), radiusM: 150,
    polygon: null } };

  it("the site the reading is in wins, else the nearest", () => {
    expect(placeAtSites(fix(HQ, 5), [far, near])?.siteId).toBe("b");
    expect(placeAtSites(fix(north(2990), 5), [far, near])?.siteId)
      .toBe("a");
  });

  it("ties go to the lower id; no sites gives null", () => {
    const tie = { id: "a", area: circle(150) };
    expect(placeAtSites(fix(HQ, 5), [near, tie])?.siteId).toBe("a");
    expect(placeAtSites(fix(HQ, 5), [])).toBeNull();
  });

  it("no reading still names a site, placed as none", () => {
    expect(placeAtSites(null, [near])).toEqual({ siteId: "b",
      placement: { kind: "none" } });
  });
});

describe("clock-in decision", () => {
  const out = { kind: "outside", distanceM: 180 } as const;
  const inside = { kind: "inside" } as const;
  const unsure = { kind: "unreliable", accuracyM: 150 } as const;
  const none = { kind: "none" } as const;

  it("inside is always allowed and not flagged", () => {
    for (const rule of ["block", "reason", "flag"] as const) {
      expect(decideClockIn(rule, inside, false))
        .toEqual({ action: "allow", flagged: false });
    }
  });

  it("block refuses outside, unsure and missing readings", () => {
    for (const p of [out, unsure, none]) {
      expect(decideClockIn("block", p, true)).toEqual({ action: "refuse" });
    }
  });

  it("reason asks for a reason first, then allows it flagged", () => {
    expect(decideClockIn("reason", out, false))
      .toEqual({ action: "needs-reason" });
    expect(decideClockIn("reason", none, true))
      .toEqual({ action: "allow", flagged: true });
  });

  it("flag allows outside, unsure and missing readings, flagged", () => {
    for (const p of [out, unsure, none]) {
      expect(decideClockIn("flag", p, false))
        .toEqual({ action: "allow", flagged: true });
    }
  });
});
