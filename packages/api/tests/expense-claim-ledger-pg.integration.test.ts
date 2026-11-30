import { afterAll, afterEach, describe } from "vitest";
import { expenseLedgerCases } from "./helpers/expense-ledger-cases";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";

/** Expense claims in the API ledger on real PostgreSQL. */
describe.skipIf(!ADMIN_URL)("expense claims in the API ledger on real "
  + "PostgreSQL", () => {
  afterAll(closeAll);
  afterEach(closeAll);
  expenseLedgerCases(() => freshPgPair(4));
});
