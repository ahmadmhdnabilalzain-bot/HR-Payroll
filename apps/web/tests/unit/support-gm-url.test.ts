import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";
import { mayOpen } from "../../src/nav/registry";
import type { AreaRoute } from "../../src/nav/types";

/**
 * The Support access page is HR and IT only (security review, D). A GM
 * who types its address is refused by the shell's guard (mayOpen), the
 * same mechanism the nav tests use. The switch is on, so only the role
 * decides.
 */
beforeEach(() => mirrorFeatures({ ...FEATURE_OFF, "support-access": true }));
afterEach(() => resetFeatures());

const SUPPORT_PAGE: AreaRoute = { section: "setup",
  rest: ["security", "support"] };

describe("Support access page: by URL", () => {
  it("refuses the General manager", () => {
    expect(mayOpen("gm", SUPPORT_PAGE)).toBe(false);
  });
  it("opens for HR and for IT", () => {
    expect(mayOpen("hr", SUPPORT_PAGE)).toBe(true);
    expect(mayOpen("it", SUPPORT_PAGE)).toBe(true);
  });
  it("refuses an employee", () => {
    expect(mayOpen("employee", SUPPORT_PAGE)).toBe(false);
  });
});
