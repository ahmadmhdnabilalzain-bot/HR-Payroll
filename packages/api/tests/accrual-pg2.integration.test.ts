import { afterAll, afterEach, describe } from "vitest";
import { accrualCases } from "./helpers/accrual-cases";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";

/** Month-end accruals and provisions, part two, on real PostgreSQL. */
describe.skipIf(!ADMIN_URL)("month-end accruals and provisions, part two, on "
  + "real PostgreSQL", () => {
  afterAll(closeAll);
  afterEach(closeAll);
  accrualCases(() => freshPgPair(4), 2);
});
