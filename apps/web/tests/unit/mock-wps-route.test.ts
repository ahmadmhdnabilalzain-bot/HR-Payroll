import { describe, expect, it } from "vitest";
import { codeOf, mockApi } from "../helpers/mock";

/**
 * `setWpsRoute` on the client follows `PUT /v1/company/wps-route`: an
 * owner with an MFA session only, one audit entry per change, and the
 * employer settings hidden for `excluded` and back with the route.
 */
describe("mock client: the file route", () => {
  it("an owner with MFA sets it; the settings follow the route", async () => {
    const m = mockApi();
    await m.signIn("owner@demo.test", "123456");
    const before = await m.api.getCompany();
    expect(before.wps).not.toBeNull();
    const off = await m.api.setWpsRoute("excluded");
    expect(off).toMatchObject({ wpsRoute: "excluded", wpsRouteState: "set",
      wps: null });
    const back = await m.api.setWpsRoute("required");
    expect(back.wps).toEqual(before.wps);
    expect((await m.api.getCompany()).wpsRoute).toBe("required");
  });

  it("the same value writes nothing; a change writes one entry",
    async () => {
      const m = mockApi();
      await m.signIn("owner@demo.test", "123456");
      const count = async () => (await m.api.listAuditEvents()).events
        .filter((e) => e.action === "company.wps-route.set").length;
      await m.api.setWpsRoute("required");
      expect(await count()).toBe(0);
      await m.api.setWpsRoute("unconfirmed");
      expect(await count()).toBe(1);
      const [e] = (await m.api.listAuditEvents()).events
        .filter((x) => x.action === "company.wps-route.set");
      expect(e?.data).toEqual({ from: "required", to: "unconfirmed" });
    });

  it("needs an owner and an MFA session", async () => {
    const plain = mockApi();
    await plain.signIn("owner@demo.test");
    expect(await codeOf(plain.api.setWpsRoute("excluded")))
      .toBe("MFA_REQUIRED");
    const hr = mockApi();
    await hr.signIn("hr@demo.test");
    expect(await codeOf(hr.api.setWpsRoute("excluded"))).toBe("FORBIDDEN");
  });

  it("refuses a route it does not know", async () => {
    const m = mockApi();
    await m.signIn("owner@demo.test", "123456");
    expect(await codeOf(m.api.setWpsRoute("sometimes" as never)))
      .toBe("VALIDATION_FAILED");
  });
});
