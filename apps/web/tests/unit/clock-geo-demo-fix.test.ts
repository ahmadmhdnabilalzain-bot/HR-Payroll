import { describe, expect, it } from "vitest";
import { clockPlaces } from "@payroll/demo-data";
import { placeAtSites, placeFix } from "@payroll/time-client/clock";
import { demoFixToFix } from "../../src/clock/demo-fix";

const sites = clockPlaces();
const hq = sites.find((s) => s.id === "hq-abu-dhabi")!;
const area = (s: { lat: number; lng: number; radiusM: number }) => ({
  centre: { lat: s.lat, lng: s.lng }, radiusM: s.radiusM, polygon: null });

describe("demo location fixes", () => {
  it("head office inside: inside the head office circle", () => {
    const f = demoFixToFix("hq-inside", sites);
    expect(f).toEqual({ lat: hq.lat, lng: hq.lng, accuracyM: 12 });
    expect(placeFix(f, area(hq))).toEqual({ kind: "inside" });
  });

  it("head office 180 m: outside by exactly 180 m", () => {
    const f = demoFixToFix("hq-180m", sites);
    expect(f).not.toBeNull();
    expect(placeFix(f, area(hq))).toEqual({ kind: "outside",
      distanceM: 180 });
    const hit = placeAtSites(f, sites.map((s) => ({ id: s.id,
      area: area(s) })));
    expect(hit).toEqual({ siteId: "hq-abu-dhabi", placement: {
      kind: "outside", distanceM: 180 } });
  });

  it("branch inside: inside the Khalidiya circle", () => {
    const k = sites.find((s) => s.id === "br-khalidiya")!;
    const f = demoFixToFix("branch-inside", sites);
    expect(placeFix(f, area(k))).toEqual({ kind: "inside" });
  });

  it("denied: no reading at all", () => {
    expect(demoFixToFix("denied", sites)).toBeNull();
  });

  it("a missing site gives no reading", () => {
    expect(demoFixToFix("hq-inside", [])).toBeNull();
    expect(demoFixToFix("branch-inside", [])).toBeNull();
  });
});
