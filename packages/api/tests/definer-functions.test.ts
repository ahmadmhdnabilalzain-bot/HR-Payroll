import { describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/test-db";

/**
 * A SECURITY DEFINER function runs with its owner's rights, so each must
 * pin its search_path (no hijack through a caller's schema) and must not
 * be executable by PUBLIC.
 */
describe("security definer functions", () => {
  it("pin search_path and are not callable by PUBLIC", async () => {
    const db = await createTestDb();
    const rows = await db.query<{ name: string; pinned: boolean;
      pub: boolean }>(
      `SELECT p.proname AS name,
         coalesce(array_to_string(p.proconfig, ',') LIKE '%search_path=%',
           false) AS pinned,
         has_function_privilege('public', p.oid, 'EXECUTE') AS pub
       FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
       WHERE p.prosecdef AND n.nspname = current_schema()
       ORDER BY p.proname`);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter((r) => !r.pinned).map((r) => r.name)).toEqual([]);
    expect(rows.filter((r) => r.pub).map((r) => r.name)).toEqual([]);
  });
});
