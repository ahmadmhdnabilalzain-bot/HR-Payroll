import { describe, expect, it } from "vitest";
import { distanceBand } from "../src/index";

describe("distanceBand boundaries", () => {
  it("maps metres to the four bands, the lower edge included", () => {
    expect(distanceBand(49.9)).toBe("under-50");
    expect(distanceBand(50)).toBe("50-200");
    expect(distanceBand(199.9)).toBe("50-200");
    expect(distanceBand(200)).toBe("200-500");
    expect(distanceBand(500)).toBe("over-500");
  });
});
