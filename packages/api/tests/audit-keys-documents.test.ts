import { describe, expect, it } from "vitest";
import { ASSIST_AUDIT_CHECKS } from "../src/audit/allowlist-assist";
import { CORE_AUDIT_KEYS } from "../src/audit/allowlist";
import { CHANNEL_AUDIT_CHECKS } from "../src/audit/allowlist-channels";
import { DOCUMENT_AUDIT_CHECKS } from "../src/audit/allowlist-documents";
import { EXPENSE_AUDIT_CHECKS } from "../src/audit/allowlist-expenses";
import { TIME_CHECKS } from "../src/audit/allowlist-time";
import { HR_CHECKS } from "../src/audit/hr-allowlist";

/**
 * The allowlists are spread into one table, so a Plan 7 key that
 * another plan also defines would silently replace its check (a
 * merge once turned Plan 8's `kind` into letter kinds only).
 */
describe("Plan 7 audit keys", () => {
  it("share no key with the expense, HR or time lists", () => {
    const others = new Set([...Object.keys(EXPENSE_AUDIT_CHECKS),
      ...Object.keys(HR_CHECKS), ...Object.keys(TIME_CHECKS)]);
    expect(Object.keys(DOCUMENT_AUDIT_CHECKS).filter((k) => others.has(k)))
      .toEqual([]);
  });
  it("Plan 13 shares no key with the expense, HR, time or Plan 7 lists",
    () => {
      const others = new Set([...Object.keys(EXPENSE_AUDIT_CHECKS),
        ...Object.keys(HR_CHECKS), ...Object.keys(TIME_CHECKS),
        ...Object.keys(DOCUMENT_AUDIT_CHECKS)]);
      expect(Object.keys(CHANNEL_AUDIT_CHECKS)
        .filter((k) => others.has(k))).toEqual([]);
    });
  it("Plan 17 shares no key with core or any other plan's list", () => {
    const others = new Set([...CORE_AUDIT_KEYS,
      ...Object.keys(EXPENSE_AUDIT_CHECKS), ...Object.keys(HR_CHECKS),
      ...Object.keys(TIME_CHECKS), ...Object.keys(DOCUMENT_AUDIT_CHECKS),
      ...Object.keys(CHANNEL_AUDIT_CHECKS)]);
    expect(Object.keys(ASSIST_AUDIT_CHECKS).filter((k) => others.has(k)))
      .toEqual([]);
  });
});
