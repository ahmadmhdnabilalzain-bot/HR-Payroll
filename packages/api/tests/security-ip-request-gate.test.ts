import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { member, seedCompany } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * The sign-in network gate on a real request. The list is switched on
 * from an IT seat inside the list; then a request whose address cannot
 * be read is refused (fail closed), and a readable one inside is served.
 */
const LIST = "/v1/security/ip-allow-list";
const READ = "/v1/security/ip-allow-list";
const from = (ip: string) => ({ "x-forwarded-for": ip });

describe("a request whose address cannot be read", () => {
  it("is refused 403 IP_NOT_ALLOWED while the list is on, and served " +
    "from an address inside it", async () => {
    const ctx = await makeApp({ trustProxyHops: 1 });
    const s = await seedCompany(ctx, "gate-req-co");
    const it = await member(ctx, s.owner, s.companyId,
      "it.gate-req@example.com", "manager");
    await withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
      (tx) => tx.query("UPDATE memberships SET role = 'it' WHERE " +
        "company_id = $1 AND user_id = $2", [s.companyId, it.userId]));
    const on = await call(ctx.app, it.token, s.companyId, "PUT", LIST,
      { enabled: true, entries: [{ cidr: "10.20.0.0/24",
        label: "Head" }] }, from("10.20.0.5"));
    expect(on.status, on.text).toBe(200);

    for (const bad of ["010.20.0.7", "10.20.0", "not-an-address"]) {
      const r = await call(ctx.app, s.owner.token, s.companyId, "GET",
        READ, undefined, from(bad));
      expect(r.status, bad).toBe(403);
      expect(r.body.error.code, bad).toBe("IP_NOT_ALLOWED");
    }
    const ok = await call(ctx.app, s.owner.token, s.companyId, "GET",
      READ, undefined, from("10.20.0.7"));
    expect(ok.status, ok.text).toBe(200);
  });
});
