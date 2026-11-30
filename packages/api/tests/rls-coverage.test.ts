import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { createTestDb } from "./helpers/test-db";

/**
 * SEC-015, the build gate. With every migration applied, every table
 * that carries a company id column must have row-level security
 * ENABLED and FORCED and a policy keyed on the tenant setting
 * (app_company_id(), which reads app.company_id). A future migration
 * that adds a tenant table and forgets RLS fails here by name.
 *
 * The only tables allowed to lack RLS are listed below with a reason.
 * An entry must not carry a company id column, and a stale entry (a
 * table that no longer exists) fails too, so the list cannot rot.
 */
const NO_RLS_ALLOWED: Record<string, string> = {
  schema_migrations: "migration bookkeeping; holds no company data",
  users: "a login belongs to a person, not a company; memberships are " +
    "tenant rows",
  sessions: "pre-tenant: looked up by token hash before a company is known",
  sessions_archive: "expired sessions, same reason as sessions",
  sso_states: "pre-login single sign-on handshake state",
  sso_identities: "maps an identity provider subject to a user",
  throttle_counters: "rate limit counters keyed by address, no company",
  password_resets: "pre-login reset tokens keyed by user",
  mfa_recovery_codes: "per user recovery codes, sealed, checked pre-tenant",
};

/** Column names that mean "this row belongs to a company". */
const SCOPE_COLUMNS = ["company_id", "tenant_id"];

interface Rel {
  relname: string;
  relkind: string;
  on: boolean;
  forced: boolean;
}

describe("RLS coverage (build gate for future migrations)", () => {
  let db: Db;
  let rels: Rel[];
  let scoped: string[];
  beforeAll(async () => {
    db = await createTestDb();
    rels = await db.query<Rel>(
      `SELECT c.relname, c.relkind, c.relrowsecurity AS on,
         c.relforcerowsecurity AS forced
       FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = current_schema()
         AND c.relkind IN ('r', 'p')`);
    const cols = await db.query<{ table_name: string }>(
      `SELECT DISTINCT table_name FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND column_name = ANY($1::text[])`, [SCOPE_COLUMNS]);
    // `companies` is the tenant root: its own id is the company id.
    scoped = ["companies", ...cols.map((c) => c.table_name)];
  });

  it("finds a realistic number of tenant tables (the query is live)",
    () => {
      expect(scoped.length).toBeGreaterThan(100);
      for (const t of ["tasks", "candidates", "exits", "goals",
        "notifications", "journals", "bills",
        "tenant_profile", "files"]) {
        expect(scoped, t).toContain(t);
      }
    });

  it("every company-scoped table has RLS enabled and forced", () => {
    const bad = scoped.filter((t) => {
      const r = rels.find((x) => x.relname === t);
      return r === undefined || !r.on || !r.forced;
    });
    expect(bad, "tables missing ENABLE/FORCE ROW LEVEL SECURITY")
      .toEqual([]);
  });

  it("every company-scoped table has a policy on the tenant setting",
    async () => {
      const pol = await db.query<{ tablename: string; cmd: string;
        permissive: string; qual: string | null;
        with_check: string | null }>(
        `SELECT tablename, cmd, permissive, qual, with_check
         FROM pg_policies WHERE schemaname = current_schema()`);
      const bad: string[] = [];
      for (const t of scoped) {
        const ps = pol.filter((p) => p.tablename === t);
        const keyed = ps.filter((p) =>
          `${p.qual ?? ""} ${p.with_check ?? ""}`
            .includes("app_company_id()"));
        if (keyed.length === 0) bad.push(`${t}: no policy on app_company_id()`);
        // A permissive policy that is plainly "true" would open the table.
        for (const p of ps) {
          if (p.permissive === "PERMISSIVE" &&
            ["true", null].includes(p.qual?.trim() ?? null) &&
            p.cmd !== "INSERT") {
            bad.push(`${t}: ${p.cmd} policy has no row filter`);
          }
        }
        const writes = ps.some((p) => ["INSERT", "ALL"].includes(p.cmd) &&
          (p.with_check ?? p.qual ?? "").includes("app_company_id()"));
        if (!writes) bad.push(`${t}: inserts are not checked`);
      }
      expect(bad).toEqual([]);
    });

  it("the allow-list names real tables with no company id column", () => {
    const names = rels.map((r) => r.relname);
    for (const t of Object.keys(NO_RLS_ALLOWED)) {
      expect(names, `${t} is allow-listed but does not exist`).toContain(t);
      expect(scoped, `${t} carries a company id: remove it from the list`)
        .not.toContain(t);
    }
  });

  it("every other table is on the allow-list, with a reason", () => {
    const unlisted = rels.map((r) => r.relname)
      .filter((n) => !scoped.includes(n) && !(n in NO_RLS_ALLOWED));
    expect(unlisted, "tables that are neither tenant-scoped nor listed")
      .toEqual([]);
    for (const [t, why] of Object.entries(NO_RLS_ALLOWED)) {
      expect(why.length, t).toBeGreaterThan(10);
    }
  });

  it("no view or materialised view can read around the policies",
    async () => {
      const views = await db.query<{ relname: string; opts: string[] | null }>(
        `SELECT c.relname, c.reloptions AS opts FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = current_schema() AND c.relkind IN ('v', 'm')`);
      // A view runs as its owner and would bypass FORCE RLS unless it
      // is security_invoker. None exist today; a new one must say so.
      for (const v of views) {
        expect(v.opts ?? [], v.relname)
          .toContain("security_invoker=true");
      }
    });

  it("the runtime role is not exempt: no BYPASSRLS, owns nothing",
    async () => {
      const [r] = await db.query<{ bypass: boolean; su: boolean }>(
        `SELECT rolbypassrls AS bypass, rolsuper AS su FROM pg_roles
         WHERE rolname = 'payroll_app'`);
      expect(r).toEqual({ bypass: false, su: false });
      const owned = await db.query(
        `SELECT 1 FROM pg_tables WHERE tableowner = 'payroll_app'`);
      expect(owned).toEqual([]);
    });

  /**
   * Proof the gate can fail (tried, then reverted, on 2026-11-30): in a
   * scratch clone, `ALTER TABLE tasks NO FORCE ROW LEVEL SECURITY` and
   * `DROP POLICY tasks_tenant ON tasks` each made the checks above
   * name tasks. This test keeps both mutations live, using the same
   * catalog queries, so the gate cannot silently go blind.
   */
  it("flags a table that lost FORCE or its policy (mutation)",
    async () => {
      const clone = await createTestDb();
      const gaps = async (): Promise<string[]> => {
        const r = await clone.query<{ t: string }>(
          `SELECT c.relname AS t FROM pg_class c
           WHERE c.relname = 'tasks' AND c.relkind = 'r' AND NOT
             (c.relrowsecurity AND c.relforcerowsecurity
              AND EXISTS (SELECT 1 FROM pg_policies p
                WHERE p.tablename = c.relname
                  AND p.qual LIKE '%app_company_id()%'))`);
        return r.map((x) => x.t);
      };
      expect(await gaps()).toEqual([]);
      await clone.exec("ALTER TABLE tasks NO FORCE ROW LEVEL SECURITY");
      expect(await gaps()).toEqual(["tasks"]);
      await clone.exec("ALTER TABLE tasks FORCE ROW LEVEL SECURITY");
      expect(await gaps()).toEqual([]);
      await clone.exec("DROP POLICY tasks_tenant ON tasks");
      expect(await gaps()).toEqual(["tasks"]);
    });
});
