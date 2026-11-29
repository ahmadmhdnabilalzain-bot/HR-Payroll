import { randomUUID } from "node:crypto";
import {
  TenantConfigFull,
  TenantConfigView,
  TenantVersionList,
  TenantVersionView,
} from "@payroll/contract";
import {
  PACKS,
  SECTOR_PROFILES,
  SUB_PROFILES,
  WORD_KEYS,
  WPS_STATES,
} from "@payroll/tenant";
import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded, type SeedUser } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * Tenant configuration routes (spec step 11, T10 reading side): read
 * only, resolved from the profile row, the stored versions and the
 * layers the build ships. Every role reads the small view; the owner
 * reads the whole config and the stored packs; nothing of another
 * company is visible; a stored shape this build does not know is a loud
 * error.
 */
describe("tenant configuration routes", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let a: Seeded;
  let b: Seeded;
  const as = (s: Seeded, u: SeedUser, path: string) =>
    call(ctx.app, u.token, s.companyId, "GET", path);
  const sql = (q: string, p: unknown[]) => ctx.deps.db.query(q, p);
  /** The company name seedCompany signs up with. */
  const NAME_A = "tenant-a Trading LLC";

  /** A profile row, a version holding `pack` and the current pointer. */
  async function store(s: Seeded, sector: string, route: string,
    pack: unknown, digest: string, subProfile: string | null = null):
    Promise<void> {
    const at = "2026-11-29T08:00:00.000Z";
    await sql(`INSERT INTO tenant_profile (company_id, kind, sector,
      sub_profile, base_version, sector_version, created_at, updated_at,
      wps_route) VALUES ($1, 'production', $2, $3, '1', '1', $4, $4, $5)`,
    [s.companyId, sector, subProfile, at, route]);
    const id = randomUUID();
    await sql(`INSERT INTO tenant_config_versions (id, company_id,
      version, digest, pack, created_at) VALUES ($1, $2, 1, $3, $4, $5)`,
    [id, s.companyId, digest, JSON.stringify(pack), at]);
    await sql(`INSERT INTO tenant_config_current (company_id, version_id,
      updated_at) VALUES ($1, $2, $3)`, [s.companyId, id, at]);
  }

  beforeAll(async () => {
    ctx = await makeApp();
    a = await seedCompany(ctx, "tenant-a");
    b = await seedCompany(ctx, "tenant-b");
  });

  it("a company with no profile reads the safe default, marked unset",
    async () => {
      for (const u of [a.owner, a.hr, a.manager, a.employee]) {
        const r = await as(a, u, "/v1/tenant/config");
        expect(r.status, r.text).toBe(200);
        const v = TenantConfigView.parse(r.body);
        expect(v).toMatchObject({ sector: "sme", subProfile: null,
          wpsRoute: "required", profileState: "unset", version: null,
          kind: "production" });
        expect(v.words["theEmployer"]).toBe("the company");
      }
    });

  it("the small view carries no security, access or integrations",
    async () => {
      const r = await as(a, a.employee, "/v1/tenant/config");
      expect(Object.keys(r.body).sort()).toEqual(["kind", "modules",
        "name", "nameAr", "profileState", "sector", "subProfile",
        "version", "words", "wordsAr", "wpsRoute"]);
      const text = JSON.stringify(r.body);
      for (const k of ["security", "ipAllowList", "secretRef",
        "retention", "onboarding"]) expect(text).not.toContain(k);
    });

  it("the served words are exactly the words the packages know",
    async () => {
      const r = await as(a, a.owner, "/v1/tenant/config");
      expect(Object.keys(r.body.words).sort())
        .toEqual([...WORD_KEYS].sort());
      expect(Object.keys(r.body.wordsAr).sort())
        .toEqual([...WORD_KEYS].sort());
    });

  it("the full config, versions and packs are for the owner only",
    async () => {
      for (const path of ["/v1/tenant/config/full", "/v1/tenant/versions",
        "/v1/tenant/versions/1"]) {
        for (const u of [a.hr, a.manager, a.employee]) {
          const r = await as(a, u, path);
          expect(r.status, `${path} ${r.text}`).toBe(403);
        }
      }
    });

  it("the owner reads the whole config with where each value came from",
    async () => {
      const r = await as(a, a.owner, "/v1/tenant/config/full");
      expect(r.status, r.text).toBe(200);
      const f = TenantConfigFull.parse(r.body);
      expect(f.current).toBeNull();
      expect(f.clientPackId).toBeNull();
      expect(f.provenance["sector.profile"]).toBe("sector");
      expect(f.provenance["identity.name"]).toBe("client");
      expect(f.config).toHaveProperty("security");
      expect((f.config as { identity: { name: string } }).identity.name)
        .toBe(NAME_A);
    });

  it("a stored pack is resolved on its layers; the company's own " +
    "name and route win", async () => {
    const pack = PACKS["najma"]!;
    await store(a, "insurer", "excluded", pack, pack.digest);
    const r = await as(a, a.hr, "/v1/tenant/config");
    const v = TenantConfigView.parse(r.body);
    expect(v).toMatchObject({ sector: "insurer", wpsRoute: "excluded",
      profileState: "set", version: 1, kind: "production" });
    expect(v.name).toBe(NAME_A);
    expect(v.words["theEmployer"]).toBe("the insurer");
    expect(v.words["employer"]).toBe(NAME_A);
    expect(v.modules["commissions"]).toMatchObject({ enabled: true });
    const full = TenantConfigFull.parse(
      (await as(a, a.owner, "/v1/tenant/config/full")).body);
    expect(full.clientPackId).toBe("najma-demo");
    expect(full.current).toMatchObject({ version: 1, source: "pack",
      digest: pack.digest });
    expect(full.provenance["words.employer"]).toBe("client");
  });

  it("lists the versions and returns one stored pack", async () => {
    const l = TenantVersionList.parse(
      (await as(a, a.owner, "/v1/tenant/versions")).body);
    expect(l.items).toHaveLength(1);
    expect(l.items[0]).toMatchObject({ version: 1, source: "pack",
      current: true });
    const one = await as(a, a.owner, "/v1/tenant/versions/1");
    const v = TenantVersionView.parse(one.body);
    expect(v.pack["packFormat"]).toBe(1);
    expect((await as(a, a.owner, "/v1/tenant/versions/2")).status)
      .toBe(404);
    expect((await as(a, a.owner, "/v1/tenant/versions/0")).status)
      .toBe(400);
  });

  it("another company sees none of it", async () => {
    const l = await as(b, b.owner, "/v1/tenant/versions");
    expect(TenantVersionList.parse(l.body).items).toEqual([]);
    expect((await as(b, b.owner, "/v1/tenant/versions/1")).status)
      .toBe(404);
    const v = TenantConfigView.parse(
      (await as(b, b.owner, "/v1/tenant/config")).body);
    expect(v).toMatchObject({ sector: "sme", profileState: "unset" });
    expect(JSON.stringify(v)).not.toContain("Najma");
  });

  it("an unknown stored shape is a loud error, not a guess", async () => {
    const c = await seedCompany(ctx, "tenant-c");
    await store(c, "sme", "required", { surprise: true },
      `sha256-${"c".repeat(64)}`);
    const r = await as(c, c.hr, "/v1/tenant/config");
    expect(r.status).toBe(500);
    expect(JSON.stringify(r.body)).not.toContain("surprise");
  });

  it("the wire lists match the tenant package's lists", () => {
    expect(SECTOR_PROFILES.length).toBeGreaterThan(0);
    expect(SUB_PROFILES.length).toBeGreaterThan(0);
    expect(WPS_STATES).toEqual(["required", "excluded", "unconfirmed"]);
  });
});
