import { describe, expect, it } from "vitest";
import { EXPENSE_AUDIT_CHECKS } from "../src/audit/allowlist-expenses";
import { HR_CHECKS } from "../src/audit/hr-allowlist";
import { TAX_AUDIT_CHECKS } from "../src/tax/audit-keys";

describe("Plan 12 audit keys", () => {
  it("never override another plan's key (spread last)", () => {
    const others = new Set([...Object.keys(HR_CHECKS),
      ...Object.keys(EXPENSE_AUDIT_CHECKS)]);
    expect(Object.keys(TAX_AUDIT_CHECKS).filter((k) => others.has(k)))
      .toEqual([]);
  });
});
