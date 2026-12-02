import { afterEach, describe, expect, it } from "vitest";
import {
  FEATURE_IDS,
  FEATURE_OFF,
  resetFeatures,
  type FeatureId,
} from "../../src/feature-switch/mirror";
import {
  FEATURE_SWITCH_INITIAL,
  reduceFeatureSwitch,
  type FeatureSwitchSlice,
} from "../../src/feature-switch/state";

const start: FeatureSwitchSlice = FEATURE_SWITCH_INITIAL;
const flip = (s: FeatureSwitchSlice, feature: FeatureId, on: boolean,
  role: "hr" | "gm" | "manager" | "it" | "employee" = "hr") =>
  reduceFeatureSwitch(s, { type: "feature-switch", feature, on,
    by: "emp-001", role, at: "2026-12-01" });

afterEach(() => resetFeatures());

describe("feature switches: state", () => {
  it("all twenty start OFF, with an empty log", () => {
    expect(FEATURE_IDS).toEqual(["projects", "forecast", "demo-connectors",
      "ip-allow-list", "sign-in-code", "support-access", "uae-pass",
      "sso", "webhooks", "notices", "pension-extras", "acct-split",
      "bank-direct", "dews", "bonus-pool", "geofence", "sales-seats",
      "preboarding", "candidate", "benefits"]);
    expect(start.featureOn).toEqual(FEATURE_OFF);
    for (const id of FEATURE_IDS) expect(start.featureOn[id]).toBe(false);
    expect(start.featureLog).toEqual([]);
  });

  it("a flip on writes one log entry with who, role and the demo date",
    () => {
      const s = flip(start, "projects", true);
      expect(s.featureOn.projects).toBe(true);
      expect(s.featureLog).toHaveLength(1);
      expect(s.featureLog[0]).toMatchObject({ feature: "projects",
        on: true, by: "emp-001", role: "hr", at: "2026-12-01" });
    });

  it("a flip off is a second entry, and the first stays in the log",
    () => {
      const on = flip(start, "forecast", true);
      const off = flip(on, "forecast", false, "gm");
      expect(off.featureOn.forecast).toBe(false);
      expect(off.featureLog).toHaveLength(2);
      expect(off.featureLog[0]?.role).toBe("gm");
      expect(off.featureLog[1]?.on).toBe(true);
    });

  it("a no-op flip returns the same state, so no audit line is written",
    () => {
      const s = flip(start, "demo-connectors", true);
      expect(flip(s, "demo-connectors", true)).toBe(s);
    });

  it("refuses a manager, an employee and the IT seat", () => {
    for (const role of ["manager", "employee", "it"] as const) {
      expect(flip(start, "projects", true, role)).toBe(start);
    }
  });

  it("lets the General manager flip one feature and leaves the others",
    () => {
      const s = flip(start, "projects", true, "gm");
      expect(s.featureOn).toEqual({ ...FEATURE_OFF, projects: true });
    });
});
