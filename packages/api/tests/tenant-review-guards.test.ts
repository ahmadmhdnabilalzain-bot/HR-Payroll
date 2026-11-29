import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
} from "node:fs";
import { generateKeyPairSync, sign } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { MIGRATIONS_DIR, migrate } from "../src/db/migrate";
import { openPglite } from "../src/db/pglite";
import { withTenant } from "../src/db/tenant";
import {
  applyPack,
  packDigest,
  packProblem,
  packSignersFrom,
  setsClientOwnedKey,
} from "../src/tenant/pack-apply";
import { buildPack, type PackBody } from "../../tenant/src/pack";
import { seedCompany } from "./helpers/seed";
import { makeApp, signup } from "./helpers/test-app";
import {
  COMPANY_A,
  createTestDb,
  seedTwoBareCompanies,
  USER_A,
  USER_B,
} from "./helpers/test-db";

/** LEDGER 24ai: the guards of security review item 10 that 2017 left. */
const AT = "2026-03-01T08:00:00.000Z";
const D = (n: string) => `sha256-${n.repeat(64)}`;
let seq = 0;
const vid = () => `00000000-0000-4000-8000-0000000e${String(++seq)
  .padStart(4, "0")}`;

const version = (d: Db, pack: object, reviewer: string | null,
  company = COMPANY_A) => d.query(
  `INSERT INTO tenant_config_versions (id, company_id, version, digest,
     pack, reviewed_by, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
  [vid(), company, ++seq + 100, D("a"), JSON.stringify(pack), reviewer,
    AT]);

async function db(): Promise<Db> {
  const d = await createTestDb();
  await seedTwoBareCompanies(d);
  return d;
}

async function addMember(d: Db, id: string, role: string,
  revoked = false): Promise<string> {
  await d.query(
    `INSERT INTO users (id, email, display_name, password_hash, created_at)
     VALUES ($1, $2, 'U', 'x', $3)`, [id, `${id.slice(-4)}@example.com`,
    AT]);
  await d.query(
    `INSERT INTO memberships (company_id, user_id, role, created_at,
       revoked_at) VALUES ($1, $2, $3, $4, $5)`,
    [COMPANY_A, id, role, AT, revoked ? AT : null]);
  return id;
}

describe("a pack that sets a key the client owns needs a reviewer", () => {
  const cases: [string, object][] = [
    ["security", { config: { security: { mfaRoles: ["owner"] } } }],
    ["retention", { config: { retention: { classes: [] } } }],
    ["signing", { config: { signing: { letters: [] } } }],
    ["a dotted path", { config: { "security.mfaRoles": ["owner"] } }],
    ["the letterhead, nested", { config: { identity: { letterhead: {} } } }],
    ["the letterhead, dotted", { config: { "identity.letterhead.tagline":
      "x" } }],
  ];
  for (const [name, pack] of cases) {
    it(`${name}: refused with none, accepted with a live owner`,
      async () => {
        const d = await db();
        await expect(version(d, pack, null))
          .rejects.toThrow(/client-owned key needs a reviewer/);
        await version(d, pack, USER_A);
      });
  }

  it("a key the client does not own needs no reviewer", async () => {
    const d = await db();
    await version(d, { config: { "payroll.wps": "excluded" } }, null);
    await version(d, { config: { identity: { name: "X" } } }, null);
    await version(d, {}, null);
  });

  it("the SQL function and the application agree on the same keys",
    async () => {
      const d = await db();
      const configs: Record<string, unknown>[] = [
        {}, { security: {} }, { "retention.x": 1 }, { identity: {} },
        { identity: { letterhead: {} } }, { "identity.name": "x" },
        { "identity.letterheadX": 1 }, { signing: 1 }, { words: {} },
        { payroll: { wps: "required" } }, { "securityx": 1 },
      ];
      for (const config of configs) {
        const [r] = await d.query<{ b: boolean }>(
          "SELECT tenant_client_owned_keys($1::jsonb) AS b",
          [JSON.stringify({ config })]);
        expect(r!.b, JSON.stringify(config))
          .toBe(setsClientOwnedKey(config));
      }
    });
});

describe("a reviewer holds a live owner or hr membership", () => {
  it("not a stranger, not another company's owner, not a leaver, not an " +
    "employee", async () => {
    const d = await db();
    const stranger = "00000000-0000-4000-8000-0000000000f1";
    await expect(version(d, {}, stranger)).rejects.toThrow(/live owner or hr/);
    await expect(version(d, {}, USER_B)).rejects.toThrow(/live owner or hr/);
    const left = await addMember(d, "00000000-0000-4000-8000-0000000000f2",
      "owner", true);
    await expect(version(d, {}, left)).rejects.toThrow(/live owner or hr/);
    const emp = await addMember(d, "00000000-0000-4000-8000-0000000000f3",
      "employee");
    await expect(version(d, {}, emp)).rejects.toThrow(/live owner or hr/);
  });

  it("an hr member and an owner may review", async () => {
    const d = await db();
    const hr = await addMember(d, "00000000-0000-4000-8000-0000000000f4",
      "hr");
    await version(d, {}, hr);
    await version(d, {}, USER_A);
  });

  it("a pack review names a live reviewer, and a live owner as the " +
    "client's approver", async () => {
    const d = await db();
    const hr = await addMember(d, "00000000-0000-4000-8000-0000000000f5",
      "hr");
    const put = (reviewer: string, client: string | null) => d.query(
      `INSERT INTO tenant_pack_reviews (id, company_id, diff_digest, author,
         reviewer, decision, needs_client_approver, client_approver,
         decided_at) VALUES ($1, $2, $3, $4, $5, 'approved', $6, $7, $8)`,
      [vid(), COMPANY_A, D("b"), "00000000-0000-4000-8000-0000000000f9",
        reviewer, client !== null, client, AT]);
    await expect(put(USER_B, null)).rejects.toThrow(/live owner or hr/);
    await expect(put(hr, hr)).rejects.toThrow(/live owner/);
    await put(hr, USER_A);
  });
});

describe("a version that holds a pack carries its signature", () => {
  it("packFormat without a signature is refused", async () => {
    const d = await db();
    await expect(version(d, { packFormat: 1, config: {} }, null))
      .rejects.toThrow(/pack_signed/);
    await version(d, { packFormat: 1, config: {},
      signature: { alg: "ed25519", keyId: "k", sig: "x" } }, null);
  });
});

describe("signup makes the tenant rows", () => {
  it("a profile with no route chosen, version 1, its pointer, four roles",
    async () => {
      const ctx = await makeApp();
      const a = await signup(ctx.app, "provision");
      const q = <T>(sql: string) => withTenant(ctx.deps.db,
        { companyId: a.companyId, userId: null },
        (tx) => tx.query<T>(sql, [a.companyId]));
      expect(await q("SELECT kind, sector, wps_route FROM tenant_profile " +
        "WHERE company_id = $1")).toEqual([{ kind: "production",
        sector: "sme", wps_route: null }]);
      const v = await q<{ id: string; version: number; applied_by: string;
        reviewed_by: string | null }>("SELECT id, version, applied_by, " +
        "reviewed_by FROM tenant_config_versions WHERE company_id = $1");
      expect(v).toHaveLength(1);
      expect(v[0]).toMatchObject({ version: 1, applied_by: a.userId,
        reviewed_by: null });
      const cur = await q<{ version_id: string }>("SELECT version_id FROM " +
        "tenant_config_current WHERE company_id = $1");
      expect(cur[0]!.version_id).toBe(v[0]!.id);
      const roles = await q<{ role_id: string }>("SELECT role_id FROM " +
        "tenant_role_grants WHERE company_id = $1 ORDER BY role_id");
      expect(roles.map((r) => r.role_id)).toEqual(["employee", "hr",
        "manager", "owner"]);
    });
});

const num = (f: string): number => parseInt(f, 10);

function dirBelow(limit: number): string {
  const dir = mkdtempSync(join(tmpdir(), "guards-mig-"));
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(MIGRATIONS_DIR)) {
    if (f.endsWith(".sql") && num(f) < limit) {
      copyFileSync(join(MIGRATIONS_DIR, f), join(dir, f));
    }
  }
  return dir;
}

describe("migration 2018 on a company made after the 2010 backfill", () => {
  it("gives it the rows signup now gives, with the route not chosen",
    async () => {
      const d = await openPglite();
      await migrate(d, dirBelow(2018));
      await d.query(
        `INSERT INTO companies (id, name, dek_wrapped, created_at)
         VALUES ($1, 'Late Co', 'x', $2)`, [COMPANY_A, AT]);
      expect(await d.query("SELECT 1 FROM tenant_profile")).toHaveLength(0);
      expect((await migrate(d, MIGRATIONS_DIR)).map(num)).toContain(2018);
      const [p] = await d.query<Record<string, unknown>>(
        "SELECT kind, sector, wps_route FROM tenant_profile");
      expect(p).toEqual({ kind: "production", sector: "sme",
        wps_route: null });
      expect(await d.query("SELECT 1 FROM tenant_config_versions"))
        .toHaveLength(1);
      expect(await d.query("SELECT 1 FROM tenant_config_current"))
        .toHaveLength(1);
      expect(await d.query("SELECT 1 FROM tenant_role_grants"))
        .toHaveLength(4);
      await d.close();
    });
});

describe("applying a pack on the server", () => {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const raw = publicKey.export({ format: "der", type: "spki" })
    .subarray(-32).toString("base64");
  const signers = { "reg-1": raw };
  const body = (config: Record<string, never | object>): PackBody => ({
    packFormat: 1,
    manifest: { id: "client-x", kind: "client", extends: [], version: "1",
      createdAt: "2026-11-29", author: "registry" },
    config: config as PackBody["config"], assets: {} });
  const signed = (config: Record<string, never | object>,
    keyId = "reg-1") => {
    const p = buildPack(body(config));
    return { ...p, signature: { alg: "ed25519" as const, keyId,
      sig: sign(null, Buffer.from(p.digest), privateKey)
        .toString("base64") } };
  };

  it("its digest is the one packages/tenant computes", () => {
    const p = buildPack(body({ words: { employer: "x" } }));
    expect(packDigest(p)).toBe(p.digest);
  });

  it("refuses unsigned, unknown key, tampered, wrong key, bad shape", () => {
    const ok = signed({ words: { employer: "x" } });
    expect(packProblem(ok, signers)).toBeNull();
    const { signature: _s, ...unsigned } = ok;
    expect(packProblem(unsigned, signers)).toBe("unsigned");
    expect(packProblem(signed({}, "other"), signers)).toBe("unknown-key");
    expect(packProblem(ok, {})).toBe("unknown-key");
    const tampered = { ...ok, config: { words: { employer: "y" } } };
    expect(packProblem(tampered, signers)).toBe("digest");
    const other = generateKeyPairSync("ed25519").publicKey
      .export({ format: "der", type: "spki" }).subarray(-32)
      .toString("base64");
    expect(packProblem(ok, { "reg-1": other })).toBe("bad-signature");
    expect(packProblem({ ...ok, signature: { ...ok.signature,
      sig: Buffer.from("nope").toString("base64") } }, signers))
      .toBe("bad-signature");
    expect(packProblem({ nothing: true }, signers)).toBe("format");
    expect(packProblem(null, signers)).toBe("format");
  });

  it("PACK_SIGNING_KEYS must be a map of 32 byte keys", () => {
    expect(packSignersFrom({})).toEqual({});
    expect(packSignersFrom({ PACK_SIGNING_KEYS: JSON.stringify(signers) }))
      .toEqual(signers);
    expect(() => packSignersFrom({ PACK_SIGNING_KEYS: "{\"k\":\"AAAA\"}" }))
      .toThrow(/32 byte/);
  });

  async function world() {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "packapply");
    const { db: _db, ...hd } = ctx.deps;
    const run = (pack: unknown, reviewedBy: string | null,
      keys: Record<string, string> = signers) => withTenant(ctx.deps.db,
      { companyId: s.companyId,
      userId: s.owner.userId }, (tx) => applyPack(tx, hd, { pack,
      companyId: s.companyId, appliedBy: s.owner.userId, reviewedBy,
      signers: keys }));
    return { ctx, s, run };
  }

  it("writes the next version and moves the pointer", async () => {
    const { ctx, s, run } = await world();
    const pack = signed({ words: { employer: "x" } });
    const out = await run(pack, null);
    expect(out).toEqual({ version: 2, digest: pack.digest });
    const [cur] = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => tx.query<{ version: number; digest: string }>(
      `SELECT v.version, v.digest FROM tenant_config_current c
       JOIN tenant_config_versions v ON v.id = c.version_id
       WHERE c.company_id = $1`, [s.companyId]));
    expect(cur).toEqual({ version: 2, digest: pack.digest });
  });

  it("refuses a pack whose reviewer is the person applying it",
    async () => {
      const { s, run } = await world();
      const pack = signed({ words: { employer: "x" } });
      await expect(run(pack, s.owner.userId)).rejects.toMatchObject({
        code: "SOD_VIOLATION" });
    });

  it("refuses a bad pack and writes nothing", async () => {
    const { ctx, s, run } = await world();
    const pack = signed({ words: { employer: "x" } });
    await expect(run({ ...pack, signature: undefined }, null))
      .rejects.toMatchObject({ code: "VALIDATION_FAILED" });
    await expect(run(pack, null, {})).rejects.toMatchObject({
      code: "VALIDATION_FAILED" });
    const n = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => tx.query(
      "SELECT 1 FROM tenant_config_versions WHERE company_id = $1",
      [s.companyId]));
    expect(n).toHaveLength(1);
  });

  it("a client-owned key needs a live reviewer, in code and in the " +
    "database", async () => {
    const { s, run } = await world();
    const pack = signed({ security: { sessionIdleMinutes: 30 } });
    await expect(run(pack, null)).rejects.toMatchObject({
      code: "VALIDATION_FAILED" });
    await expect(run(pack, "00000000-0000-4000-8000-0000000000fe"))
      .rejects.toThrow(/live owner or hr/);
    expect((await run(pack, s.hr.userId)).version).toBe(2);
  });
});

