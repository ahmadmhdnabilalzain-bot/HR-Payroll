import { generateKeyPairSync, sign } from "node:crypto";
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
import { withTenant } from "../src/db/tenant";
import { applyPack } from "../src/tenant/pack-apply";
import {
  addOwner,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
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

  /** The test registry's key: packs are applied signed, as in life. */
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const signers = { "reg-1": publicKey.export({ format: "der",
    type: "spki" }).subarray(-32).toString("base64") };
  const signed = (p: { digest: string }) => ({ ...p, signature: {
    alg: "ed25519" as const, keyId: "reg-1", sig: sign(null,
      Buffer.from(p.digest), privateKey).toString("base64") } });

  /**
   * What a real apply does (migration 2018): signup already made the
   * profile and version 1, so the pack is the NEXT version, signed and
   * reviewed by a second owner, and the profile changes in the same
   * transaction (the guard lets a sector or route change through only
   * beside a reviewed version).
   */
  async function store(s: Seeded, sector: string, route: string,
    pack: { digest: string }): Promise<void> {
    const reviewer = await addOwner(ctx, s);
    const { db: _db, ...hd } = ctx.deps;
    await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: s.owner.userId }, async (tx) => {
      await applyPack(tx, hd, { pack: signed(pack),
        companyId: s.companyId, appliedBy: s.owner.userId,
        reviewedBy: reviewer.userId, signers });
      await tx.query(`UPDATE tenant_profile SET sector = $2,
        wps_route = $3 WHERE company_id = $1`, [s.companyId, sector, route]);
    });
  }

  /** A next version of a shape the build does not know (no guard
   * applies to it), made the current one. */
  async function storeStray(s: Seeded): Promise<void> {
    const at = "2026-11-29T08:00:00.000Z";
    const id = "00000000-0000-4000-8000-00000000c0de";
    await sql(`INSERT INTO tenant_config_versions (id, company_id,
      version, digest, pack, created_at) VALUES ($1, $2, 2, $3, $4, $5)`,
    [id, s.companyId, `sha256-${"c".repeat(64)}`,
      JSON.stringify({ surprise: true }), at]);
    await sql(`UPDATE tenant_config_current SET version_id = $2
      WHERE company_id = $1`, [s.companyId, id]);
  }

  beforeAll(async () => {
    ctx = await makeApp();
    a = await seedCompany(ctx, "tenant-a");
    b = await seedCompany(ctx, "tenant-b");
  });

  it("a company that never chose a route reads the safe default, " +
    "marked unset",
    async () => {
      for (const u of [a.owner, a.hr, a.manager, a.employee]) {
        const r = await as(a, u, "/v1/tenant/config");
        expect(r.status, r.text).toBe(200);
        const v = TenantConfigView.parse(r.body);
        expect(v).toMatchObject({ sector: "sme", subProfile: null,
          wpsRoute: "required", profileState: "unset", version: 1,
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
      // Signup made version 1: no settings, no pack.
      expect(f.current).toMatchObject({ version: 1, source: "signup" });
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
    await store(a, "insurer", "excluded", pack);
    const r = await as(a, a.hr, "/v1/tenant/config");
    const v = TenantConfigView.parse(r.body);
    expect(v).toMatchObject({ sector: "insurer", wpsRoute: "excluded",
      profileState: "set", version: 2, kind: "production" });
    expect(v.name).toBe(NAME_A);
    expect(v.words["theEmployer"]).toBe("the insurer");
    expect(v.words["employer"]).toBe(NAME_A);
    expect(v.modules["commissions"]).toMatchObject({ enabled: true });
    const full = TenantConfigFull.parse(
      (await as(a, a.owner, "/v1/tenant/config/full")).body);
    expect(full.clientPackId).toBe("najma-demo");
    expect(full.current).toMatchObject({ version: 2, source: "pack",
      digest: pack.digest });
    expect(full.provenance["words.employer"]).toBe("client");
  });

  it("lists the versions and returns one stored pack", async () => {
    const l = TenantVersionList.parse(
      (await as(a, a.owner, "/v1/tenant/versions")).body);
    expect(l.items).toHaveLength(2);
    expect(l.items[0]).toMatchObject({ version: 1, source: "signup",
      current: false });
    expect(l.items[1]).toMatchObject({ version: 2, source: "pack",
      current: true });
    const first = TenantVersionView.parse(
      (await as(a, a.owner, "/v1/tenant/versions/1")).body);
    expect(first.source).toBe("signup");
    const one = await as(a, a.owner, "/v1/tenant/versions/2");
    const v = TenantVersionView.parse(one.body);
    expect(v.pack["packFormat"]).toBe(1);
    expect((await as(a, a.owner, "/v1/tenant/versions/3")).status)
      .toBe(404);
    expect((await as(a, a.owner, "/v1/tenant/versions/0")).status)
      .toBe(400);
  });

  it("another company sees none of it", async () => {
    // Its own signup version only: none of the other company's packs.
    const l = await as(b, b.owner, "/v1/tenant/versions");
    const items = TenantVersionList.parse(l.body).items;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ version: 1, source: "signup" });
    expect(JSON.stringify(l.body)).not.toContain("najma");
    expect((await as(b, b.owner, "/v1/tenant/versions/2")).status)
      .toBe(404);
    const own = await as(b, b.owner, "/v1/tenant/versions/1");
    expect(JSON.stringify(own.body)).not.toContain("Najma");
    const v = TenantConfigView.parse(
      (await as(b, b.owner, "/v1/tenant/config")).body);
    expect(v).toMatchObject({ sector: "sme", profileState: "unset" });
    expect(JSON.stringify(v)).not.toContain("Najma");
  });

  it("an unknown stored shape is a loud error, not a guess", async () => {
    const c = await seedCompany(ctx, "tenant-c");
    await storeStray(c);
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
