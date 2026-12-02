import { describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/test-db";

/**
 * Security review, sign-in codes (finding 3), in the in-process PostgreSQL
 * engine. The seed runs as the superuser (it must get past RLS); the checks
 * run after SET ROLE payroll_app, the application role, so RLS applies. The
 * real-PostgreSQL version of these checks is in
 * sign-in-code-on-anywhere.integration.test.ts.
 */
const C1 = "00000000-0000-4000-8000-0000000000d1";
const C2 = "00000000-0000-4000-8000-0000000000d2";

async function seeded(enabled: [boolean, boolean]) {
  const db = await createTestDb();
  for (const [id, on] of [[C1, enabled[0]], [C2, enabled[1]]] as const) {
    await db.query(`INSERT INTO companies (id, name, dek_wrapped,
      created_at) VALUES ($1, 'Co', 'x', now())`, [id]);
    await db.query(`INSERT INTO security_sign_in_code_settings
      (company_id, enabled) VALUES ($1, $2)`, [id, on]);
  }
  await db.exec("SET ROLE payroll_app");
  return db;
}

describe("sign-in code switch as the application role", () => {
  it("answers whether any company has the switch on, with no tenant set",
    async () => {
      const off = await seeded([false, false]);
      expect(await off.query<{ on: boolean }>(
        "SELECT sign_in_code_on_anywhere() AS on")).toEqual([{ on: false }]);
      const on = await seeded([false, true]);
      expect(await on.query<{ on: boolean }>(
        "SELECT sign_in_code_on_anywhere() AS on")).toEqual([{ on: true }]);
    });

  it("cannot read any row of the settings table with no tenant set",
    async () => {
      const db = await seeded([true, true]);
      expect(await db.query(
        "SELECT company_id, enabled FROM security_sign_in_code_settings"))
        .toEqual([]);
    });

  it("sees only its own company's row once a tenant is set", async () => {
    const db = await seeded([true, true]);
    await db.query("SELECT set_config('app.company_id', $1, false)", [C1]);
    expect(await db.query<{ company_id: string }>(
      "SELECT company_id FROM security_sign_in_code_settings"))
      .toEqual([{ company_id: C1 }]);
  });

  it("is granted to the application role and not to PUBLIC", async () => {
    const db = await createTestDb();
    const rows = await db.query<{ pub: boolean; app: boolean }>(
      `SELECT has_function_privilege('public', p.oid, 'EXECUTE') AS pub,
         has_function_privilege('payroll_app', p.oid, 'EXECUTE') AS app
       FROM pg_proc p WHERE p.proname = 'sign_in_code_on_anywhere'`);
    expect(rows).toEqual([{ pub: false, app: true }]);
  });
});
