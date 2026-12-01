import { describe, expect, it } from "vitest";
import { isDemoBuild } from "../../src/config";

describe("the demo build is the offline mock the app already has", () => {
  it("is the default: no VITE_API_MODE set", () => {
    expect(isDemoBuild({})).toBe(true);
  });

  it("is the mock when VITE_API_MODE says mock", () => {
    expect(isDemoBuild({ VITE_API_MODE: "mock" })).toBe(true);
  });

  it("is not a demo build for the live transport", () => {
    expect(isDemoBuild({ VITE_API_MODE: "http" })).toBe(false);
    expect(isDemoBuild({ VITE_API_MODE: "live" })).toBe(false);
  });
});
