import {
  FINANCE_ACTIONS,
  FINANCE_GRANTS,
  FINANCE_GRANT_STATUSES,
  JOURNAL_ORIGINS,
  LOCK_EXCEPTION_KINDS,
  LOCK_EXCEPTION_STATUSES,
  PERIOD_SHAPE,
  PERIOD_STATUSES,
  SERIES_SHAPE,
} from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { createTestDb } from "./helpers/test-db";

/** The contract's lists are the database checks' lists. */
describe("finance journal contract matches migrations 1803 to 1805", () => {
  const pins: [string, string, readonly string[]][] = [
    ["journals", "origin", JOURNAL_ORIGINS],
    ["ledger_periods", "status", PERIOD_STATUSES],
    ["lock_exceptions", "kind", LOCK_EXCEPTION_KINDS],
    ["lock_exceptions", "status", LOCK_EXCEPTION_STATUSES],
    ["finance_grants", "grant_name", FINANCE_GRANTS],
    ["finance_grants", "status", FINANCE_GRANT_STATUSES],
    ["finance_actions", "action", FINANCE_ACTIONS],
  ];
  for (const [table, column, values] of pins) {
    it(`${table}.${column}`, async () => {
      const db = await createTestDb();
      const rows = await db.query<{ def: string }>(
        `SELECT pg_get_constraintdef(c.oid) AS def FROM pg_constraint c
         WHERE c.conrelid = $1::regclass AND c.contype = 'c'
           AND pg_get_constraintdef(c.oid) LIKE $2`,
        [table, `%(${column} = ANY%`]);
      expect(rows.length).toBe(1);
      const listed = [...rows[0]!.def.matchAll(/'([a-z-]+)'::text/g)]
        .map((m) => m[1]);
      expect(listed.sort()).toEqual([...values].sort());
    });
  }

  it("the series and period shapes", async () => {
    const db = await createTestDb();
    const [r] = await db.query<{ ok: boolean }>(
      "SELECT 'GJ' ~ '^[A-Z]{1,4}$' AND '2026-03' ~ " +
      "'^[0-9]{4}-(0[1-9]|1[0-2])$' AS ok");
    expect(r!.ok).toBe(true);
    expect(SERIES_SHAPE.source).toBe("^[A-Z]{1,4}$");
    expect(PERIOD_SHAPE.source).toBe("^[0-9]{4}-(0[1-9]|1[0-2])$");
  });
});
