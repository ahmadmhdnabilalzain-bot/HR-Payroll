import { describe, expect, it } from "vitest";
import {
  EARTH_RADIUS_M,
  insideFence,
  metresBetween,
  nearestSite,
  type FencePoint,
  type FenceReading,
  type FenceSite,
} from "../src/fence";

const HQ: FencePoint = { lat: 24.4540, lng: 54.3774 };
const BR: FencePoint = { lat: 24.4667, lng: 54.3667 };

/** A point `m` metres due north of HQ on the package's sphere. */
const north = (m: number): FencePoint => ({
  lat: HQ.lat + (m / EARTH_RADIUS_M) * (180 / Math.PI),
  lng: HQ.lng,
});
const reading = (p: FencePoint, accuracyM: number): FenceReading =>
  ({ ...p, accuracyM });
const site = (id: string, point: FencePoint, radiusM: number): FenceSite =>
  ({ id, point, radiusM });

describe("distance", () => {
  it("1 degree of latitude is about 111195 m", () => {
    const d = metresBetween({ lat: 24, lng: 54 }, { lat: 25, lng: 54 });
    expect(d).toBeCloseTo(111195, 0);
  });

  it("is zero for identical points", () => {
    expect(metresBetween(HQ, HQ)).toBe(0);
  });

  it("is symmetric", () => {
    expect(metresBetween(HQ, BR)).toBeCloseTo(metresBetween(BR, HQ), 9);
  });
});

describe("in-fence boundary", () => {
  it("a reading exactly on the centre is inside", () => {
    const s = site("hq", HQ, 150);
    expect(insideFence(reading(HQ, 0), s, 50)).toBe(true);
  });

  it("a reading just inside the radius is inside", () => {
    const s = site("hq", HQ, 150);
    expect(insideFence(reading(north(149.9), 0), s, 50)).toBe(true);
  });

  it("exactly on the radius boundary, with accuracy 0, is inside", () => {
    const edge = north(150);
    const s = site("hq", HQ, metresBetween(HQ, edge));
    expect(insideFence(reading(edge, 0), s, 50)).toBe(true);
  });

  it("just outside the radius, with accuracy 0, is outside", () => {
    const s = site("hq", HQ, 149.9);
    expect(insideFence(reading(north(150), 0), s, 50)).toBe(false);
  });
});

describe("accuracy allowance", () => {
  // Radius 150 m; the reading is 170 m from the centre.
  const s = site("hq", HQ, 150);
  const out = north(170);

  it("slack up to the allowance counts: 30 m accuracy, 50 m allowance",
    () => {
      expect(insideFence(reading(out, 30), s, 50)).toBe(true);
    });

  it("slack beyond the allowance does not: 30 m accuracy, 10 m allowance",
    () => {
      expect(insideFence(reading(out, 30), s, 10)).toBe(false);
    });

  it("accuracy above the allowance is capped at the allowance", () => {
    // Reading 200 m out; uncapped 100 m accuracy would reach it, the
    // 30 m allowance (150 + 30 = 180) does not.
    const far = north(200);
    expect(insideFence(reading(far, 100), s, 30)).toBe(false);
  });
});

describe("nearest site", () => {
  it("picks the nearest site", () => {
    const near = site("b", north(100), 150);
    const far = site("a", north(3000), 150);
    expect(nearestSite(HQ, [far, near])?.id).toBe("b");
  });

  it("ties go to the lower id", () => {
    const first = site("b", BR, 150);
    const second = site("a", BR, 150);
    expect(nearestSite(HQ, [first, second])?.id).toBe("a");
  });

  it("an empty list gives null", () => {
    expect(nearestSite(HQ, [])).toBeNull();
  });
});
