import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { member, seedCompany } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * The sign-in network list on real requests. The request limit is checked
 * first (E): a caller over it is refused with 429 and writes no refusal
 * row. A refused caller gets one refusal row per (person, address) per
 * hour; further refusals in that hour are only counted. An IPv6 caller is
 * matched against IPv6 ranges (F), with the whole address, not a prefix.
 */
const LIST = "/v1/security/ip-allow-list";
const HOUR = 60 * 60_000;
const from = (ip: string) => ({ "x-forwarded-for": ip });

/** A company whose IT seat switches the list on from inside the range. */
async function listOn(ctx: Awaited<ReturnType<typeof makeApp>>,
  name: string, entries: { cidr: string; label: string }[]) {
  const s = await seedCompany(ctx, name);
  const it = await member(ctx, s.owner, s.companyId,
    `it.${name}@example.com`, "manager");
  await withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
    (tx) => tx.query("UPDATE memberships SET role = 'it' WHERE " +
      "company_id = $1 AND user_id = $2", [s.companyId, it.userId]));
  const on = await call(ctx.app, it.token, s.companyId, "PUT", LIST,
    { enabled: true, entries }, from("10.20.0.5"));
  expect(on.status, on.text).toBe(200);
  return s;
}

async function refusalRows(ctx: Awaited<ReturnType<typeof makeApp>>,
  companyId: string) {
  return withTenant(ctx.deps.db, { companyId, userId: null }, (tx) =>
    tx.query<{ action: string }>(
      "SELECT action FROM audit_events WHERE company_id = $1 AND " +
      "action = 'security.ip-refused' ORDER BY seq", [companyId]));
}

const HEAD = [{ cidr: "10.20.0.0/24", label: "Head" }];

describe("the request limit comes before the network list (E)", () => {
  it("an outsider over the request limit is refused 429, and writes no " +
    "refusal row", async () => {
      const ctx = await makeApp({ trustProxyHops: 1, requestLimits: {
        read: { name: "req-read", perUser: 1, perCompany: 1e9 } } });
      const s = await listOn(ctx, "e-order-co", HEAD);
      const get = () => call(ctx.app, s.owner.token, s.companyId, "GET",
        LIST, undefined, from("10.30.0.5"));
      const first = await get();
      expect(first.status).toBe(403);
      expect(first.body.error.code).toBe("IP_NOT_ALLOWED");
      const second = await get();
      expect(second.status, second.text).toBe(429);
      expect(second.body.error.code).toBe("RATE_LIMITED");
      expect(await refusalRows(ctx, s.companyId)).toHaveLength(1);
    });
});

describe("one refusal row per person and address per hour (E)", () => {
  it("further refusals in the hour are counted, not audited; a new " +
    "address or a new hour is audited again", async () => {
      const ctx = await makeApp({ trustProxyHops: 1 });
      const s = await listOn(ctx, "e-window-co", HEAD);
      const get = (ip: string) => call(ctx.app, s.owner.token,
        s.companyId, "GET", LIST, undefined, from(ip));
      for (let i = 0; i < 3; i++) {
        const r = await get("10.30.0.5");
        expect(r.status).toBe(403);
        expect(r.body.error.code).toBe("IP_NOT_ALLOWED");
      }
      expect(await refusalRows(ctx, s.companyId)).toHaveLength(1);
      expect((await get("10.31.0.5")).status).toBe(403);
      expect(await refusalRows(ctx, s.companyId)).toHaveLength(2);
      ctx.clock.advance(HOUR + 1_000);
      expect((await get("10.30.0.5")).status).toBe(403);
      expect(await refusalRows(ctx, s.companyId)).toHaveLength(3);
    });
});

describe("an IPv6 caller is matched by its whole address (F)", () => {
  it("is served from an IPv6 range that holds it, and refused from one " +
    "that does not", async () => {
      const ctx = await makeApp({ trustProxyHops: 1 });
      const s = await listOn(ctx, "f-ipv6-co", [...HEAD,
        { cidr: "2001:db8:10::/48", label: "Branch" }]);
      const get = (ip: string) => call(ctx.app, s.owner.token,
        s.companyId, "GET", LIST, undefined, from(ip));
      const inside = await get("2001:db8:10:0:1::5");
      expect(inside.status, inside.text).toBe(200);
      const outside = await get("2001:db8:20::5");
      expect(outside.status).toBe(403);
      expect(outside.body.error.code).toBe("IP_NOT_ALLOWED");
    });
});
