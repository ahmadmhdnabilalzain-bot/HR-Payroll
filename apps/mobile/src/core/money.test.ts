import { describe, expect, it } from "vitest";
import { LTR_ISOLATE } from "@payroll/engine";
import {
  formatFilsText, maskAmount, MINUS, showAmount,
} from "./money";

describe("formatFilsText", () => {
  it("formats the net pay in English", () => {
    expect(formatFilsText("93373094", "en"))
      .toBe("AED 933,730.94");
  });

  it("wraps Arabic in left-to-right isolates", () => {
    const [open, close] = LTR_ISOLATE.ar;
    expect(formatFilsText("93373094", "ar"))
      .toBe(`${open}AED 933,730.94${close}`);
  });

  it("uses the typographic minus for negatives", () => {
    expect(formatFilsText("-118064", "en"))
      .toBe(`${MINUS}AED 1,180.64`);
  });

  it("pads fils and handles zero", () => {
    expect(formatFilsText("5", "en")).toBe("AED 0.05");
    expect(formatFilsText("0", "en")).toBe("AED 0.00");
  });

  it("adds a plus on a rise when asked", () => {
    expect(formatFilsText("500", "en", { plus: true }))
      .toBe("+AED 5.00");
  });

  it("rejects text that is not whole fils", () => {
    expect(() => formatFilsText("9.5", "en")).toThrow(RangeError);
    expect(() => formatFilsText("", "en")).toThrow(/not whole fils/);
  });
});

describe("maskAmount", () => {
  it("hides the figure", () => {
    expect(maskAmount()).toBe("AED ••••");
    expect(maskAmount("ar")).toContain("••••");
  });

  it("showAmount masks only when hide is on", () => {
    expect(showAmount("93373094", "en", true)).toBe(maskAmount("en"));
    expect(showAmount("93373094", "en", false))
      .toBe("AED 933,730.94");
  });
});
