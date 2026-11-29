import { AuditEventPage, Company } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { addOwner, seedCompany, type Seeded, type SeedUser } from
  "./helpers/seed";
import { call, login, makeApp, PASSWORD } from "./helpers/test-app";

/**
 * A company whose route is NULL has none chosen (signup makes the
 * profile row since 2018, with a NULL route, and version 1): the answer
 * says `unset` (and the log notes it) while it behaves as `required`. An
 * owner with MFA sets the route; the change is a new config version,
 * which is the one way the guard of migration 2009 lets it through.
 */
describe("the salary-file route: unset, then chosen", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let owner2: SeedUser;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const put = (u: SeedUser, route: unknown) =>
    as(u, "PUT", "/v1/company/wps-route", { route });
  const q = <T>(sql: string) => ctx.deps.db.query<T>(sql, [s.companyId]);

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "routeset");
    owner2 = await addOwner(ctx, s);
  });

  it("a company never given a route reads `unset`, as `required`",
    async () => {
      const r = await as(s.hr, "GET", "/v1/company");
      expect(r.status, r.text).toBe(200);
      expect(Company.parse(r.body)).toMatchObject({ wpsRoute: "required",
        wpsRouteState: "unset" });
      expect(ctx.logs).toContainEqual(expect.objectContaining({
        event: "tenant.wps-route.unset", companyId: s.companyId,
        appliedDefault: "required" }));
      const [p] = await q<{ wps_route: string | null }>(
        "SELECT wps_route FROM tenant_profile WHERE company_id = $1");
      expect(p).toEqual({ wps_route: null });
    });

  it("only an owner may set it; HR, a manager and an employee may not",
    async () => {
      for (const u of [s.hr, s.manager, s.employee]) {
        const r = await put(u, "excluded");
        expect(r.status, r.text).toBe(403);
        expect(r.body.error.code).toBe("FORBIDDEN");
      }
      // Only the version signup wrote.
      expect(await q("SELECT 1 FROM tenant_config_versions " +
        "WHERE company_id = $1")).toHaveLength(1);
    });

  it("an owner without an MFA session is refused", async () => {
    const plain = await login(ctx.app, s.owner.email, PASSWORD);
    const r = await call(ctx.app, plain.body.token, s.companyId, "PUT",
      "/v1/company/wps-route", { route: "excluded" });
    expect(r.body.error.code).toBe("MFA_REQUIRED");
  });

  it("an unknown route is a validation error", async () => {
    const r = await put(s.owner, "exempt");
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("VALIDATION_FAILED");
  });

  it("the owner's first choice sets the route in version 2 (1 is signup's)",
    async () => {
      const r = await put(s.owner, "excluded");
      expect(r.status, r.text).toBe(200);
      expect(Company.parse(r.body)).toMatchObject({ wpsRoute: "excluded",
        wpsRouteState: "set", wps: null });
      const [p] = await q<{ wps_route: string; sector: string;
        kind: string }>("SELECT wps_route, sector, kind FROM " +
        "tenant_profile WHERE company_id = $1");
      expect(p).toMatchObject({ wps_route: "excluded", sector: "sme",
        kind: "production" });
      const v = await q<{ version: number; parent_id: string | null;
        applied_by: string; digest: string; id: string }>(
        "SELECT * FROM tenant_config_versions WHERE company_id = $1");
      v.sort((a, b) => a.version - b.version);
      expect(v).toHaveLength(2);
      expect(v[1]).toMatchObject({ version: 2, parent_id: v[0]!.id,
        applied_by: s.owner.userId });
      expect(v[1]!.digest).toMatch(/^sha256-[0-9a-f]{64}$/);
      const [cur] = await q<{ version_id: string }>(
        "SELECT version_id FROM tenant_config_current " +
        "WHERE company_id = $1");
      expect(cur!.version_id).toBe(v[1]!.id);
      const got = await as(s.hr, "GET", "/v1/company");
      expect(got.body).toMatchObject({ wpsRoute: "excluded",
        wpsRouteState: "set" });
    });

  it("the change is audited with from, to and the version, readable " +
    "through the audit route", async () => {
    const r = await as(s.owner, "GET", "/v1/audit-events?limit=100");
    expect(r.status, r.text).toBe(200);
    const page = AuditEventPage.parse(r.body);
    const rows = page.items.filter((e) => e.action ===
      "company.wps-route.set");
    expect(rows).toHaveLength(1);
    expect(rows[0]!.data).toEqual({ from: "unset", to: "excluded",
      version: 2 });
  });

  it("the same value again writes no new version", async () => {
    expect((await put(owner2, "excluded")).status).toBe(200);
    expect(await q("SELECT 1 FROM tenant_config_versions " +
      "WHERE company_id = $1")).toHaveLength(2);
  });

  it("a later change is version 3, child of version 2, through the guard",
    async () => {
      const r = await put(owner2, "unconfirmed");
      expect(r.status, r.text).toBe(200);
      expect(r.body.wpsRoute).toBe("unconfirmed");
      const v = await q<{ version: number; parent_id: string | null;
        id: string }>("SELECT version, parent_id, id FROM " +
        "tenant_config_versions WHERE company_id = $1 ORDER BY version");
      expect(v.map((x) => x.version)).toEqual([1, 2, 3]);
      expect(v[2]!.parent_id).toBe(v[1]!.id);
      const [cur] = await q<{ version_id: string }>(
        "SELECT version_id FROM tenant_config_current " +
        "WHERE company_id = $1");
      expect(cur!.version_id).toBe(v[2]!.id);
    });

  it("a route written without a version is still refused by the guard",
    async () => {
      await expect(ctx.deps.db.query(
        "UPDATE tenant_profile SET wps_route = 'required' " +
        "WHERE company_id = $1", [s.companyId]))
        .rejects.toThrow(/applied pack/);
    });

  it("choosing `required` for a never-chosen company records the choice",
    async () => {
      const other = await seedCompany(ctx, "routeset2");
      const r = await call(ctx.app, other.owner.token, other.companyId,
        "PUT", "/v1/company/wps-route", { route: "required" });
      expect(r.status, r.text).toBe(200);
      expect(r.body.wpsRouteState).toBe("set");
    });
});
