import { onTestFinished } from "vitest";
import type { Db } from "../../src/db/db";
import { MIGRATIONS_DIR, migrate } from "../../src/db/migrate";
import { openPg, type PgOptions } from "../../src/db/pg";
import type { DbPair } from "./test-db";

/**
 * Real PostgreSQL set up as production should be: `plan3_owner`
 * (CREATEROLE, not superuser) owns the schema and runs migrations;
 * `plan3_runtime` (no superuser, no BYPASSRLS, owns nothing) serves,
 * granted payroll_app WITH SET TRUE. `DATABASE_URL` is a superuser
 * used only to create roles and schemas and to seed past RLS.
 */
export const ADMIN_URL = process.env.DATABASE_URL;
const OWNER = "plan3_owner";
const RUNTIME = "plan3_runtime";
const opened: Db[] = [];
let n = 0;

/**
 * Track handles and close them when the case that opened them ends
 * (a handle opened in a `beforeAll` has no case and stays until
 * `closeAll`). Without this every case kept its pools for the whole
 * file and `max_connections` filled up.
 */
function track(...dbs: Db[]): void {
  opened.push(...dbs);
  try {
    onTestFinished(async () => {
      for (const d of dbs) await closeOnce(d);
    });
  } catch {
    // Not inside a test or a per-test hook: closeAll owns them.
  }
}

const closing = new WeakMap<Db, Promise<void>>();
function closeOnce(d: Db): Promise<void> {
  let p = closing.get(d);
  if (!p) closing.set(d, p = d.close());
  return p;
}

/** The backend tag of this test worker process. */
export const appName = (): string => `pgenv_${process.pid}`;

function urlFor(user: string | null, schema: string): string {
  const u = new URL(ADMIN_URL!);
  if (user !== null) {
    u.username = user;
    u.password = "";
  }
  u.searchParams.set("options", `-csearch_path=${schema}`);
  // Tags this worker's backends, so a leak guard counts only its own.
  u.searchParams.set("application_name", appName());
  return u.toString();
}

/**
 * Test workers run in parallel and all call this. Two of them changing the
 * same catalog row (a role, the database's ACL) at once fail with "tuple
 * concurrently updated", so the whole setup holds one advisory lock, in one
 * statement (the lock is released when the statement's transaction ends).
 */
async function ensureRoles(admin: Db): Promise<void> {
  await admin.exec(`DO $$ BEGIN
    PERFORM pg_advisory_xact_lock(7240017);
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${OWNER}')
    THEN CREATE ROLE ${OWNER} LOGIN CREATEROLE NOSUPERUSER; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${RUNTIME}')
    THEN CREATE ROLE ${RUNTIME} LOGIN NOSUPERUSER NOBYPASSRLS; END IF;
    EXECUTE format('GRANT CREATE ON DATABASE %I TO ${OWNER}',
      current_database());
  END $$`);
}

/** A new empty schema: the owner handle (not migrated) and an admin. */
export async function emptySchema(ownerMax = 1)
  : Promise<{ owner: Db; admin: Db; schema: string }> {
  const schema = `t_${process.pid}_${n++}`;
  const root = await openPg(ADMIN_URL!, { max: 1 });
  await ensureRoles(root);
  await root.exec(`CREATE SCHEMA ${schema} AUTHORIZATION ${OWNER}`);
  await root.close();
  const owner = await openPg(urlFor(OWNER, schema), { max: ownerMax });
  const admin = await openPg(urlFor(null, schema), { max: 2 });
  track(admin, owner);
  return { owner, admin, schema };
}

/** The runtime login's handle on a schema, as payroll_runtime. */
export async function runtimeOn(schema: string, admin: Db,
  runtimeMax = 10, runtimeOpts: PgOptions = {}): Promise<Db> {
  await admin.exec(
    `GRANT payroll_app TO ${RUNTIME} WITH INHERIT FALSE, SET TRUE`);
  const db = await openPg(urlFor(RUNTIME, schema), { ...runtimeOpts,
    max: runtimeMax });
  track(db);
  return db;
}

/** A fresh schema, migrated by the owner, with both handles. */
export async function freshPgPair(runtimeMax = 10,
  runtimeOpts: PgOptions = {}): Promise<DbPair & { owner: Db }> {
  const { owner, admin, schema } = await emptySchema();
  await migrate(owner, MIGRATIONS_DIR);
  const db = await runtimeOn(schema, admin, runtimeMax, runtimeOpts);
  return { db, admin, owner };
}

export async function closeAll(): Promise<void> {
  for (const d of opened.splice(0)) await closeOnce(d);
}
