import { describe, expect, it } from "vitest";
import { featureOn, resetFeatures } from "../../src/feature-switch/mirror";
import { FEATURE_SWITCH_INITIAL, reduceFeatureSwitch,
  type FeatureSwitchAction } from "../../src/feature-switch/state";

const flip = (feature: "projects" | "forecast" | "demo-connectors",
  on: boolean, role: "hr" | "gm" | "manager" | "it" = "hr"):
  FeatureSwitchAction => ({ type: "feature-switch", feature, on,
  by: "emp-001", role, at: "2026-10-27" });
const undo = (id: number, role: "hr" | "gm" | "manager" | "it" = "hr"):
  FeatureSwitchAction => ({ type: "feature-switch-undo", id,
  by: "emp-001", role, at: "2026-10-27" });

describe("undo of a feature switch change", () => {
  it("takes the last change back and marks the entry undone", () => {
    resetFeatures();
    const on = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL,
      flip("projects", true));
    expect(on.featureOn.projects).toBe(true);
    const id = on.featureLog[0]!.id;
    const back = reduceFeatureSwitch(on, undo(id));
    expect(back.featureOn.projects).toBe(false);
    expect(back.featureLog[1]).toMatchObject({ id, undone: true });
    expect(back.featureLog[0]).toMatchObject({ feature: "projects",
      on: false, undoes: id, undone: false });
  });

  it("moves the mirror with the switch", () => {
    resetFeatures();
    const on = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL,
      flip("forecast", true));
    expect(featureOn("forecast")).toBe(true);
    reduceFeatureSwitch(on, undo(on.featureLog[0]!.id));
    expect(featureOn("forecast")).toBe(false);
  });

  it("refuses an older change when a newer one exists for the feature", () => {
    const one = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL,
      flip("demo-connectors", true));
    const firstId = one.featureLog[0]!.id;
    const two = reduceFeatureSwitch(one, flip("demo-connectors", false));
    expect(reduceFeatureSwitch(two, undo(firstId))).toBe(two);
  });

  it("refuses a second undo of the same change", () => {
    const on = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL,
      flip("projects", true));
    const id = on.featureLog[0]!.id;
    const back = reduceFeatureSwitch(on, undo(id));
    expect(reduceFeatureSwitch(back, undo(id))).toBe(back);
  });

  it("only HR and the General manager can undo", () => {
    const on = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL,
      flip("projects", true));
    const id = on.featureLog[0]!.id;
    expect(reduceFeatureSwitch(on, undo(id, "manager"))).toBe(on);
    expect(reduceFeatureSwitch(on, undo(id, "it"))).toBe(on);
    expect(reduceFeatureSwitch(on, flip("projects", false, "it")))
      .toBe(on);
  });

  it("an undo of an entry that does not exist changes nothing", () => {
    expect(reduceFeatureSwitch(FEATURE_SWITCH_INITIAL, undo(999)))
      .toBe(FEATURE_SWITCH_INITIAL);
  });
});
