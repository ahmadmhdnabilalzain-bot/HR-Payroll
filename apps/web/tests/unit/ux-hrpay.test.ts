import { describe, expect, it } from "vitest";
import { bandShown } from "../../src/ui/templates/FilterList";

describe("Toast lifetime (HRP-18)", () => {
  it("holds longer when it carries an Undo", async () => {
    const { lifetimeOf } = await import("../../src/ui/Toast");
    expect(lifetimeOf(undefined)).toBe(5000);
    expect(lifetimeOf(() => undefined)).toBe(8000);
  });
});

describe("FilterList summary band (HRP-21)", () => {
  it("a lone total tile is not shown as a band", () => {
    expect(bandShown([{ label: "In this list", value: 1 }])).toBe(false);
    expect(bandShown([])).toBe(false);
  });
  it("two or more figures are a band", () => {
    expect(bandShown([{ label: "a", value: 1 },
      { label: "b", value: 2 }])).toBe(true);
  });
});
