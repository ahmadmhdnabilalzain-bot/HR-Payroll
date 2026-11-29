import { describe } from "vitest";
import { accrualCases } from "./helpers/accrual-cases";
import { createTestDb } from "./helpers/test-db";

describe("month-end accruals and provisions (pglite, part two)", () => {
  accrualCases(async () => {
    const db = await createTestDb();
    return { db, admin: db };
  }, 2);
});
