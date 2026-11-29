import { describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { createTestDb, seedTwoBareCompanies, COMPANY_A, USER_A } from
  "./helpers/test-db";

/** Migration 2017: security review item 10, the safe part. */
const AT = "2026-03-01T08:00:00.000Z";
const D = `sha256-${"2".repeat(64)}`;
const V = "00000000-0000-4000-8000-0000000000d9";
const NOBODY = "00000000-0000-4000-8000-0000000000ff";

async function db(): Promise<Db> {
  const d = await createTestDb();
  await seedTwoBareCompanies(d);
  return d;
}

const version = (d: Db, reviewer: string | null) => d.query(
  `INSERT INTO tenant_config_versions (id, company_id, version, digest,
     pack, reviewed_by, created_at) VALUES ($1, $2, 1, $3, '{}', $4, $5)`,
  [V, COMPANY_A, D, reviewer, AT]);

describe("a reviewer on a config version", () => {
  it("must be a real user; none is still allowed", async () => {
    const d = await db();
    // The reviewer trigger of 2018 answers first; the foreign key of
    // 2017 stays as the second line.
    await expect(version(d, NOBODY)).rejects.toThrow(/live owner or hr/);
    await version(d, USER_A);
  });

  it("the unreviewed version of a route change is unaffected", async () => {
    const d = await db();
    await version(d, null);
    const rows = await d.query("SELECT 1 FROM tenant_config_versions");
    expect(rows).toHaveLength(1);
  });
});

describe("an outbound integration", () => {
  const put = (d: Db) => d.query(
    `INSERT INTO tenant_module_settings (company_id, module_id,
       schema_version, settings, updated_at)
     VALUES ($1, 'integration:email', 1, '{"enabled": true}', $2)`,
    [COMPANY_A, AT]);

  it("is refused for a company with no profile (it failed open)",
    async () => {
      const d = await db();
      await expect(put(d)).rejects.toThrow(/needs a production profile/);
    });

  it("is allowed once the profile is production, refused for a sandbox",
    async () => {
      const d = await db();
      await d.query(
        `INSERT INTO tenant_profile (company_id, kind, sector,
           base_version, sector_version, created_at, updated_at)
         VALUES ($1, 'production', 'sme', '1', '1', $2, $2)`,
        [COMPANY_A, AT]);
      await put(d);
      const e = await db();
      await e.query(
        `INSERT INTO tenant_profile (company_id, kind, sector, sub_profile,
           base_version, sector_version, created_at, updated_at)
         VALUES ($1, 'sandbox', 'sme', 'retail', '1', '1', $2, $2)`,
        [COMPANY_A, AT]);
      await expect(put(e)).rejects.toThrow(/sandbox cannot enable/);
    });

  it("a disabled setting needs no profile", async () => {
    const d = await db();
    await d.query(
      `INSERT INTO tenant_module_settings (company_id, module_id,
         schema_version, settings, updated_at)
       VALUES ($1, 'integration:email', 1, '{"enabled": false}', $2)`,
      [COMPANY_A, AT]);
  });
});
