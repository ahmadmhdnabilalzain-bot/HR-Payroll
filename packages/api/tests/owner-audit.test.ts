import { describe, expect, it } from "vitest";
import { BASE_AUDIT_KEYS } from "../src/audit/allowlist";
import { OWNER_AUDIT_CHECKS } from "../src/audit/allowlist-owner";
import { ownerAudit } from "../src/audit/owner-audit";
import { withTenant } from "../src/db/tenant";
import { makeApp, signup } from "./helpers/test-app";

describe("ownerAudit", () => {
  it("refuses sensitive keys at any depth and appends safe data",
    async () => {
      const ctx = await makeApp();
      const a = await signup(ctx.app, "oaudit");
      const ev = (data: Record<string, unknown>) => withTenant(ctx.deps.db,
        { companyId: a.companyId, userId: a.userId }, (tx) =>
          ownerAudit(tx, { companyId: a.companyId,
            at: ctx.clock.now.toISOString(), actorUserId: a.userId,
            action: "gate.acknowledged", entityType: "pay-run",
            entityId: null, data: data as never }));
      await expect(ev({ note: "x" })).rejects.toMatchObject(
        { code: "AUDIT_SENSITIVE_DATA" });
      await expect(ev({ nested: { gross: "1.00" } })).rejects.toMatchObject(
        { code: "AUDIT_SENSITIVE_DATA" });
      await expect(ev({ items: [{ Fingerprint: "a" }] }))
        .rejects.toMatchObject({ code: "AUDIT_SENSITIVE_DATA" });
      const ok = await ev({ changed: ["category"] });
      expect(ok.action).toBe("gate.acknowledged");
    });
});

/**
 * The allowlists are spread into one table, so an owner key another
 * plan also defines would silently replace that plan's check.
 */
describe("Plan 11 audit keys", () => {
  it("share no key with any other plan's list", () => {
    const base = new Set(BASE_AUDIT_KEYS);
    expect(Object.keys(OWNER_AUDIT_CHECKS).filter((k) => base.has(k)))
      .toEqual([]);
  });
});
