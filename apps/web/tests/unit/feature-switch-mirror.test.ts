import { afterEach, describe, expect, it } from "vitest";
import {
  featureAreaOn,
  featureSectionOn,
  mirrorFeatures,
  resetFeatures,
  FEATURE_OFF,
} from "../../src/feature-switch/mirror";
import {
  FEATURE_SWITCH_INITIAL,
  reduceFeatureSwitch,
} from "../../src/feature-switch/state";

afterEach(() => resetFeatures());

const PROJECT_AREAS = ["time.projects", "time.project-resources",
  "projects.list", "pay.forecast", "pay.forecast.detail",
  "setup.demo-connectors", "demo-connectors.run"];
const UNRELATED = ["people.everyone", "pay.run", "setup.company",
  "forecast-tools.x", "time.leave", "setup.feature-switches"];

describe("feature switches: the mirror", () => {
  it("hides the areas of a feature that is off", () => {
    expect(featureAreaOn("time.projects")).toBe(false);
    expect(featureAreaOn("pay.forecast")).toBe(false);
    expect(featureAreaOn("setup.demo-connectors")).toBe(false);
    expect(featureAreaOn("projects.list")).toBe(false);
    expect(featureAreaOn("demo-connectors.run")).toBe(false);
  });

  it("shows the areas of a feature that is on, and only those", () => {
    mirrorFeatures({ ...FEATURE_OFF, projects: true });
    expect(featureAreaOn("time.projects")).toBe(true);
    expect(featureAreaOn("time.project-resources")).toBe(true);
    expect(featureAreaOn("pay.forecast")).toBe(false);
    expect(featureAreaOn("setup.demo-connectors")).toBe(false);
  });

  it("leaves every unrelated area always on", () => {
    for (const id of UNRELATED) expect(featureAreaOn(id), id).toBe(true);
    mirrorFeatures({ projects: false, forecast: false,
      "demo-connectors": false, geofence: false });
    for (const id of UNRELATED) expect(featureAreaOn(id), id).toBe(true);
  });

  it("gates the section of a feature, and no other section", () => {
    expect(featureSectionOn("projects")).toBe(false);
    expect(featureSectionOn("forecast")).toBe(false);
    expect(featureSectionOn("demo-connectors")).toBe(false);
    expect(featureSectionOn("people")).toBe(true);
    expect(featureSectionOn("feature-switches")).toBe(true);
    mirrorFeatures({ ...FEATURE_OFF, forecast: true });
    expect(featureSectionOn("forecast")).toBe(true);
    expect(featureSectionOn("projects")).toBe(false);
  });

  it("matches the state after each flip, and writing twice is harmless",
    () => {
      let s = FEATURE_SWITCH_INITIAL;
      const flipTo = (feature: "projects" | "forecast" | "demo-connectors" |
        "geofence", on: boolean) => {
        s = reduceFeatureSwitch(s, { type: "feature-switch", feature, on,
          by: "emp-001", role: "hr", at: "2026-12-01" });
        expect(featureAreaOn(areaOf[feature])).toBe(s.featureOn[feature]);
      };
      const areaOf = { projects: "time.projects", forecast: "pay.forecast",
        "demo-connectors": "setup.demo-connectors",
        geofence: "time.work-sites" };
      flipTo("projects", true);
      flipTo("forecast", true);
      flipTo("forecast", false);
      mirrorFeatures(s.featureOn);
      mirrorFeatures(s.featureOn);
      expect(featureAreaOn("time.projects")).toBe(true);
      expect(featureAreaOn("pay.forecast")).toBe(false);
      flipTo("demo-connectors", true);
      expect(s.featureOn).toEqual({ projects: true, forecast: false,
        "demo-connectors": true, geofence: false });
    });

  it("names every feature area that is listed", () => {
    for (const id of PROJECT_AREAS) {
      expect(featureAreaOn(id), id).toBe(false);
    }
  });
});
