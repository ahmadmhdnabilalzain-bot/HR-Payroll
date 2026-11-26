import { describe, expect, it } from "vitest";
import { CHANNEL_AUDIT_CHECKS } from "../src/audit/allowlist-channels";
import { DOCUMENT_AUDIT_CHECKS } from "../src/audit/allowlist-documents";
import { EXPENSE_AUDIT_CHECKS } from "../src/audit/allowlist-expenses";
import { TIME_CHECKS } from "../src/audit/allowlist-time";
import { HR_CHECKS } from "../src/audit/hr-allowlist";
import { MEETING_AUDIT_CHECKS } from "../src/audit/allowlist-meetings";
import { AUDIT_KEYS } from "../src/audit/allowlist";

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
  it("Plan 14 shares no key with any other list or the core keys",
    () => {
      const plans = [EXPENSE_AUDIT_CHECKS, HR_CHECKS, TIME_CHECKS,
        DOCUMENT_AUDIT_CHECKS, CHANNEL_AUDIT_CHECKS];
      const others = new Set(plans.flatMap((p) => Object.keys(p)));
      const mine = Object.keys(MEETING_AUDIT_CHECKS);
      expect(mine.filter((k) => others.has(k))).toEqual([]);
      // No spread replaced a key: the lists' sizes add up exactly.
      const planKeys = [...plans, MEETING_AUDIT_CHECKS]
        .flatMap((p) => Object.keys(p));
      expect(new Set(planKeys).size).toBe(planKeys.length);
      const core = AUDIT_KEYS.filter((k) => !planKeys.includes(k));
      expect(mine.filter((k) => core.includes(k))).toEqual([]);
      expect(AUDIT_KEYS.length).toBe(core.length + planKeys.length);
    });
});
