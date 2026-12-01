import { afterEach, describe, expect, it } from "vitest";
import {
  FEATURE_IDS,
  FEATURE_OFF,
  featureAreaOn,
  featureOfArea,
  mirrorFeatures,
} from "../../src/feature-switch/mirror";
import {
  FEATURE_SWITCH_INITIAL,
  reduceFeatureSwitch,
  type FeatureSwitchAction,
} from "../../src/feature-switch/state";

/** The geofence is one feature switch; the mirror is reset after each. */
afterEach(() => mirrorFeatures({ ...FEATURE_OFF }));

const turn = (on: boolean): FeatureSwitchAction => ({
  type: "feature-switch", feature: "geofence", on, by: "HR", role: "hr",
  at: "2026-12-01",
});

describe("the geofence switch is a feature switch", () => {
  it("is off by default and gates the work-sites area", () => {
    expect(FEATURE_SWITCH_INITIAL.featureOn.geofence).toBe(false);
    expect(featureAreaOn("time.work-sites")).toBe(false);
  });

  it("follows the switch, and the mirror, both ways", () => {
    const s = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL, turn(true));
    expect(s.featureOn.geofence).toBe(true);
    expect(featureAreaOn("time.work-sites")).toBe(true);
    const off = reduceFeatureSwitch(s, turn(false));
    expect(off.featureOn.geofence).toBe(false);
    expect(featureAreaOn("time.work-sites")).toBe(false);
  });

  it("never gates the clock log or a person's own clock", () => {
    expect(featureAreaOn("time.clock-log")).toBe(true);
    expect(featureAreaOn("me.clock")).toBe(true);
  });

  it("is listed on the switches page and owns the work-sites area", () => {
    expect(FEATURE_IDS).toContain("geofence");
    expect(featureOfArea("time.work-sites")).toBe("geofence");
  });
});
