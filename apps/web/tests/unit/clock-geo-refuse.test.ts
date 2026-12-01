import { describe, expect, it } from "vitest";
import { effectiveRule } from "../../src/clock/geo-rules";

/** Ruling 12: the company setting decides refusal; default is flag. */
describe("effective site rule", () => {
  it("off: a block rule is a flag; the other rules keep their meaning", () => {
    expect(effectiveRule("block", false)).toBe("flag");
    expect(effectiveRule("reason", false)).toBe("reason");
    expect(effectiveRule("flag", false)).toBe("flag");
  });

  it("on: every site refuses outside, as the server does", () => {
    expect(effectiveRule("block", true)).toBe("block");
    expect(effectiveRule("reason", true)).toBe("block");
    expect(effectiveRule("flag", true)).toBe("block");
  });
});
