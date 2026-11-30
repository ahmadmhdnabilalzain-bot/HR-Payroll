import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { withTenant } from "../src/db/tenant";
import { guardDb } from "./helpers/guarded-db";
import {
  COMPANY_A,
  createTestDb,
  seedTwoCompanies,
  tenantTables,
  USER_A,
} from "./helpers/test-db";

/**
 * The hard test of spec 4.2 (a, b, d): no query without a tenant.
 * Not built here: (c), the route sweep (every route called as company A
 * with a company B id, expecting not-found). `leak.test.ts` is a
 * different test: it hunts sentinel values in the bodies a role gets.
 */
const SRC = join(import.meta.dirname, "..", "src");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p)
      : name.endsWith(".ts") ? [p] : [];
  });
}

/**
 * The files in `src/db` and what each does. A new file there fails the
 * test until it is added here with a reason: the owner connection (no
 * tenant) is reachable only from these.
 */
const DB_FILES: Record<string, string> = {
  "db.ts": "the Db interface and timestamp parsing; no connection",
  "money.ts": "pure money helpers; no connection",
  "pg.ts": "the PostgreSQL adapter (opens connections)",
  "pglite.ts": "the in-memory adapter for tests (opens connections)",
  "tenant.ts": "withTenant: the only way to reach tenant data",
  "role-check.ts": "reads pg_roles at start; no tenant data",
  "migrate.ts": "the migration runner; owner connection by design",
  "files-sweep.ts": "owner connection: lists blob keys across companies",
  "wfh-purge-all.ts": "owner connection: lists company ids (rolled back)",
  "company-ids.ts": "lists company ids through list_company_ids(); no row",
  "ping.ts": "select 1 for the readiness route; reads no table or tenant",
};

describe("no query without a tenant: static", () => {
  const all = files(SRC).map((f) => relative(SRC, f));
  const outside = all.filter((f) => !f.startsWith("db/"));

  it("every file in src/db is reviewed and has a reason", () => {
    const here = all.filter((f) => f.startsWith("db/"))
      .map((f) => f.slice(3)).sort();
    expect(here).toEqual(Object.keys(DB_FILES).sort());
  });

  it("outside src/db nothing calls a connection directly", () => {
    // Application code reaches the database as `tx` (from withTenant),
    // `ctx.tx` or `c.tx`; never as `db`, `pool`, `owner` or `admin`.
    const bad: string[] = [];
    const re = new RegExp("\\b(db|pool|ownerDb|owner|admin|pg|client)" +
      "\\.(query|exec|transaction)\\(");
    for (const f of outside) {
      readFileSync(join(SRC, f), "utf8").split("\n").forEach((line, i) => {
        if (re.test(line)) bad.push(`${f}:${i + 1}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it("only main.ts opens a connection outside src/db", () => {
    const re = new RegExp('from "(?:pg|@electric-sql/pglite|' +
      '(?:\\.\\.?/)+db/pg(?:lite)?)"');
    const opens = outside.filter((f) => re.test(
      readFileSync(join(SRC, f), "utf8")));
    // start-server.ts is the serve half of main.ts (both entry points).
    expect(opens).toEqual(["main.ts", "start-server.ts"]);
  });

  it("the owner connection is named only where it is reviewed", () => {
    const reviewed = new Set(["db/files-sweep.ts", "db/wfh-purge-all.ts"]);
    const named = all.filter((f) => /\bownerDb\b|\bd\.owner\b/.test(
      readFileSync(join(SRC, f), "utf8")));
    expect(named.filter((f) => !reviewed.has(f))).toEqual([]);
  });
});

describe("no query without a tenant: at run time", () => {
  let raw: Db;
  let db: Db;
  beforeAll(async () => {
    raw = await createTestDb();
    await seedTwoCompanies(raw);
    db = guardDb(raw, await tenantTables(raw));
  });

  it("a tenant table outside withTenant throws NO_TENANT", async () => {
    await expect(db.query("SELECT * FROM employees"))
      .rejects.toMatchObject({ code: "NO_TENANT" });
    await expect(db.exec("UPDATE employees SET job_title = 'x'"))
      .rejects.toMatchObject({ code: "NO_TENANT" });
  });

  it("withTenant with no company throws, it does not return nothing",
    async () => {
      const run = withTenant(db, { companyId: null, userId: USER_A },
        (tx) => tx.query("SELECT * FROM employees"));
      await expect(run).rejects.toMatchObject({ code: "NO_TENANT" });
    });

  it("withTenant with a company reads that company only", async () => {
    const rows = await withTenant(db, { companyId: COMPANY_A,
      userId: USER_A }, (tx) => tx.query<{ company_id: string }>(
      "SELECT company_id FROM employees"));
    expect(rows.length).toBeGreaterThan(0);
    expect(new Set(rows.map((r) => r.company_id)))
      .toEqual(new Set([COMPANY_A]));
  });

  it("global tables and table-less statements are allowed", async () => {
    await expect(db.query("SELECT 1 AS n")).resolves.toEqual([{ n: 1 }]);
    await expect(db.query("SELECT count(*) FROM users")).resolves
      .toBeDefined();
  });

  it("a nested transaction keeps the tenant it was opened with",
    async () => {
      const rows = await withTenant(db, { companyId: COMPANY_A,
        userId: USER_A }, (tx) => tx.transaction((t) =>
        t.query("SELECT id FROM departments")));
      expect(rows.length).toBeGreaterThan(0);
    });

  it("withTenant(null) writes nothing", async () => {
    const write = withTenant(raw, { companyId: null, userId: null },
      (tx) => tx.query(
        `INSERT INTO departments (id, company_id, name, created_at)
         VALUES ($1, $2, 'X', now())`,
        ["d9000000-0000-4000-8000-00000000000a", COMPANY_A]));
    await expect(write).rejects.toThrow(/row-level security/);
  });
});
