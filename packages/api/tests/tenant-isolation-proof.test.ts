import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { withTenant } from "../src/db/tenant";
import {
  COMPANY_A,
  COMPANY_B,
  createTestDb,
  seedTwoCompanies,
  tenantTables,
  USER_A,
  USER_B,
} from "./helpers/test-db";

/**
 * SEC-015 proof. As the runtime role (payroll_app, no BYPASSRLS, owns
 * nothing) with the tenant setting at company A, rows are written; then
 * company B's context, and no context at all, are shown to see and
 * change nothing of A's. The representative set covers the newest
 * areas; the fail-closed check runs over every tenant table.
 *
 * Mutation (tried and reverted on 2026-11-30): `ALTER POLICY
 * tasks_tenant ON tasks USING (true)` makes the leak check below see
 * A's task from B, so this file fails; the last test keeps that
 * mutation live in a scratch clone to show the probe can fail.
 */
const REPRESENTATIVE = ["companies", "employees", "tasks", "task_comments",
  "candidates", "exits", "goals", "notifications", "channel_settings",
  "journals", "journal_lines", "bills", "suppliers", "tenant_profile",
  "tenant_module_settings", "files"];

const scopeCol = (t: string) => (t === "companies" ? "id" : "company_id");
const REFUSED = /row-level security|permission denied/;

type Ctx = { c: string | null; u: string | null };
const A: Ctx = { c: COMPANY_A, u: USER_A };
const B: Ctx = { c: COMPANY_B, u: USER_B };
const NONE: Ctx = { c: null, u: null };

/** The runtime role, ordinary triggers off so only policies decide. */
function as<T>(db: Db, ctx: Ctx, fn: (tx: Db) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.query("SET LOCAL session_replication_role = replica");
    return withTenant(tx, { companyId: ctx.c, userId: ctx.u }, fn);
  });
}

async function attempt(run: () => Promise<unknown>): Promise<string | null> {
  try {
    await run();
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/** Rows of A's that `ctx` can read in `t`. */
const visibleToB = (db: Db, ctx: Ctx, t: string) =>
  as(db, ctx, (tx) => tx.query(
    `SELECT 1 FROM ${t} WHERE ${scopeCol(t)} = $1`, [COMPANY_A]));

describe("tenant isolation proof, runtime role", () => {
  let db: Db;
  let all: string[];
  beforeAll(async () => {
    db = await createTestDb();
    await seedTwoCompanies(db);
    all = await tenantTables(db);
  });

  it("the representative tables exist and are seeded for A and B",
    async () => {
      for (const t of REPRESENTATIVE) {
        expect(all, t).toContain(t);
        for (const c of [COMPANY_A, COMPANY_B]) {
          const rows = await db.query(
            `SELECT 1 FROM ${t} WHERE ${scopeCol(t)} = $1`, [c]);
          expect(rows.length, `${t} for ${c}`).toBeGreaterThan(0);
        }
      }
    });

  it("A writes and reads its own rows (the test is not vacuous)",
    async () => {
      for (const t of REPRESENTATIVE) {
        const col = scopeCol(t);
        const [row] = await db.query<{ j: string }>(
          `SELECT to_jsonb(x)::text AS j FROM ${t} x WHERE ${col} = $1
           LIMIT 1`, [COMPANY_A]);
        // As A: remove the row and put the same row back. Both go
        // through the policy (USING for the delete, WITH CHECK for the
        // insert). Append-only tables grant no DELETE: A updates its
        // own row instead, which still needs USING and WITH CHECK.
        const swap = () => as(db, A, async (tx) => {
          const gone = await tx.query(
            `DELETE FROM ${t} WHERE ${col} = $1 AND to_jsonb(${t})::text
             = $2 RETURNING 1`, [COMPANY_A, row!.j]);
          expect(gone.length, `${t}: A could not delete its own`).toBe(1);
          await tx.query(`INSERT INTO ${t} SELECT * FROM
            jsonb_populate_record(NULL::${t}, $1::jsonb)`, [row!.j]);
          return tx.query(`SELECT 1 FROM ${t} WHERE ${col} = $1`,
            [COMPANY_A]);
        });
        const touch = () => as(db, A, async (tx) => {
          const up = await tx.query(
            `UPDATE ${t} SET ${col} = ${col} WHERE ${col} = $1
             RETURNING 1`, [COMPANY_A]);
          if (up.length === 0) return up;
          return tx.query(`SELECT 1 FROM ${t} WHERE ${col} = $1`,
            [COMPANY_A]);
        });
        let seen: unknown[];
        try {
          seen = await swap();
        } catch (e) {
          if (!/permission denied/.test(String(e))) throw e;
          // Append-only (no DELETE): update, else just read.
          try {
            seen = await touch();
          } catch (e2) {
            if (!/permission denied/.test(String(e2))) throw e2;
            seen = await as(db, A, (tx) => tx.query(
              `SELECT 1 FROM ${t} WHERE ${col} = $1`, [COMPANY_A]));
          }
        }
        expect(seen.length, `${t}: A cannot read its own`)
          .toBeGreaterThan(0);
      }
    });

  it("B reads zero rows of A in every representative table", async () => {
    for (const t of REPRESENTATIVE) {
      expect(await visibleToB(db, B, t), t).toEqual([]);
    }
  });

  it("B cannot update or delete A's rows (zero rows affected)",
    async () => {
      for (const t of REPRESENTATIVE) {
        const col = scopeCol(t);
        const before = await db.query<{ n: bigint }>(
          `SELECT count(*) AS n FROM ${t} WHERE ${col} = $1`, [COMPANY_A]);
        for (const verb of [`UPDATE ${t} SET ${col} = ${col}`,
          `DELETE FROM ${t}`]) {
          let rows: unknown[] = [];
          const why = await attempt(async () => {
            rows = await as(db, B, (tx) => tx.query(
              `${verb} WHERE ${col} = $1 RETURNING 1`, [COMPANY_A]));
          });
          expect(rows, `${t}: ${verb}`).toEqual([]);
          if (why !== null) expect(why, t).toMatch(REFUSED);
        }
        const after = await db.query<{ n: bigint }>(
          `SELECT count(*) AS n FROM ${t} WHERE ${col} = $1`, [COMPANY_A]);
        expect(after[0]?.n, t).toBe(before[0]?.n);
      }
    });

  it("B cannot insert a row carrying A's company id", async () => {
    for (const t of REPRESENTATIVE) {
      const col = scopeCol(t);
      const [row] = await db.query<{ j: string }>(
        `SELECT to_jsonb(x)::text AS j FROM ${t} x WHERE ${col} = $1
         LIMIT 1`, [COMPANY_A]);
      const why = await attempt(() => as(db, B, (tx) => tx.query(
        `INSERT INTO ${t} SELECT * FROM
         jsonb_populate_record(NULL::${t}, $1::jsonb)`, [row!.j])));
      expect(why, `${t}: B inserted a row for A`).not.toBeNull();
      expect(why, t).toMatch(REFUSED);
    }
  });

  it("with no tenant context every tenant table reads empty (fail closed)",
    async () => {
      for (const t of all) {
        const rows = await as(db, NONE, (tx) => tx.query(
          `SELECT 1 FROM ${t} LIMIT 1`));
        expect(rows, `${t} readable with no tenant context`).toEqual([]);
      }
    });

  it("with no tenant context a write is refused or touches nothing",
    async () => {
      for (const t of REPRESENTATIVE) {
        const col = scopeCol(t);
        let rows: unknown[] = [];
        const why = await attempt(async () => {
          rows = await as(db, NONE, (tx) => tx.query(
            `DELETE FROM ${t} RETURNING 1`));
        });
        expect(rows, t).toEqual([]);
        if (why !== null) expect(why, t).toMatch(REFUSED);
        const left = await db.query(
          `SELECT 1 FROM ${t} WHERE ${col} = $1`, [COMPANY_A]);
        expect(left.length, t).toBeGreaterThan(0);
      }
    });

  it("an empty or unset setting is not a wildcard", async () => {
    const rows = await db.transaction(async (tx) => {
      await tx.query("SET LOCAL ROLE payroll_app");
      await tx.query("SELECT set_config('app.company_id', '', true)");
      return tx.query("SELECT 1 FROM tasks");
    });
    expect(rows).toEqual([]);
    const fresh = await db.transaction(async (tx) => {
      await tx.query("SET LOCAL ROLE payroll_app");
      return tx.query("SELECT 1 FROM tasks");
    });
    expect(fresh).toEqual([]);
  });

  it("MUTATION: a policy opened with USING (true) is caught here",
    async () => {
      const clone = await createTestDb();
      await seedTwoCompanies(clone);
      expect(await visibleToB(clone, B, "tasks")).toEqual([]);
      await clone.exec(
        "ALTER POLICY tasks_tenant ON tasks USING (true)");
      expect((await visibleToB(clone, B, "tasks")).length)
        .toBeGreaterThan(0);
      await clone.exec(
        "ALTER POLICY tasks_tenant ON tasks USING (company_id = " +
        "app_company_id())");
      expect(await visibleToB(clone, B, "tasks")).toEqual([]);
    });
});
