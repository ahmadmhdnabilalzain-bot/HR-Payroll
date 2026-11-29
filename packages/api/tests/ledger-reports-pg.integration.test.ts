import { afterAll, afterEach, describe } from "vitest";
import { reportCases } from "./helpers/report-cases";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";

/** The finance reports on real PostgreSQL as the app role. */
describe.skipIf(!ADMIN_URL)("finance reports on real PostgreSQL", () => {
  afterAll(closeAll);
  afterEach(closeAll);
  reportCases(() => freshPgPair(2));
});
