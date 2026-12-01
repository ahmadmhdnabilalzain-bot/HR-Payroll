import { afterEach, describe, expect, it } from "vitest";
import { ALL_AREAS } from "../../src/nav/areas";
import { isReachable } from "../../src/nav/registry";
import { mirrorFeatures, resetFeatures, FEATURE_OFF }
  from "../../src/feature-switch/mirror";

afterEach(() => resetFeatures());

const area = (id: string) => {
  const a = ALL_AREAS.find((x) => x.id === id);
  if (a === undefined) throw new Error(`no area ${id}`);
  return a;
};

describe("feature switches: navigation", () => {
  it("hides the projects area for HR while the switch is off", () => {
    expect(isReachable(area("time.projects"), "hr")).toBe(false);
  });

  it("shows the projects area for HR once the switch is on", () => {
    mirrorFeatures({ ...FEATURE_OFF, projects: true });
    expect(isReachable(area("time.projects"), "hr")).toBe(true);
  });

  it("the Setup switch itself is reachable by HR and not by IT", () => {
    const a = area("setup.feature-switches");
    expect(isReachable(a, "hr")).toBe(true);
    expect(isReachable(a, "gm")).toBe(true);
    expect(isReachable(a, "it")).toBe(false);
  });
});
