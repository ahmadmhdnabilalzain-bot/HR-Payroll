import { describe, expect, it } from "vitest";
import { clockPlaces } from "@payroll/demo-data";
import { distanceBand } from "../../src/api/contract";
import { demoFixToFix } from "../../src/clock/demo-fix";
import { checkAgainst, geofence } from "../../src/clock/geo-rules";

const places = clockPlaces();
const hq = places.find((p) => p.id === "hq-abu-dhabi")!;

describe("checking a clock-in against the company's sites", () => {
  it("head office at 180 m: outside head office, banded distance", () => {
    const c = checkAgainst(demoFixToFix("hq-180m", places), places);
    expect(c).toMatchObject({ placeId: "hq-abu-dhabi",
      placeName: "Head office", outcome: "outside", accuracyM: 15,
      distanceBand: distanceBand(hq.radiusM + 180) });
  });

  it("inside a site: inside, no band", () => {
    const c = checkAgainst(demoFixToFix("branch-inside", places), places);
    expect(c).toMatchObject({ placeId: "br-khalidiya", outcome: "inside",
      distanceBand: null });
  });

  it("no reading: no-location, checked against the first site by id", () => {
    const c = checkAgainst(demoFixToFix("denied", places), places);
    expect(c?.outcome).toBe("no-location");
    expect(c?.accuracyM).toBeNull();
    expect(c?.placeId).toBe([...places].map((p) => p.id).sort()[0]);
  });

  it("no sites: no check at all", () => {
    expect(checkAgainst(demoFixToFix("hq-inside", places), [])).toBeNull();
  });
});

describe("the record of a reading with no accuracy allowance", () => {
  it("inside the head office circle is at that site", () => {
    const g = geofence(demoFixToFix("hq-inside", places), places);
    expect(g).toMatchObject({ kind: "at", place: { id: "hq-abu-dhabi" } });
  });

  it("180 m outside is away from the nearest site", () => {
    const g = geofence(demoFixToFix("hq-180m", places), places);
    expect(g).toMatchObject({ kind: "away",
      nearest: { id: "hq-abu-dhabi" } });
  });

  it("no reading or no site is unknown", () => {
    expect(geofence(null, places)).toEqual({ kind: "unknown" });
    expect(geofence({ lat: 1, lng: 1, accuracyM: 1 }, [])).toEqual(
      { kind: "unknown" });
  });
});
