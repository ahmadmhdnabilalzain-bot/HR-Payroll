import { afterAll, afterEach, describe } from "vitest";
import { postingCases } from "./helpers/posting-cases";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";

/** The posting stream on real PostgreSQL as the runtime role. */
describe.skipIf(!ADMIN_URL)("posting rules and the pay stream on "
  + "real PostgreSQL", () => {
  afterAll(closeAll);
  afterEach(closeAll);
  postingCases(() => freshPgPair(4));
});
