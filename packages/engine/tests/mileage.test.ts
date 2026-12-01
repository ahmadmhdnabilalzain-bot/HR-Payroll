import { describe, expect, it } from "vitest";
import { adjustDistance, DEMO_PLACES, DemoDistanceConnector, priceMileage }
  from "../src/index";

describe("DemoDistanceConnector", () => {
  it("is labelled and has about twelve fictional places", () => {
    expect(DemoDistanceConnector.label).toBe("Demo distance connector");
    expect(DEMO_PLACES).toHaveLength(12);
    expect(new Set(DEMO_PLACES.map((p) => p.id)).size).toBe(12);
  });
  it("gives whole km, the same both ways", () => {
    const a = DemoDistanceConnector.distanceKm("p-palm-grove",
      "p-falcon-heights");
    const b = DemoDistanceConnector.distanceKm("p-falcon-heights",
      "p-palm-grove");
    expect(a.ok && Number.isInteger(a.km) && a.km > 50).toBe(true);
    expect(a).toEqual(b);
  });
  it("refuses an unknown place and the same place", () => {
    expect(DemoDistanceConnector.distanceKm("p-palm-grove", "nowhere"))
      .toEqual({ ok: false, reason: "unknown-place" });
    expect(DemoDistanceConnector.distanceKm("p-palm-grove", "p-palm-grove"))
      .toEqual({ ok: false, reason: "same-place" });
  });
});

describe("priceMileage", () => {
  it("multiplies whole km by the rate", () => {
    expect(priceMileage({ km: 24, perKmFils: 50 })).toBe(1200n);
  });
  it("rounds half up in fils", () => {
    expect(priceMileage({ km: 12.5, perKmFils: 33 })).toBe(413n);
    expect(priceMileage({ km: 0.5, perKmFils: 1 })).toBe(1n);
    expect(priceMileage({ km: 0.4, perKmFils: 1 })).toBe(0n);
  });
  it("prices nothing at a rate of 0", () => {
    expect(priceMileage({ km: 40, perKmFils: 0 })).toBe(0n);
  });
});

describe("adjustDistance", () => {
  it("does not flag an unchanged distance", () => {
    for (const enteredKm of [null, 22]) {
      const r = adjustDistance({ computedKm: 22, enteredKm, reason: "" });
      expect(r).toMatchObject({ adjusted: false, flag: "none",
        needsReason: false, km: 22 });
    }
  });
  it("refuses a change with an empty reason", () => {
    for (const reason of ["", "   "]) {
      expect(adjustDistance({ computedKm: 22, enteredKm: 30, reason }))
        .toMatchObject({ adjusted: false, flag: "none", needsReason: true,
          km: null });
    }
  });
  it("flags a change that has a reason", () => {
    expect(adjustDistance({ computedKm: 22, enteredKm: 30,
      reason: "Road closed, took the long way" })).toMatchObject({
      adjusted: true, flag: "distance-adjusted", needsReason: false,
      km: 30 });
  });
});
