import { afterAll, afterEach, describe } from "vitest";
import { monthEndRaceCases } from "./helpers/month-end-race-cases";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";

/** The month end under real concurrency, on real PostgreSQL only. */
describe.skipIf(!ADMIN_URL)("month-end races on real PostgreSQL", () => {
  afterAll(closeAll);
  afterEach(closeAll);
  monthEndRaceCases(() => freshPgPair(6));
});
