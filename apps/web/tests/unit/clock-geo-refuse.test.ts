import { describe, expect, it } from "vitest";
import { decideClockIn } from "../../src/clock/geo-rules";

/** Ruling A and C: one company setting, off by default. */
describe("the company refusal setting decides an outside clock-in", () => {
  it("inside is allowed and never flagged, setting on or off", () => {
    expect(decideClockIn("inside", false))
      .toEqual({ action: "allow", flagged: false });
    expect(decideClockIn("inside", true))
      .toEqual({ action: "allow", flagged: false });
  });

  it("off (the default): outside is recorded and flagged, not refused", () => {
    expect(decideClockIn("outside", false))
      .toEqual({ action: "allow", flagged: true });
    expect(decideClockIn("no-location", false))
      .toEqual({ action: "allow", flagged: true });
  });

  it("on: every outside or unplaced clock-in is refused", () => {
    expect(decideClockIn("outside", true))
      .toEqual({ action: "refuse", flagged: false });
    expect(decideClockIn("no-location", true))
      .toEqual({ action: "refuse", flagged: false });
  });
});
