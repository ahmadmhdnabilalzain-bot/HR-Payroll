import { describe, expect, it } from "vitest";
import { call } from "./helpers/test-app";
import {
  approvalOf,
  auditActions,
  M_PHONE,
  postHook,
  waUser,
  waWorld,
} from "./helpers/wa-world";

const TID = "11111111-1111-4111-8111-111111111111";

/**
 * Re-review R6 ruling: enforcement is about app sessions, so turning it
 * on ends every non-owner's WhatsApp opt-in (they verify again inside
 * an SSO session); owners keep theirs, as they keep a password.
 */
describe("turning SSO enforcement on", () => {
  it("withdraws non-owner WhatsApp opt-ins and voids their taps",
    async () => {
      const w = await waWorld("ssowa");
      const { ctx, s } = w;
      await waUser(ctx, s, s.owner, "+971500000051");
      const id = await w.claim("57.00");
      const [approve] = w.buttons();
      const cur = await call(ctx.app, s.owner.token, s.companyId, "GET",
        "/v1/sso-settings");
      const on = await call(ctx.app, s.owner.token, s.companyId, "PUT",
        "/v1/sso-settings", { allowedDomains: [], googleHostedDomains: [],
          microsoftTenantIds: [TID], jitEmployees: false, enforceSso: true,
          expectedVersion: cur.body.version });
      expect(on.status, on.text).toBe(200);
      const status = async (token: string) => (await call(ctx.app, token,
        s.companyId, "GET", "/v1/me/channels")).body.whatsapp?.status;
      expect(await status(s.owner.token)).toBe("active");
      const out = (await auditActions(ctx, s)).filter((a) =>
        a.action === "whatsapp.opted-out");
      expect(out.map((a) => a.data)).toEqual([{ via: "sso-enforced" }]);
      expect((await postHook(ctx, [{ id: "se1", from: M_PHONE,
        payload: approve! }])).status).toBe(200);
      expect((await approvalOf(ctx, s, id)).status).toBe("pending");
    });
});
