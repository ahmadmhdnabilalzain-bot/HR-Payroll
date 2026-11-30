import { RULE_EVENTS } from "@payroll/contract";
import { POSTING_EVENTS } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/test-db";

/**
 * 1809 added the bill events, 1850 set the list again without them and
 * 1851 states the union. After every migration the two event CHECKs
 * must equal the engine's list, whatever order the slices merged in.
 */
describe("posting event lists after migrations 1809, 1850 and 1851", () => {
  for (const table of ["posting_rule_versions", "posting_events"]) {
    it(`${table}.event holds every engine posting event`, async () => {
      const db = await createTestDb();
      const rows = await db.query<{ def: string }>(
        `SELECT pg_get_constraintdef(c.oid) AS def FROM pg_constraint c
         WHERE c.conrelid = $1::regclass AND c.contype = 'c'
           AND pg_get_constraintdef(c.oid) LIKE '%(event = ANY%'`,
        [table]);
      expect(rows.length).toBe(1);
      const listed = [...rows[0]!.def.matchAll(/'([a-z-]+)'::text/g)]
        .map((m) => m[1]);
      expect(listed.sort()).toEqual([...POSTING_EVENTS].sort());
    });
  }

  it("a rule may be proposed for every event but the pay correction " +
    "and the claim void", () => {
      expect([...RULE_EVENTS].sort()).toEqual(POSTING_EVENTS.filter((e) =>
        e !== "pay-run-correction" && e !== "expense-claim-void").sort());
    });
});
