import type { Db } from "../db/db";

/** The seeded demo company's id (seeded ids) and name. */
export const DEMO_COMPANY_ID = "d0000000-0000-4000-8000-000000000101";
export const DEMO_COMPANY_NAME = "Demo company";
export const DEMO_EMAIL_DOMAIN = "@demo-company.test";

export type DemoDbState = "empty" | "demo" | "foreign";

const ROLLBACK = new Error("read only: roll back");

/**
 * What the database holds, read on the owner connection: RLS is
 * forced on `companies`, so FORCE is lifted inside a transaction that
 * is always rolled back. "demo" means every company is the seeded
 * demo company and every user has a demo e-mail; anything else is
 * "foreign" and no demo command touches it.
 */
export async function demoDbState(owner: Db): Promise<DemoDbState> {
  let state: DemoDbState = "foreign";
  try {
    await owner.transaction(async (tx) => {
      await tx.query("ALTER TABLE companies NO FORCE ROW LEVEL SECURITY");
      const cos = await tx.query<{ id: string; name: string }>(
        "SELECT id::text AS id, name FROM companies");
      const users = await tx.query<{ email: string }>(
        "SELECT email FROM users");
      if (cos.length === 0 && users.length === 0) state = "empty";
      else if (cos.length > 0 && cos.every((c) => c.id === DEMO_COMPANY_ID
        && c.name === DEMO_COMPANY_NAME) && users.every((u) =>
        u.email.endsWith(DEMO_EMAIL_DOMAIN))) state = "demo";
      throw ROLLBACK;
    });
  } catch (e) {
    if (e !== ROLLBACK) throw e;
  }
  return state;
}

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

/**
 * Empties every table but schema_migrations in one owner transaction.
 * The audit log refuses TRUNCATE by trigger: the owner disables those
 * triggers for this transaction only and turns them back on before it
 * commits. Refuses unless the state is "demo" or "empty".
 */
export async function wipeDemoDb(owner: Db): Promise<number> {
  const state = await demoDbState(owner);
  if (state === "foreign") {
    throw new Error("demo reset refused: the database holds data that " +
      "is not the seeded demo company");
  }
  return owner.transaction(async (tx) => {
    const tables = (await tx.query<{ t: string }>(
      `SELECT table_name AS t FROM information_schema.tables
       WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'
         AND table_name <> 'schema_migrations' ORDER BY table_name`))
      .map((r) => r.t);
    const guards = await tx.query<{ tbl: string; trg: string }>(
      `SELECT c.relname AS tbl, t.tgname AS trg FROM pg_trigger t
       JOIN pg_class c ON c.oid = t.tgrelid
       JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = current_schema() AND NOT t.tgisinternal
         AND (t.tgtype & 32) <> 0`);
    const toggle = async (on: boolean) => {
      for (const g of guards) {
        await tx.query(`ALTER TABLE ${quote(g.tbl)} ${on ? "ENABLE"
          : "DISABLE"} TRIGGER ${quote(g.trg)}`);
      }
    };
    await toggle(false);
    if (tables.length > 0) {
      await tx.query(`TRUNCATE ${tables.map(quote).join(", ")} ` +
        "RESTART IDENTITY CASCADE");
    }
    await toggle(true);
    return tables.length;
  });
}
