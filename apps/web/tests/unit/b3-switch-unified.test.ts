import { afterEach, describe, expect, it } from "vitest";
import {
  FEATURE_IDS,
  FEATURE_OFF,
  featureAreaOn,
  featureOn,
  featureSectionOn,
  mirrorFeatures,
  resetFeatures,
} from "../../src/feature-switch/mirror";
import {
  FEATURE_SWITCH_INITIAL,
  reduceFeatureSwitch,
} from "../../src/feature-switch/state";
import { FEATURE } from "../../src/feature-switch/words";

/** The B3 features run on the feature switch, not a second mechanism. */
const B3 = ["preboarding", "candidate", "benefits"] as const;

afterEach(() => resetFeatures());

describe("one switch for the three B3 features", () => {
  it("lists every feature, the B3 ones last, after the others", () => {
    expect(FEATURE_IDS).toEqual(["projects", "forecast", "demo-connectors",
      "ip-allow-list", "sign-in-code", "support-access", "uae-pass",
      "sso", "webhooks", "notices", "pension-extras", "acct-split",
      "bank-direct", "dews", "bonus-pool", "geofence", "sales-seats",
      "preboarding", "candidate", "benefits"]);
    expect(FEATURE_IDS.slice(-3)).toEqual(["preboarding", "candidate",
      "benefits"]);
  });

  it("has every B3 feature off by default", () => {
    for (const id of B3) expect(FEATURE_OFF[id]).toBe(false);
    for (const id of B3) expect(featureOn(id)).toBe(false);
  });

  it("gives every feature an English and an Arabic title", () => {
    for (const id of B3) {
      expect(FEATURE[id].title.en).not.toBe("");
      expect(FEATURE[id].title.ar).not.toBe("");
    }
  });

  it("keeps the B3 areas hidden until their own switch is on", () => {
    expect(featureAreaOn("preboarding.board")).toBe(false);
    expect(featureAreaOn("benefits.catalogue")).toBe(false);
    expect(featureAreaOn("candidate.portal")).toBe(false);
    expect(featureSectionOn("preboarding")).toBe(false);
    expect(featureSectionOn("candidate")).toBe(false);
    expect(featureSectionOn("benefits")).toBe(false);
  });

  it("opens each B3 feature's own areas only for that feature", () => {
    mirrorFeatures({ ...FEATURE_OFF, preboarding: true });
    expect(featureAreaOn("preboarding.board")).toBe(true);
    expect(featureAreaOn("benefits.catalogue")).toBe(false);
    expect(featureAreaOn("candidate.portal")).toBe(false);
    mirrorFeatures({ ...FEATURE_OFF, benefits: true });
    expect(featureAreaOn("benefits.catalogue")).toBe(true);
    expect(featureAreaOn("preboarding.board")).toBe(false);
    mirrorFeatures({ ...FEATURE_OFF, candidate: true });
    expect(featureAreaOn("candidate.portal")).toBe(true);
    expect(featureSectionOn("candidate")).toBe(true);
  });

  it("keeps the Feature switches page on by default", () => {
    expect(featureAreaOn("setup.feature-switches")).toBe(true);
  });
});

describe("the one switch: its reducer and undo", () => {
  it("HR turns benefits on, and undo takes it back", () => {
    const on = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL, {
      type: "feature-switch", feature: "benefits", on: true, by: "hr-1",
      role: "hr", at: "2026-12-01" });
    expect(on.featureOn.benefits).toBe(true);
    expect(featureOn("benefits")).toBe(true);
    const id = on.featureLog[0]!.id;
    const back = reduceFeatureSwitch(on, { type: "feature-switch-undo", id,
      by: "hr-1", role: "hr", at: "2026-12-01" });
    expect(back.featureOn.benefits).toBe(false);
    expect(featureOn("benefits")).toBe(false);
  });

  it("a role that is not HR or the General manager cannot flip it", () => {
    const same = reduceFeatureSwitch(FEATURE_SWITCH_INITIAL, {
      type: "feature-switch", feature: "candidate", on: true, by: "it-1",
      role: "it", at: "2026-12-01" });
    expect(same).toBe(FEATURE_SWITCH_INITIAL);
    expect(same.featureOn.candidate).toBe(false);
  });
});
