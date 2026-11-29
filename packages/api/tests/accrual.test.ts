import { describe } from "vitest";
import { accrualCases } from "./helpers/accrual-cases";
import { createTestDb } from "./helpers/test-db";

describe("month-end accruals and provisions (pglite)", () => {
  accrualCases(async () => {
    const db = await createTestDb();
    return { db, admin: db };
  }, 1);
});
