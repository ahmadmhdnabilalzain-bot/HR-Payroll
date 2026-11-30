import { describe } from "vitest";
import { expenseLedgerCases } from "./helpers/expense-ledger-cases";
import { createTestDb } from "./helpers/test-db";

describe("expense claims in the API ledger (pglite)", () => {
  expenseLedgerCases(async () => {
    const db = await createTestDb();
    return { db, admin: db };
  });
});
