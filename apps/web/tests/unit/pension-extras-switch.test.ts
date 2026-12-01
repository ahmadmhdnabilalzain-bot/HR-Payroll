import { afterEach, describe, expect, it } from "vitest";
import { ALL_AREAS } from "../../src/nav/areas";
import {
  FEATURE_IDS,
  FEATURE_OFF,
  featureAreaOn,
  featureOn,
  resetFeatures,
} from "../../src/feature-switch/mirror";
import {
  FEATURE_SWITCH_INITIAL,
  reduceFeatureSwitch,
} from "../../src/feature-switch/state";
import type { FeatureSwitchAction } from "../../src/feature-switch/state";

afterEach(() => resetFeatures());

const flip = (on: boolean): FeatureSwitchAction => ({ type:
  "feature-switch", feature: "pension-extras", on, by: "emp-001",
  role: "hr", at: "2026-12-01" });

describe("pension extras switch", () => {
  it("is in the feature list and OFF by default", () => {
    expect(FEATURE_IDS).toContain("pension-extras");
    expect(FEATURE_OFF["pension-extras"]).toBe(false);
    expect(FEATURE_SWITCH_INITIAL.featureOn["pension-extras"]).toBe(false);
    expect(featureOn("pension-extras")).toBe(false);
  });

  it("turning it on sets the flag and writes a log entry", () => {
    const s = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL, flip(true));
    expect(s.featureOn["pension-extras"]).toBe(true);
    expect(featureOn("pension-extras")).toBe(true);
    expect(s.featureLog).toHaveLength(1);
    expect(s.featureLog[0]).toMatchObject({ feature: "pension-extras",
      on: true, by: "emp-001", role: "hr", at: "2026-12-01",
      undone: false });
  });

  it("the undo reverses the flip and marks the entry undone", () => {
    const on = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL, flip(true));
    const id = on.featureLog[0]!.id;
    const back = reduceFeatureSwitch(on, { type: "feature-switch-undo",
      id, by: "emp-001", role: "hr", at: "2026-12-01" });
    expect(back.featureOn["pension-extras"]).toBe(false);
    expect(featureOn("pension-extras")).toBe(false);
    expect(back.featureLog[1]).toMatchObject({ id, undone: true });
    expect(back.featureLog[0]).toMatchObject({ feature: "pension-extras",
      on: false, undoes: id });
  });

  it("owns no area: any area of its name is always on", () => {
    expect(featureAreaOn("pension.anything")).toBe(true);
    const named = ALL_AREAS.filter((a) => a.id.startsWith("pension-extras"));
    expect(named).toEqual([]);
  });
});
