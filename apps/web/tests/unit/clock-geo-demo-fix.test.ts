import { describe, expect, it } from "vitest";
import { clockPlaces } from "@payroll/demo-data";
import {
  insideFence,
  metresBetween,
  nearestSite,
} from "../../src/api/contract";
import { demoFixToFix } from "../../src/clock/demo-fix";

const sites = clockPlaces();
const hq = sites.find((s) => s.id === "hq-abu-dhabi")!;
const site = (s: { id: string; lat: number; lng: number; radiusM: number }) =>
  ({ id: s.id, point: { lat: s.lat, lng: s.lng }, radiusM: s.radiusM });

describe("demo location fixes against the one in-fence rule", () => {
  it("head office inside: inside the head office circle", () => {
    const f = demoFixToFix("hq-inside", sites);
    expect(f).toEqual({ lat: hq.lat, lng: hq.lng, accuracyM: 12 });
    expect(insideFence(f!, site(hq), 50)).toBe(true);
  });

  it("head office 180 m: outside, 180 m past the radius", () => {
    const f = demoFixToFix("hq-180m", sites)!;
    expect(insideFence(f, site(hq), 50)).toBe(false);
    const d = metresBetween(f, site(hq).point);
    expect(Math.round(d)).toBe(hq.radiusM + 180);
    expect(nearestSite(f, sites.map(site))?.id).toBe("hq-abu-dhabi");
  });

  it("branch inside: inside the Khalidiya circle", () => {
    const k = sites.find((s) => s.id === "br-khalidiya")!;
    const f = demoFixToFix("branch-inside", sites)!;
    expect(insideFence(f, site(k), 50)).toBe(true);
  });

  it("denied: no reading at all", () => {
    expect(demoFixToFix("denied", sites)).toBeNull();
  });

  it("a missing site gives no reading", () => {
    expect(demoFixToFix("hq-inside", [])).toBeNull();
    expect(demoFixToFix("branch-inside", [])).toBeNull();
  });
});
