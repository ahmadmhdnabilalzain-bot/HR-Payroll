import { afterAll, describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { withTenant } from "../src/db/tenant";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";

/**
 * Security review, sign-in codes (finding 3), on real PostgreSQL. The public
 * send asks "is the switch on for any company?" with no tenant set. That
 * session must get the answer from sign_in_code_on_anywhere() and must not
 * be able to read any row of security_sign_in_code_settings.
 *
 * Every application query runs in withTenant, which switches to payroll_app
 * (SET LOCAL ROLE), as signInOnAnywhere does. A bare query on the runtime
 * login has no USAGE on the schema and would not see the objects at all.
 */
const C1 = "00000000-0000-4000-8000-0000000000c1";
const C2 = "00000000-0000-4000-8000-0000000000c2";

/** A null-tenant transaction as the application role. */
const nullTenant = <T>(db: Db, fn: (tx: Db) => Promise<T>): Promise<T> =>
  withTenant(db, { companyId: null, userId: null }, fn);

describe.skipIf(!ADMIN_URL)("sign-in code switch on real PostgreSQL", () => {
  afterAll(closeAll);

  /** Seeds past RLS with the superuser handle. */
  async function companyWith(admin: Db, id: string, enabled: boolean)
    : Promise<void> {
    await admin.query(`INSERT INTO companies (id, name, dek_wrapped,
      created_at) VALUES ($1, 'Co', 'x', now())`, [id]);
    await admin.query(`INSERT INTO security_sign_in_code_settings
      (company_id, enabled) VALUES ($1, $2)`, [id, enabled]);
  }

  it("answers false when no company has the switch on", async () => {
    const { db, admin } = await freshPgPair();
    await companyWith(admin, C1, false);
    const rows = await nullTenant(db, (tx) => tx.query<{ on: boolean }>(
      "SELECT sign_in_code_on_anywhere() AS on"));
    expect(rows).toEqual([{ on: false }]);
  });

  it("answers true when any company has the switch on, with no tenant set",
    async () => {
      const { db, admin } = await freshPgPair();
      await companyWith(admin, C1, false);
      await companyWith(admin, C2, true);
      const rows = await nullTenant(db, (tx) => tx.query<{ on: boolean }>(
        "SELECT sign_in_code_on_anywhere() AS on"));
      expect(rows).toEqual([{ on: true }]);
    });

  it("a null-tenant session cannot read any row of the settings table",
    async () => {
      const { db, admin } = await freshPgPair();
      await companyWith(admin, C1, true);
      await companyWith(admin, C2, true);
      const rows = await nullTenant(db, (tx) => tx.query(
        "SELECT company_id, enabled FROM security_sign_in_code_settings"));
      expect(rows).toEqual([]);
      const count = await nullTenant(db, (tx) => tx.query<{ n: string }>(
        "SELECT count(*)::text AS n FROM security_sign_in_code_settings"));
      expect(count).toEqual([{ n: "0" }]);
    });

  it("a tenant still reads its own row, and only its own", async () => {
    const { db, admin } = await freshPgPair();
    await companyWith(admin, C1, true);
    await companyWith(admin, C2, true);
    const rows = await withTenant(db, { companyId: C1, userId: null },
      (tx) => tx.query<{ company_id: string }>(
        "SELECT company_id FROM security_sign_in_code_settings"));
    expect(rows).toEqual([{ company_id: C1 }]);
  });

  it("restores the caller's tenant setting after the call", async () => {
    const { db, admin } = await freshPgPair();
    await companyWith(admin, C1, true);
    const after = await withTenant(db, { companyId: C1, userId: null },
      async (tx) => {
        await tx.query("SELECT sign_in_code_on_anywhere()");
        return tx.query<{ c: string }>("SELECT app_company_id()::text AS c");
      });
    expect(after).toEqual([{ c: C1 }]);
  });

  it("is a pinned SECURITY DEFINER, granted to the application role only",
    async () => {
      const { admin } = await freshPgPair();
      const rows = await admin.query<{ definer: boolean; pinned: boolean;
        pub: boolean; app: boolean }>(
        `SELECT p.prosecdef AS definer,
           coalesce(array_to_string(p.proconfig, ',')
             LIKE '%search_path=%', false) AS pinned,
           has_function_privilege('public', p.oid, 'EXECUTE') AS pub,
           has_function_privilege('payroll_app', p.oid, 'EXECUTE') AS app
         FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE p.proname = 'sign_in_code_on_anywhere'
          AND n.nspname = current_schema()`);
      expect(rows).toEqual([{ definer: true, pinned: true, pub: false,
        app: true }]);
    });

  it("the probe policy of migration 2145 is gone", async () => {
    const { admin } = await freshPgPair();
    const rows = await admin.query<{ policyname: string }>(
      `SELECT policyname FROM pg_policies
        WHERE tablename = 'security_sign_in_code_settings'
          AND policyname = 'security_sign_in_code_settings_probe'`);
    expect(rows).toEqual([]);
  });
});
