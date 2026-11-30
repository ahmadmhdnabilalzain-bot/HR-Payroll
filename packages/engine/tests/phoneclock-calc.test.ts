import { describe, expect, it } from "vitest";
import {
  checkFence, distanceMeters, impossibleTravel, PHONE_MESSAGES_AR,
  PHONE_MESSAGES_EN, phoneParams, validPoint, type FencedSite,
} from "../src/phoneclock";

const P = phoneParams("2026-11-30");
const site: FencedSite = { id: "s1", name: "Yard", latitude: 25.2,
  longitude: 55.27, fenceMeters: 150 };
const far: FencedSite = { id: "s2", name: "Depot", latitude: 25.3,
  longitude: 55.4, fenceMeters: 100 };

describe("distance", () => {
  it("is zero for the same point", () => {
    expect(distanceMeters(site, site)).toBe(0);
  });
  it("measures about 111 km per degree of latitude", () => {
    const d = distanceMeters({ latitude: 0, longitude: 0 },
      { latitude: 1, longitude: 0 });
    expect(Math.abs(d - 111_195)).toBeLessThan(50);
  });
});

describe("valid point", () => {
  it("accepts coordinates on Earth only", () => {
    expect(validPoint(site)).toBe(true);
    expect(validPoint({ latitude: 91, longitude: 0 })).toBe(false);
    expect(validPoint({ latitude: 0, longitude: 181 })).toBe(false);
    expect(validPoint({ latitude: Number.NaN, longitude: 0 })).toBe(false);
  });
});

describe("check fence", () => {
  const here = { latitude: 25.2005, longitude: 55.27, accuracyMeters: 20 };
  it("accepts a position inside the nearest fence", () => {
    const v = checkFence(here, [far, site], P);
    expect(v.ok && v.site.id).toBe("s1");
  });
  it("refuses an unusable position", () => {
    const v = checkFence({ latitude: 200, longitude: 0, accuracyMeters: 5 },
      [site], P);
    expect(!v.ok && v.code).toBe("PHONE_NO_POSITION");
  });
  it("refuses when no site has a fence", () => {
    const v = checkFence(here, [], P);
    expect(!v.ok && v.code).toBe("PHONE_NO_FENCE");
  });
  it("refuses a weak fix and accepts one at the limit", () => {
    const weak = checkFence({ ...here, accuracyMeters: 101 }, [site], P);
    expect(!weak.ok && weak.code).toBe("PHONE_WEAK_FIX");
    const at = (accuracyMeters: number | null) =>
      checkFence({ ...here, accuracyMeters }, [site], P).ok;
    expect(at(100)).toBe(true);
    expect(at(null)).toBe(true);
  });
  it("refuses outside the fence and says how far", () => {
    const v = checkFence({ latitude: 25.21, longitude: 55.27,
      accuracyMeters: 10 }, [site], P);
    expect(!v.ok && v.code).toBe("PHONE_OUTSIDE_FENCE");
    expect(!v.ok && v.params.site).toBe("Yard");
    expect(!v.ok && v.distance).toBeGreaterThan(150);
  });
});

describe("impossible travel", () => {
  const t0 = new Date("2026-11-30T08:00:00Z");
  const at = (min: number) => new Date(t0.getTime() + min * 60_000);
  it("flags 100 km in ten minutes", () => {
    expect(impossibleTravel({ point: { latitude: 25, longitude: 55 }, at: t0 },
      { point: { latitude: 25.9, longitude: 55 }, at: at(10) }, P)).toBe(true);
  });
  it("allows a short walk", () => {
    expect(impossibleTravel({ point: { latitude: 25, longitude: 55 }, at: t0 },
      { point: { latitude: 25.001, longitude: 55 }, at: at(10) }, P))
      .toBe(false);
  });
  it("never calls a move of 1 km or less impossible", () => {
    expect(impossibleTravel({ point: { latitude: 25, longitude: 55 }, at: t0 },
      { point: { latitude: 25.008, longitude: 55 }, at: t0 }, P)).toBe(false);
  });
  it("allows a normal drive", () => {
    expect(impossibleTravel({ point: { latitude: 25, longitude: 55 }, at: t0 },
      { point: { latitude: 25.45, longitude: 55 }, at: at(60) }, P))
      .toBe(false);
  });
});

describe("phone messages", () => {
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  it("have the same keys and placeholders in both languages", () => {
    expect(Object.keys(PHONE_MESSAGES_AR).sort())
      .toEqual(Object.keys(PHONE_MESSAGES_EN).sort());
    for (const k of Object.keys(PHONE_MESSAGES_EN)) {
      expect(holes(PHONE_MESSAGES_AR[k]!)).toBe(holes(PHONE_MESSAGES_EN[k]!));
    }
  });
});
