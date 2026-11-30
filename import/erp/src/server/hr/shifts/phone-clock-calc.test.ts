import { describe, expect, it } from "vitest";
import { checkFence, distanceMeters, impossibleTravel, type FencedSite } from "./phone-clock-calc";

const yard: FencedSite = { id: "y", name: "Mussafah yard", latitude: 24.3562, longitude: 54.4821, fenceMeters: 150 };

describe("phone clock-in fence (HF-3)", () => {
  it("measures distances on the ground", () => {
    expect(distanceMeters(yard, yard)).toBe(0);
    // 0.001 degrees of latitude is about 111 m.
    expect(distanceMeters(yard, { latitude: 24.3572, longitude: 54.4821 })).toBeGreaterThan(105);
    expect(distanceMeters(yard, { latitude: 24.3572, longitude: 54.4821 })).toBeLessThan(117);
  });

  it("accepts a position inside the fence and refuses one outside it", () => {
    expect(checkFence({ latitude: 24.3566, longitude: 54.4824, accuracyMeters: 20 }, [yard]).ok).toBe(true);
    const outside = checkFence({ latitude: 24.37, longitude: 54.5, accuracyMeters: 20 }, [yard]);
    expect(outside.ok).toBe(false);
    if (!outside.ok) expect(outside.reason).toContain("Mussafah yard");
  });

  it("refuses a weak fix, a missing fence and nonsense coordinates", () => {
    expect(checkFence({ latitude: 24.3562, longitude: 54.4821, accuracyMeters: 500 }, [yard]).ok).toBe(false);
    expect(checkFence({ latitude: 24.3562, longitude: 54.4821, accuracyMeters: 10 }, []).ok).toBe(false);
    expect(checkFence({ latitude: 124, longitude: 54, accuracyMeters: 10 }, [yard]).ok).toBe(false);
  });

  it("flags a jump no vehicle could make between two punches", () => {
    const abuDhabi = { point: { latitude: 24.4539, longitude: 54.3773 }, at: new Date("2026-11-16T05:00:00Z") };
    const dubai = { point: { latitude: 25.2048, longitude: 55.2708 }, at: new Date("2026-11-16T05:10:00Z") };
    expect(impossibleTravel(abuDhabi, dubai)).toBe(true);
    expect(impossibleTravel(abuDhabi, { ...dubai, at: new Date("2026-11-16T07:00:00Z") })).toBe(false);
  });
});
