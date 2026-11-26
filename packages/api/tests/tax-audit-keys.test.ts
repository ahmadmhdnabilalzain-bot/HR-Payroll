import { ERROR_STATUS, TAX_ERROR_STATUS } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { CHANNEL_AUDIT_CHECKS } from "../src/audit/allowlist-channels";
import { DOCUMENT_AUDIT_CHECKS } from "../src/audit/allowlist-documents";
import { EXPENSE_AUDIT_CHECKS } from "../src/audit/allowlist-expenses";
import { TIME_CHECKS } from "../src/audit/allowlist-time";
import { HR_CHECKS } from "../src/audit/hr-allowlist";
import { TAX_AUDIT_CHECKS } from "../src/tax/audit-keys";

describe("Plan 12 keys and codes beside every other plan's", () => {
  it("audit keys never override another plan's (spread last)", () => {
    const others = new Set([...Object.keys(HR_CHECKS),
      ...Object.keys(EXPENSE_AUDIT_CHECKS),
      ...Object.keys(DOCUMENT_AUDIT_CHECKS), ...Object.keys(TIME_CHECKS),
      ...Object.keys(CHANNEL_AUDIT_CHECKS)]);
    expect(Object.keys(TAX_AUDIT_CHECKS).filter((k) => others.has(k)))
      .toEqual([]);
  });
  it("Plan 12 error codes keep their own statuses in ERROR_STATUS", () => {
    for (const [code, status] of Object.entries(TAX_ERROR_STATUS)) {
      expect(ERROR_STATUS[code as keyof typeof ERROR_STATUS], code)
        .toBe(status);
    }
  });
});
