import { afterEach, describe, expect, it } from "vitest";
import {
  GEO_AREA_IDS,
  geoAreaOn,
  mirrorGeo,
  resetGeo,
} from "../../src/clock/geo-mirror";
import {
  CLOCK_INITIAL,
  reduceClock,
  type ClockAction,
} from "../../src/demo/clock-state";

afterEach(() => resetGeo());

describe("geofence switch gates the work-sites area", () => {
  it("is off by default: the work-sites area is not on", () => {
    expect(CLOCK_INITIAL.clockGeo.on).toBe(false);
    expect(geoAreaOn("time.work-sites")).toBe(false);
  });

  it("follows the switch through the clock reducer", () => {
    const on: ClockAction = { type: "geo-switch", on: true, by: "x",
      when: "2026-12-01" };
    const s = reduceClock(CLOCK_INITIAL, on);
    expect(s.clockGeo.on).toBe(true);
    expect(geoAreaOn("time.work-sites")).toBe(true);
    reduceClock(s, { ...on, on: false });
    expect(geoAreaOn("time.work-sites")).toBe(false);
  });

  it("never gates areas that are not geofence areas", () => {
    mirrorGeo(false);
    expect(geoAreaOn("time.clock-log")).toBe(true);
    expect(geoAreaOn("me.clock")).toBe(true);
  });

  it("lists exactly the geofence area ids", () => {
    expect(GEO_AREA_IDS).toEqual(["time.work-sites"]);
  });
});
