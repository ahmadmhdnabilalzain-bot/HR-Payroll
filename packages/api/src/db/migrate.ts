import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CodedError } from "../coded-error";
import type { Db } from "./db";
import { withTenant } from "./tenant";

export const MIGRATIONS_DIR = join(import.meta.dirname, "..", "..",
  "migrations");

/** Three or four digits (plans 10 to 13 use four), then a name. */
const NAME = /^(\d{3,4})_[a-z0-9_]+\.sql$/;

/** One lock for the whole runner, taken inside each file's transaction. */
const LOCK_KEY = 7_330_190_001;

/** How long one file's DDL may wait for a table lock. */
const LOCK_TIMEOUT = "5s";

const number = (f: string) => parseInt(f, 10);

/** Numeric order (601 before 1301), then by name. */
const byNumber = (a: string, b: string) =>
  number(a) - number(b) || (a < b ? -1 : a > b ? 1 : 0);

function migrationFiles(dir: string): string[] {
  const sql = readdirSync(dir).filter((f) => f.endsWith(".sql"));
  for (const f of sql) {
    if (!NAME.test(f)) {
      throw new CodedError("MIGRATION_NAME",
        "migration files are named NNN_name.sql", { file: f });
    }
  }
  const sorted = sql.sort(byNumber);
  sorted.forEach((f, i) => {
    if (i > 0 && number(sorted[i - 1]!) === number(f)) {
      throw new CodedError("MIGRATION_NUMBER",
        "two migration files share one number", { file: f });
    }
  });
  return sorted;
}

const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");

interface AppliedRow {
  name: string;
  checksum: string | null;
}

/** Takes the runner's lock for the rest of this transaction. */
const lock = (tx: Db) =>
  tx.query(`SELECT pg_advisory_xact_lock(${LOCK_KEY})`);

/**
 * Creates the bookkeeping table (and its checksum column, which older
 * databases lack) under the runner's lock, so two instances starting
 * together do not race on it.
 */
async function bootstrap(db: Db): Promise<void> {
  await db.transaction(async (tx) => {
    await lock(tx);
    await tx.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now(),
      checksum text);
      ALTER TABLE schema_migrations
        ADD COLUMN IF NOT EXISTS checksum text`);
  });
}

async function appliedRows(tx: Db): Promise<AppliedRow[]> {
  return tx.query<AppliedRow>(
    "SELECT name, checksum FROM schema_migrations ORDER BY name");
}

/**
 * Records a checksum for every applied file that has none (the first
 * run after the column appeared; the file as it is now is taken as
 * what was applied), and refuses when an applied file has changed
 * since, or when a file that was never applied is numbered at or below
 * the highest applied number (it would run in a different order on a
 * fresh database than on this one).
 */
async function verify(db: Db, dir: string, files: string[])
  : Promise<AppliedRow[]> {
  return db.transaction(async (tx) => {
    await lock(tx);
    const rows = await appliedRows(tx);
    const sums = new Map(files.map((f) =>
      [f, sha256(readFileSync(join(dir, f), "utf8"))]));
    for (const r of rows) {
      const now = sums.get(r.name);
      if (now === undefined) continue;
      if (r.checksum === null) {
        await tx.query(
          "UPDATE schema_migrations SET checksum = $2 WHERE name = $1",
          [r.name, now]);
      } else if (r.checksum !== now) {
        throw new CodedError("MIGRATION_CHANGED",
          "an applied migration file was edited; add a new file instead",
          { file: r.name });
      }
    }
    const done = new Set(rows.map((r) => r.name));
    const top = Math.max(0, ...rows.map((r) => number(r.name)));
    for (const f of files) {
      if (!done.has(f) && number(f) <= top) {
        throw new CodedError("MIGRATION_ORDER",
          "a new migration must be numbered above every applied one",
          { file: f });
      }
    }
    return rows;
  });
}

/**
 * Applies new `NNN_*.sql` files in numeric order, each in its own
 * transaction. The runner takes an advisory lock per file and reads the
 * applied list again under it, so two instances booting together apply
 * each file once; DDL waits at most five seconds for a table lock.
 * An applied file whose text changed, or a new file numbered at or
 * below the highest applied number, is refused.
 */
export async function migrate(db: Db, dir: string): Promise<string[]> {
  const files = migrationFiles(dir);
  await bootstrap(db);
  const seen = new Set((await verify(db, dir, files)).map((r) => r.name));
  const now: string[] = [];
  for (const f of files.filter((x) => !seen.has(x))) {
    const sql = readFileSync(join(dir, f), "utf8");
    const ran = await db.transaction(async (tx) => {
      await lock(tx);
      const [again] = await tx.query(
        "SELECT 1 FROM schema_migrations WHERE name = $1", [f]);
      if (again !== undefined) return false;
      await tx.exec(`SET LOCAL lock_timeout = '${LOCK_TIMEOUT}'`);
      await tx.exec(sql);
      await tx.query(
        "INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)",
        [f, sha256(sql)]);
      return true;
    });
    if (ran) now.push(f);
  }
  return now;
}

/**
 * Refuses to serve against a database that lacks a migration this code
 * ships (a serve-only start never migrates). Read as `payroll_app`, as
 * the runtime login can do nothing else; a missing grant, table or
 * column reads as "not current" too.
 */
export async function assertSchemaCurrent(db: Db,
  dir: string = MIGRATIONS_DIR): Promise<void> {
  const want = migrationFiles(dir);
  let have: Set<string>;
  try {
    have = new Set(await withTenant(db, { companyId: null, userId: null },
      async (tx) => (await tx.query<{ name: string }>(
        "SELECT name FROM schema_migrations")).map((r) => r.name)));
  } catch {
    throw new CodedError("SCHEMA_NOT_CURRENT",
      "the database schema could not be read: run the migrations first");
  }
  const missing = want.filter((f) => !have.has(f));
  if (missing.length > 0) {
    throw new CodedError("SCHEMA_NOT_CURRENT",
      `the database lacks ${missing.length} migration(s) this version ` +
      "needs: run the migrations first", { first: missing[0]! });
  }
}
