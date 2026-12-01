import { describe, expect, it } from "vitest";
import { seesAmounts } from "../../src/docread/access";
import { mayReadDiffs } from "../../src/auditdiff/model";
import { amountsHidden } from "../../src/ui/mask";

/**
 * Money for a support seat (security review, B2): always masked, whatever
 * the Hide amounts switch says, and never read as HR's diffs. The seat
 * carries the base employee role and a supportId (sign-in.ts).
 */
describe("support seat: money is always masked", () => {
  const seat = { role: "employee", hideAmounts: false, supportId: "sup-1" };
  it("masks amounts with Hide amounts off", () => {
    expect(amountsHidden(seat)).toBe(true);
    expect(seesAmounts(seat)).toBe(false);
  });
  it("keeps the same viewer unmasked when it is not a support seat", () => {
    const hr = { role: "hr", hideAmounts: false, supportId: null };
    expect(amountsHidden(hr)).toBe(false);
    expect(seesAmounts(hr)).toBe(true);
  });
  it("refuses the old and new values of a salary or bank account", () => {
    expect(mayReadDiffs("employee", false, "sup-1")).toBe(false);
    expect(mayReadDiffs("hr", false, "sup-1")).toBe(false);
    expect(mayReadDiffs("gm", false, "sup-1")).toBe(false);
  });
  it("still lets HR and the General manager read them", () => {
    expect(mayReadDiffs("hr", false)).toBe(true);
    expect(mayReadDiffs("gm", false, null)).toBe(true);
    expect(mayReadDiffs("it", false)).toBe(false);
  });
});
