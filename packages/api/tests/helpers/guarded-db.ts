import { CodedError } from "../../src/coded-error";
import type { Db } from "../../src/db/db";
import { GLOBAL_TABLES } from "../../src/db/tenant";

/**
 * "No query without a tenant" (spec 4.2 b), opt-in for a test. RLS alone
 * returns zero rows when no tenant is set, which hides a missing filter;
 * this wrapper makes it loud: a statement that names a tenant table
 * throws `NO_TENANT` unless it runs inside `withTenant` with a company.
 *
 * It follows the two statements `withTenant` sends first (`SET LOCAL
 * ROLE payroll_app` and `set_config('app.company_id', $1, true)`), so
 * it needs no change to the code under test. It is not installed in the
 * shared `createTestDb`: tests that seed tenant tables on the owner
 * connection would all throw.
 */
const NAMED = /\b(?:from|join|into|update)\s+"?([a-z_][a-z0-9_]*)"?/gi;

interface TxState {
  role: boolean;
  company: string;
}

function check(sql: string, tenantTables: ReadonlySet<string>,
  s: TxState | null): void {
  const hit = [...sql.matchAll(NAMED)].map((m) => (m[1] ?? "")
    .toLowerCase()).find((t) => tenantTables.has(t) &&
      !GLOBAL_TABLES.includes(t));
  if (hit === undefined) return;
  if (s === null || !s.role || s.company === "") {
    throw new CodedError("NO_TENANT", `a query on ${hit} ran without a ` +
      "tenant (use withTenant with a company)");
  }
}

function follow(sql: string, params: unknown[] | undefined,
  s: TxState): void {
  if (/^\s*set\s+local\s+role\s+payroll_app\b/i.test(sql)) s.role = true;
  if (/set_config\('app\.company_id'/.test(sql)) {
    s.company = String(params?.[0] ?? "");
  }
}

function wrap(db: Db, tenantTables: ReadonlySet<string>,
  s: TxState | null): Db {
  const self: Db = {
    query: async <T>(sql: string, params?: unknown[]) => {
      check(sql, tenantTables, s);
      if (s !== null) follow(sql, params, s);
      return db.query<T>(sql, params);
    },
    exec: async (sql) => {
      check(sql, tenantTables, s);
      await db.exec(sql);
    },
    transaction: (fn) => s !== null ? fn(self)
      : db.transaction((tx) => fn(wrap(tx, tenantTables,
        { role: false, company: "" }))),
    close: () => db.close(),
  };
  return self;
}

/** `tenantTables`: the names from the catalog (`tenantTables(db)`). */
export function guardDb(db: Db, tenantTables: readonly string[]): Db {
  return wrap(db, new Set(tenantTables), null);
}
