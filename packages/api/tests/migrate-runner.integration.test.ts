import { copyFileSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { MIGRATIONS_DIR, assertSchemaCurrent, migrate }
  from "../src/db/migrate";
import { assertRuntimeRole } from "../src/db/role-check";
import { ADMIN_URL, closeAll, emptySchema, runtimeOn }
  from "./helpers/pg-env";

function copyOfMigrations(): string {
  const dir = mkdtempSync(join(tmpdir(), "mig-"));
  for (const f of readdirSync(MIGRATIONS_DIR)) {
    copyFileSync(join(MIGRATIONS_DIR, f), join(dir, f));
  }
  return dir;
}

/** The runner on a real PostgreSQL, as the non-superuser owner role. */
describe.skipIf(!ADMIN_URL)("migration runner on real PostgreSQL", () => {
  afterAll(closeAll);

  it("two runners started together apply every file exactly once",
    async () => {
      const { owner } = await emptySchema(4);
      const [a, b] = await Promise.all([
        migrate(owner, MIGRATIONS_DIR), migrate(owner, MIGRATIONS_DIR)]);
      const all = readdirSync(MIGRATIONS_DIR).length;
      expect(a.length + b.length).toBe(all);
      const rows = await owner.query<{ n: string; c: string }>(
        `SELECT count(*)::text AS n, count(checksum)::text AS c
         FROM schema_migrations`);
      expect(rows[0]).toEqual({ n: String(all), c: String(all) });
    });

  it("a table lock held elsewhere fails the file within the timeout",
    async () => {
      const { owner, admin } = await emptySchema(2);
      const dir = mkdtempSync(join(tmpdir(), "mig-"));
      writeFileSync(join(dir, "100_one.sql"), "CREATE TABLE t1 (id int);");
      await migrate(owner, dir);
      writeFileSync(join(dir, "101_two.sql"),
        "ALTER TABLE t1 ADD COLUMN x int;");
      let release!: () => void;
      const held = new Promise<void>((r) => {
        release = r;
      });
      let locked!: () => void;
      const ready = new Promise<void>((r) => {
        locked = r;
      });
      const holder = admin.transaction(async (tx) => {
        await tx.exec("LOCK TABLE t1 IN ACCESS EXCLUSIVE MODE");
        locked();
        await held;
      });
      await ready;
      const t0 = Date.now();
      await expect(migrate(owner, dir)).rejects.toThrow(/lock timeout/);
      expect(Date.now() - t0).toBeLessThan(15_000);
      release();
      await holder;
      expect(await migrate(owner, dir)).toEqual(["101_two.sql"]);
    });

  it("the runtime role starts only when the schema is current",
    async () => {
      const { owner, admin, schema } = await emptySchema();
      await migrate(owner, MIGRATIONS_DIR);
      const db = await runtimeOn(schema, admin, 2);
      await expect(assertRuntimeRole(db)).resolves.toBeUndefined();
      // A migration this code ships that the database lacks.
      const dir = copyOfMigrations();
      writeFileSync(join(dir, "9999_ahead.sql"), "SELECT 1;");
      await expect(assertSchemaCurrent(db, dir)).rejects.toMatchObject(
        { code: "SCHEMA_NOT_CURRENT" });
      await admin.exec("DELETE FROM schema_migrations " +
        "WHERE name = '2033_migration_state_read.sql'");
      await expect(assertRuntimeRole(db)).rejects.toMatchObject(
        { code: "SCHEMA_NOT_CURRENT" });
    });
});
