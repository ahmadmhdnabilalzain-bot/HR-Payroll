import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { MIGRATIONS_DIR, migrate } from "../src/db/migrate";
import { openPglite } from "../src/db/pglite";
import { COMPANY_A, createTestDb, seedTwoBareCompanies } from
  "./helpers/test-db";

/**
 * The tenant-configuration migrations (2001 to 2010, 2013) and guards,
 * run on the in-memory database. The backfill is tested on a database
 * that already holds a company when 2001 to 2010 arrive.
 */
const AT = "2026-03-01T08:00:00.000Z";
const D = `sha256-${"2".repeat(64)}`;
const num = (f: string): number => parseInt(f, 10);

function dirWith(keep: (n: number) => boolean): string {
  const dir = mkdtempSync(join(tmpdir(), "tenant-mig-"));
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(MIGRATIONS_DIR)) {
    if (f.endsWith(".sql") && keep(num(f))) {
      copyFileSync(join(MIGRATIONS_DIR, f), join(dir, f));
    }
  }
  return dir;
}

const fails = async (run: Promise<unknown>, text: RegExp): Promise<void> => {
  await expect(run).rejects.toThrow(text);
};

describe("migration numbers", () => {
  it("2001 to 2010 and 2013 exist, 2011 and 2012 stay reserved", () => {
    const files = readdirSync(MIGRATIONS_DIR).map(num);
    for (let n = 2001; n <= 2010; n++) expect(files, String(n))
      .toContain(n);
    expect(files).toContain(2013);
    expect(files.filter((n) => n === 2011 || n === 2012)).toEqual([]);
  });

  it("no number is used twice", () => {
    const files = readdirSync(MIGRATIONS_DIR).map(num);
    expect(files.filter((n, i) => files.indexOf(n) !== i)).toEqual([]);
  });
});

describe("the backfill (2010) on a database that has a company", () => {
  it("gives each existing company a profile, version 1 and four roles",
    async () => {
      const db = await openPglite();
      await migrate(db, dirWith((n) => n < 2001));
      await db.query(
        `INSERT INTO companies (id, name, dek_wrapped, created_at)
         VALUES ($1, 'Old Co', 'x', $2)`, [COMPANY_A, AT]);
      const applied = await migrate(db, MIGRATIONS_DIR);
      expect(applied.map(num).filter((n) => n <= 2013)).toEqual([2001,
        2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2013]);
      const [p] = await db.query<Record<string, string>>(
        "SELECT * FROM tenant_profile WHERE company_id = $1", [COMPANY_A]);
      // The route of a company that existed before packs is `required`.
      expect(p).toMatchObject({ kind: "production", sector: "sme",
        base_version: "1", sector_version: "1", wps_route: "required" });
      const v = await db.query<{ version: number; digest: string;
        id: string }>("SELECT id, version, digest FROM " +
        "tenant_config_versions WHERE company_id = $1", [COMPANY_A]);
      expect(v).toHaveLength(1);
      expect(v[0]).toMatchObject({ version: 1, digest: "backfill" });
      const cur = await db.query<{ version_id: string }>(
        "SELECT version_id FROM tenant_config_current WHERE company_id = $1",
        [COMPANY_A]);
      expect(cur[0]?.version_id).toBe(v[0]?.id);
      const roles = await db.query<{ role_id: string }>(
        "SELECT role_id FROM tenant_role_grants WHERE company_id = $1 " +
        "ORDER BY role_id", [COMPANY_A]);
      expect(roles.map((r) => r.role_id)).toEqual(["employee", "hr",
        "manager", "owner"]);
      const forced = await db.query<{ relname: string; f: boolean }>(
        `SELECT relname, relforcerowsecurity AS f FROM pg_class
         WHERE relname IN ('companies', 'tenant_profile',
         'tenant_config_versions', 'tenant_config_current',
         'tenant_role_grants')`);
      expect(forced).toHaveLength(5);
      expect(forced.every((r) => r.f)).toBe(true);
      await db.close();
    });
});

describe("the guards (2009) and the constraints", () => {
  async function company(db: Db, id: string, kind: "production" |
    "sandbox"): Promise<void> {
    await db.query(`INSERT INTO companies (id, name, dek_wrapped,
      created_at) VALUES ($1, 'C', 'x', $2)`, [id, AT]);
    await db.query(
      `INSERT INTO tenant_profile (company_id, kind, sector, base_version,
         sector_version, created_at, updated_at)
       VALUES ($1, $2, 'bank', '1', '1', $3, $3)`, [id, kind, AT]);
  }
  const P = "00000000-0000-4000-8000-0000000000c1";
  const S = "00000000-0000-4000-8000-0000000000c2";
  const V1 = "00000000-0000-4000-8000-0000000000d1";
  const V2 = "00000000-0000-4000-8000-0000000000d2";
  const U = "00000000-0000-4000-8000-0000000000e1";
  const U2 = "00000000-0000-4000-8000-0000000000e2";

  /** A real user with a membership in P (2018: reviewers are members). */
  async function member(db: Db, id: string, role: string): Promise<void> {
    await db.query(
      `INSERT INTO users (id, email, display_name, password_hash,
         created_at) VALUES ($1, $2, 'U', 'x', $3)`,
      [id, `${id.slice(-4)}@example.com`, AT]);
    await db.query(
      `INSERT INTO memberships (company_id, user_id, role, created_at)
       VALUES ($1, $2, $3, $4)`, [P, id, role, AT]);
  }

  async function setup(): Promise<Db> {
    const db = await createTestDb();
    await company(db, P, "production");
    await company(db, S, "sandbox");
    await db.query(
      `INSERT INTO tenant_config_versions (id, company_id, version, digest,
         pack, created_at) VALUES ($1, $2, 1, $3, '{}', $4)`,
      [V1, P, D, AT]);
    return db;
  }

  it("a config version is never changed or removed", async () => {
    const db = await setup();
    await fails(db.query(
      "UPDATE tenant_config_versions SET digest = $1", [`sha256-${"3"
        .repeat(64)}`]), /never changed or removed/);
    await fails(db.query("DELETE FROM tenant_config_versions"),
      /never changed or removed/);
  });

  it("the kind never changes", async () => {
    const db = await setup();
    await fails(db.query(
      "UPDATE tenant_profile SET kind = 'sandbox' WHERE company_id = $1",
      [P]), /keeps its kind/);
  });

  it("the sector changes only with a new version in the same transaction",
    async () => {
      const db = await setup();
      await member(db, U, "owner");
      await fails(db.query(
        "UPDATE tenant_profile SET sector = 'sme' WHERE company_id = $1",
        [P]), /only through an applied pack/);
      // 2018: an unreviewed version no longer carries a sector change.
      await fails(db.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO tenant_config_versions (id, company_id, version,
             parent_id, digest, pack, created_at)
           VALUES ($1, $2, 2, $3, $4, '{}', $5)`, [V2, P, V1, D, AT]);
        await tx.query(
          "UPDATE tenant_profile SET sector = 'sme' WHERE company_id = $1",
          [P]);
      }), /only through an applied pack/);
      await db.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO tenant_config_versions (id, company_id, version,
             parent_id, digest, pack, reviewed_by, created_at)
           VALUES ($1, $2, 2, $3, $4, '{}', $5, $6)`,
          [V2, P, V1, D, U, AT]);
        await tx.query(
          "UPDATE tenant_profile SET sector = 'sme' WHERE company_id = $1",
          [P]);
      });
      const [row] = await db.query<{ sector: string }>(
        "SELECT sector FROM tenant_profile WHERE company_id = $1", [P]);
      expect(row?.sector).toBe("sme");
      // The pack's version from an earlier transaction does not count.
      await fails(db.query(
        "UPDATE tenant_profile SET sector = 'bank' WHERE company_id = $1",
        [P]), /only through an applied pack/);
    });

  it("a sandbox cannot switch an outbound integration on", async () => {
    const db = await setup();
    const put = (c: string, on: boolean) => db.query(
      `INSERT INTO tenant_module_settings (company_id, module_id,
         schema_version, settings, updated_at)
       VALUES ($1, 'integration:email', 1, $2::jsonb, $3)`,
      [c, JSON.stringify({ enabled: on }), AT]);
    await fails(put(S, true), /sandbox cannot enable an outbound/);
    await put(S, false);
    await put(P, true);
  });

  it("only a sandbox has a sandbox record", async () => {
    const db = await setup();
    const put = (c: string) => db.query(
      `INSERT INTO tenant_sandboxes (company_id, source_digest,
         seed_profile, seed_rng, expires_at, created_at)
       VALUES ($1, $2, 'bank-31', 2026, $3, $3)`, [c, D, AT]);
    await fails(put(P), /only a sandbox tenant/);
    await put(S);
  });

  it("a reviewer is never the author, and the client approves its keys",
    async () => {
      const db = await setup();
      await member(db, U, "owner");
      await member(db, U2, "owner");
      const put = (author: string, reviewer: string, needs: boolean,
        client: string | null) => db.query(
        `INSERT INTO tenant_pack_reviews (id, company_id, diff_digest,
           author, reviewer, decision, needs_client_approver,
           client_approver, decided_at)
         VALUES (gen_random_uuid(), $1, $2, $3, $4, 'approved', $5, $6, $7)`,
        [P, D, author, reviewer, needs, client, AT]);
      await fails(put(U, U, false, null), /check constraint/);
      await fails(put(U, U2, true, null), /check constraint/);
      await put(U, U2, true, U2);
      await put(U, U2, false, null);
    });

  it("a brand asset in the files store is a small PNG or JPEG", async () => {
    const db = await setup();
    let n = 0;
    const put = (mime: string, size: number, attached: string | null) => {
      n += 1;
      const id = `00000000-0000-4000-8000-0000000001${String(n)
        .padStart(2, "0")}`;
      return db.query(
        `INSERT INTO files (id, company_id, name, mime, size, sha256,
           blob_key, uploaded_by, uploaded_at, attached_to)
         VALUES ($1, $2, 'logo', $3, $4, $5, $6, $7, $8, $9)`,
        [id, P, mime, size, "a".repeat(64), `${P}/files/${id}`, U, AT,
          attached]);
    };
    const brand = "brand:00000000-0000-4000-8000-0000000002aa";
    await put("image/png", 20000, brand);
    await put("image/jpeg", 1048576, brand);
    await fails(put("application/pdf", 20000, brand), /files_brand_asset/);
    await fails(put("image/png", 1048577, brand), /files_brand_asset/);
    await put("application/pdf", 2000000, null);
  });

  it("role names are a pattern now: the old four and the demo's five",
    async () => {
      const db = await createTestDb();
      await seedTwoBareCompanies(db);
      const user = "00000000-0000-4000-8000-0000000000f1";
      await db.query(`INSERT INTO users (id, email, display_name,
        password_hash, created_at) VALUES ($1, 'r@example.com', 'R', 'x',
        $2)`, [user, AT]);
      let i = 0;
      for (const role of ["owner", "hr", "manager", "employee", "gm",
        "it"]) {
        i += 1;
        const u = `00000000-0000-4000-8000-00000000f0${i}0`;
        await db.query(`INSERT INTO users (id, email, display_name,
          password_hash, created_at) VALUES ($1, $2, 'R', 'x', $3)`,
        [u, `r${i}@example.com`, AT]);
        await db.query(`INSERT INTO memberships (company_id, user_id, role,
          created_at) VALUES ($1, $2, $3, $4)`, [COMPANY_A, u, role, AT]);
      }
      await fails(db.query(`INSERT INTO memberships (company_id, user_id,
        role, created_at) VALUES ($1, $2, 'GM!', $3)`,
      [COMPANY_A, user, AT]), /memberships_role_check/);
    });

  it("the salary-file route is a known value and moves only with a pack",
    async () => {
      const db = await setup();
      const route = async () => (await db.query<{ wps_route: string }>(
        "SELECT wps_route FROM tenant_profile WHERE company_id = $1",
        [P]))[0]?.wps_route;
      expect(await route()).toBe("required");
      await fails(db.query(
        "UPDATE tenant_profile SET wps_route = 'exempt' WHERE company_id = $1",
        [P]), /tenant_profile_wps_route|only through an applied pack/);
      await fails(db.query(
        "UPDATE tenant_profile SET wps_route = 'excluded' " +
        "WHERE company_id = $1", [P]), /only through an applied pack/);
      await db.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO tenant_config_versions (id, company_id, version,
             parent_id, digest, pack, created_at)
           VALUES ($1, $2, 2, $3, $4, '{}', $5)`, [V2, P, V1, D, AT]);
        await tx.query("UPDATE tenant_profile SET wps_route = 'unconfirmed' " +
          "WHERE company_id = $1", [P]);
      });
      expect(await route()).toBe("unconfirmed");
    });
});
