import { describe, expect, it } from "vitest";
import { CHANNEL_AUDIT_CHECKS } from "../src/audit/allowlist-channels";
import { DOCUMENT_AUDIT_CHECKS } from "../src/audit/allowlist-documents";
import { EXPENSE_AUDIT_CHECKS } from "../src/audit/allowlist-expenses";
import { TALENT_AUDIT_CHECKS } from "../src/audit/allowlist-talent";
import { TIME_CHECKS } from "../src/audit/allowlist-time";
import { HR_CHECKS } from "../src/audit/hr-allowlist";
import { TALENT_SENSITIVE_KEYS } from "../src/talent/audit";

/**
 * The allowlists are spread into one table, so a Plan 10 key that an
 * earlier plan also defines would silently replace its check.
 */
describe("Plan 10 audit keys", () => {
  it("share no key with any other plan's list", () => {
    const others = new Set([...Object.keys(EXPENSE_AUDIT_CHECKS),
      ...Object.keys(HR_CHECKS), ...Object.keys(TIME_CHECKS),
      ...Object.keys(DOCUMENT_AUDIT_CHECKS),
      ...Object.keys(CHANNEL_AUDIT_CHECKS)]);
    expect(Object.keys(TALENT_AUDIT_CHECKS).filter((k) => others.has(k)))
      .toEqual([]);
  });
  it("allow no sensitive talent key", () => {
    const keys = Object.keys(TALENT_AUDIT_CHECKS).map((k) =>
      k.toLowerCase());
    for (const k of TALENT_SENSITIVE_KEYS) {
      expect(keys, k).not.toContain(k.toLowerCase());
    }
  });
});
