import { IP_NOT_ALLOWED_MESSAGE } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { member, seedCompany, type Seeded, type SeedUser }
  from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

const HEAD = { cidr: "10.20.0.0/24", label: "Head office" };
const INSIDE = "10.20.0.77";
const OUTSIDE = "203.0.113.9";

let ctx: Ctx;
let s: Seeded;
let itUser: SeedUser;

/** A call from the chosen client address (one trusted proxy hop). */
const from = (who: SeedUser, ip: string) =>
  (method: string, path: string, body?: unknown) =>
    call(ctx.app, who.token, s.companyId, method, path, body,
      { "x-forwarded-for": ip });

/** Audit rows for the security IP list, in order. */
async function ipAudit() {
  return ctx.deps.db.query<{ action: string; entity_id: string | null;
    data: Record<string, unknown> }>(
    "SELECT action, entity_id, data FROM audit_events " +
    "WHERE company_id = $1 AND action LIKE 'security.ip%' ORDER BY seq",
    [s.companyId]);
}

beforeAll(async () => {
  ctx = await makeApp({ trustProxyHops: 1 });
  s = await seedCompany(ctx, "ipw");
  itUser = await member(ctx, s.owner, s.companyId, "it.ipw@example.com",
    "hr");
  // The IT seat is a membership role set in the tenant (see itSeat).
  await withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
    (tx) => tx.query("UPDATE memberships SET role = 'it' " +
      "WHERE company_id = $1 AND user_id = $2",
      [s.companyId, itUser.userId]));
});

describe("the list", () => {
  it("reads as switched off with no ranges when no row exists", async () => {
    const r = await from(s.owner, INSIDE)("GET",
      "/v1/security/ip-allow-list");
    expect(r.status, r.text).toBe(200);
    expect(r.body).toEqual({ enabled: false, entries: [], version: 0,
      updatedBy: null, updatedAt: null });
  });

  it("saves a range and switches on from inside it", async () => {
    const r = await from(itUser, INSIDE)("PUT",
      "/v1/security/ip-allow-list", { enabled: true, entries: [HEAD] });
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ enabled: true, entries: [HEAD],
      version: 1, updatedBy: itUser.userId });
    expect(r.body.updatedAt).not.toBeNull();
  });

  it("refuses a save that would lock out the saving address", async () => {
    const r = await from(itUser, INSIDE)("PUT",
      "/v1/security/ip-allow-list", { enabled: true,
        entries: [{ cidr: "192.0.2.0/24", label: "Elsewhere" }] });
    expect(r.status, r.text).toBe(409);
    expect(r.body.error.code).toBe("IP_LOCKOUT");
    const now = await from(itUser, INSIDE)("GET",
      "/v1/security/ip-allow-list");
    expect(now.body).toMatchObject({ enabled: true, entries: [HEAD],
      version: 1 });
  });

  it("refuses a range that is not a network with 422", async () => {
    const r = await from(itUser, INSIDE)("PUT",
      "/v1/security/ip-allow-list", { enabled: true,
        entries: [{ cidr: "10.20.0.15/24", label: "Bad host bits" }] });
    expect(r.status, r.text).toBe(422);
    expect(r.body.error.code).toBe("IP_BAD_CIDR");
    const now = await from(itUser, INSIDE)("GET",
      "/v1/security/ip-allow-list");
    expect(now.body.version).toBe(1);
  });

  it("checks an address against the list", async () => {
    const check = from(itUser, INSIDE);
    const inside = await check("POST", "/v1/security/ip-allow-list/check",
      { address: "10.20.0.5" });
    expect(inside.status).toBe(200);
    expect(inside.body).toEqual({ allowed: true, address: "10.20.0.5",
      matchedLabel: "Head office" });
    const out = await check("POST", "/v1/security/ip-allow-list/check",
      { address: OUTSIDE });
    expect(out.body).toEqual({ allowed: false, address: OUTSIDE,
      matchedLabel: null });
  });
});

describe("the tenant gate", () => {
  it("refuses a tenant call from outside an enabled list", async () => {
    const r = await from(s.owner, OUTSIDE)("GET",
      "/v1/security/ip-allow-list");
    expect(r.status, r.text).toBe(403);
    expect(r.body.error.code).toBe("IP_NOT_ALLOWED");
    expect(r.body.error.message).toBe(IP_NOT_ALLOWED_MESSAGE);
    const rows = await ipAudit();
    const refused = rows.filter((x) => x.action === "security.ip-refused");
    expect(refused).toEqual([{ action: "security.ip-refused",
      entity_id: null, data: {} }]);
  });

  it("lets the same call through from inside the list", async () => {
    const r = await from(s.owner, "10.20.0.9")("GET",
      "/v1/security/ip-allow-list");
    expect(r.status, r.text).toBe(200);
    expect(r.body.enabled).toBe(true);
  });

  it("lets every address through once the list is switched off",
    async () => {
      const off = await from(itUser, INSIDE)("PUT",
        "/v1/security/ip-allow-list", { enabled: false, entries: [HEAD] });
      expect(off.status, off.text).toBe(200);
      expect(off.body).toMatchObject({ enabled: false, version: 2 });
      const r = await from(s.owner, OUTSIDE)("GET",
        "/v1/security/ip-allow-list");
      expect(r.status, r.text).toBe(200);
    });
});

describe("audit", () => {
  it("writes one row for each change and each refusal, no addresses",
    async () => {
      const rows = await ipAudit();
      expect(rows.map((x) => x.action)).toEqual([
        "security.ip-list-saved",
        "security.ip-list-save-refused",
        "security.ip-list-save-refused",
        "security.ip-check-refused",
        "security.ip-refused",
        "security.ip-list-saved",
      ]);
      expect(rows[0]!.data).toEqual({ status: "on", count: 1, version: 1 });
      expect(rows[1]!.data).toEqual({ errorCode: "IP_LOCKOUT" });
      expect(rows[2]!.data).toEqual({ errorCode: "IP_BAD_CIDR" });
      expect(rows[5]!.data).toEqual({ status: "off", count: 1,
        version: 2 });
      expect(JSON.stringify(rows)).not.toContain(OUTSIDE);
      expect(JSON.stringify(rows)).not.toContain(INSIDE);
      expect(JSON.stringify(rows)).not.toContain("10.20.0.0/24");
    });
});
