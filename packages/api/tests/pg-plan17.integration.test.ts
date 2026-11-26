import { afterAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { committed, imp } from "./helpers/import-world";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { seedCompany } from "./helpers/seed";
import { makeApp } from "./helpers/test-app";

const HEAD = "Emp No,Name,Job,Nationality,Class,Joined\n";
const row = (n: string) =>
  `${n},Imported ${n},Clerk,IN,expat-full-time,2024-01-01\n`;

/**
 * Plan 17's SECURITY DEFINER functions run as the table owner, which
 * forced RLS also binds (a superuser on pglite is not), so only real
 * PostgreSQL shows they work and stay inside one tenant.
 */
describe.skipIf(!ADMIN_URL)("Plan 17 on real PostgreSQL", () => {
  afterAll(closeAll);

  it("rollback removes created employees through the function",
    async () => {
      const { db } = await freshPgPair(2);
      const ctx = await makeApp({ db });
      const s = await seedCompany(ctx, "pg17a");
      const id = await committed(ctx, s.hr.token, s.companyId, "employees",
        HEAD + row("P-1") + row("P-2"));
      const r = await imp(ctx, s.owner.token, s.companyId, "POST",
        `/${id}/rollback`, { reason: "Wrong file" });
      expect(r.status, r.text).toBe(200);
      const left = await withTenant(db, { companyId: s.companyId,
        userId: null }, (tx) => tx.query(
        "SELECT 1 FROM employees WHERE number LIKE 'P-%'"));
      expect(left).toEqual([]);
    });

  it("the function refuses another tenant's batch; no DELETE grant",
    async () => {
      const { db } = await freshPgPair(2);
      const ctx = await makeApp({ db });
      const a = await seedCompany(ctx, "pg17b");
      const b = await seedCompany(ctx, "pg17c");
      const id = await committed(ctx, a.hr.token, a.companyId, "employees",
        HEAD + row("Q-1"));
      const asB = (sql: string, p: unknown[] = []) => withTenant(db,
        { companyId: b.companyId, userId: null }, (tx) => tx.query(sql, p));
      await expect(asB("SELECT import_undo_created($1)", [id]))
        .rejects.toThrow(/IMPORT_UNDO/);
      await expect(asB("DELETE FROM employees")).rejects.toThrow(
        /permission denied/);
      const kept = await withTenant(db, { companyId: a.companyId,
        userId: null }, (tx) => tx.query(
        "SELECT 1 FROM employees WHERE number = 'Q-1'"));
      expect(kept.length).toBe(1);
    });
});
