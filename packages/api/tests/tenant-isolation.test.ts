import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { withTenant } from "../src/db/tenant";
import {
  COMPANY_A,
  COMPANY_B,
  createTestDb,
  seedTwoCompanies,
  tenantTables,
  USER_B,
} from "./helpers/test-db";

/**
 * Behavioural isolation, table driven from the catalog (spec 4.2, item
 * 1). The catalog test checks that policies exist; this one acts. For
 * every tenant table, signed in as company B:
 *  - A's rows cannot be selected, updated or deleted (zero rows, or the
 *    statement is not granted at all);
 *  - a row cannot be inserted with A's company id;
 *  - a B row cannot be moved to A's company id.
 * A table with no seeded rows for both companies fails (nothing proved).
 */
const SKIP: Record<string, string> = {};

/** What a refusal must say: the policy, or no grant at all. */
const REFUSED = /row-level security|permission denied/;

const companyOf = (t: string) => (t === "companies" ? "id" : "company_id");

async function refused(run: () => Promise<unknown>): Promise<string | null> {
  try {
    await run();
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

describe("tenant isolation, every table, as the other company", () => {
  let admin: Db;
  let tables: string[];
  beforeAll(async () => {
    admin = await createTestDb();
    await seedTwoCompanies(admin);
    tables = (await tenantTables(admin)).filter((t) => !(t in SKIP));
  });

  const asB = <T>(fn: (tx: Db) => Promise<T>): Promise<T> =>
    withTenant(admin, { companyId: COMPANY_B, userId: USER_B }, fn);

  /**
   * As company B with ordinary triggers off (replica role), so that
   * what refuses a write is the policy and not a business rule that
   * looks up the other company's rows first (a BEFORE trigger runs
   * before the policy check). A missing policy would show as a unique
   * or foreign-key error here, never as a pass.
   */
  const asBPolicyOnly = <T>(fn: (tx: Db) => Promise<T>): Promise<T> =>
    admin.transaction(async (tx) => {
      await tx.query("SET LOCAL session_replication_role = replica");
      await tx.query("SET LOCAL ROLE payroll_app");
      await tx.query(`SELECT set_config('app.company_id', $1, true),
        set_config('app.user_id', $2, true)`, [COMPANY_B, USER_B]);
      return fn(tx);
    });

  it("covers the configuration tables of migrations 2001 to 2008",
    async () => {
      for (const t of ["tenant_profile", "tenant_config_versions",
        "tenant_config_current", "tenant_module_settings",
        "tenant_pack_reviews", "tenant_onboarding_steps",
        "tenant_role_grants", "tenant_sandboxes"]) {
        expect(tables, t).toContain(t);
      }
    });

  it("selects, updates and deletes nothing of company A", async () => {
    const problems: string[] = [];
    for (const t of tables) {
      const col = companyOf(t);
      const seen = await asB((tx) => tx.query(
        `SELECT 1 FROM ${t} WHERE ${col} = $1`, [COMPANY_A]));
      if (seen.length > 0) problems.push(`${t}: B selected A's rows`);
      for (const verb of [`UPDATE ${t} SET ${col} = ${col}`,
        `DELETE FROM ${t}`]) {
        const stmt = `${verb} WHERE ${col} = $1 RETURNING 1`;
        let rows: unknown[] = [];
        const why = await refused(async () => {
          rows = await asB((tx) => tx.query(stmt, [COMPANY_A]));
        });
        if (why === null && rows.length > 0) {
          problems.push(`${t}: B changed A's rows (${verb.split(" ")[0]})`);
        }
        if (why !== null && !/permission denied|immutable/.test(why)) {
          problems.push(`${t}: ${verb.split(" ")[0]} failed oddly: ${why}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("cannot insert a row with A's company id", async () => {
    const problems: string[] = [];
    for (const t of tables) {
      const col = companyOf(t);
      const [a] = await admin.query<{ j: string }>(
        `SELECT to_jsonb(x)::text AS j FROM ${t} x WHERE ${col} = $1
         LIMIT 1`, [COMPANY_A]);
      if (a === undefined) {
        problems.push(`${t}: no seeded row for A (nothing proved)`);
        continue;
      }
      const before = await admin.query<{ n: bigint }>(
        `SELECT count(*) AS n FROM ${t} WHERE ${col} = $1`, [COMPANY_A]);
      const why = await refused(() => asBPolicyOnly((tx) => tx.query(
        `INSERT INTO ${t} OVERRIDING SYSTEM VALUE SELECT * FROM
         jsonb_populate_record(NULL::${t}, $1::jsonb)`, [a.j])));
      if (why === null) problems.push(`${t}: B inserted a row for A`);
      else if (!REFUSED.test(why)) problems.push(`${t}: ${why}`);
      const after = await admin.query<{ n: bigint }>(
        `SELECT count(*) AS n FROM ${t} WHERE ${col} = $1`, [COMPANY_A]);
      expect(after[0]?.n, t).toBe(before[0]?.n);
    }
    expect(problems).toEqual([]);
  });

  it("cannot move its own row to A's company id", async () => {
    const problems: string[] = [];
    for (const t of tables) {
      const col = companyOf(t);
      const why = await refused(() => asBPolicyOnly((tx) => tx.query(
        `UPDATE ${t} SET ${col} = $1 WHERE ${col} = $2`,
        [COMPANY_A, COMPANY_B])));
      if (why === null) problems.push(`${t}: B moved a row to A`);
      else if (!REFUSED.test(why)) problems.push(`${t}: ${why}`);
    }
    expect(problems).toEqual([]);
  });

  it("every tenant table is seeded for both companies", async () => {
    const problems: string[] = [];
    for (const t of tables) {
      for (const c of [COMPANY_A, COMPANY_B]) {
        const rows = await admin.query(
          `SELECT 1 FROM ${t} WHERE ${companyOf(t)} = $1`, [c]);
        if (rows.length === 0) problems.push(`${t}: none for ${c}`);
      }
    }
    expect(problems).toEqual([]);
  });
});
