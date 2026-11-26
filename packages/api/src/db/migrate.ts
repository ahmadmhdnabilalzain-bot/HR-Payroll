import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CodedError } from "../coded-error";
import type { Db } from "./db";

export const MIGRATIONS_DIR = join(import.meta.dirname, "..", "..",
  "migrations");

/** Three or four digits (Plan 12 uses 1201 to 1208), then a name. */
const NAME = /^\d{3,4}_[a-z0-9_]+\.sql$/;

/** Numeric order of the leading number: 604 runs before 1201. */
export function byNumber(a: string, b: string): number {
  const n = (f: string) => Number.parseInt(f, 10);
  return n(a) - n(b) || (a < b ? -1 : a > b ? 1 : 0);
}

function migrationFiles(dir: string): string[] {
  const sql = readdirSync(dir).filter((f) => f.endsWith(".sql"))
    .sort(byNumber);
  const numbers = sql.map((f) => Number.parseInt(f, 10));
  for (const [i, f] of sql.entries()) {
    if (!NAME.test(f) || numbers.indexOf(numbers[i]!) !== i) {
      throw new CodedError("MIGRATION_NAME",
        "migration files are NNN_name.sql or NNNN_name.sql, one per number",
        { file: f });
    }
  }
  return sql;
}

async function applied(db: Db): Promise<Set<string>> {
  await db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now())`);
  const rows = await db.query<{ name: string }>(
    "SELECT name FROM schema_migrations");
  return new Set(rows.map((r) => r.name));
}

/**
 * Applies new `NNN_*.sql` files in numeric order, each in its own
 * transaction.
 */
export async function migrate(db: Db, dir: string): Promise<string[]> {
  const files = migrationFiles(dir);
  const done = await applied(db);
  const now: string[] = [];
  for (const f of files.filter((x) => !done.has(x))) {
    const sql = readFileSync(join(dir, f), "utf8");
    await db.transaction(async (tx) => {
      await tx.exec(sql);
      await tx.query("INSERT INTO schema_migrations (name) VALUES ($1)",
        [f]);
    });
    now.push(f);
  }
  return now;
}
