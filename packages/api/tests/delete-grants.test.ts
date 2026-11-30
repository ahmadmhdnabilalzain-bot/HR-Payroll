import { describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/test-db";

/** Ruling 24ak (LEDGER): records are never deleted, so no DELETE grant. */
describe("delete grants", () => {
  it("payroll_app may delete from no table", async () => {
    const db = await createTestDb();
    const rows = await db.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.role_table_grants
       WHERE grantee = 'payroll_app' AND privilege_type = 'DELETE'
       ORDER BY table_name`);
    expect(rows.map((r) => r.table_name)).toEqual([]);
  });
});
