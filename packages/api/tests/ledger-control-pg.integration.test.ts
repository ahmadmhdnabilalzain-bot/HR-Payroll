import { afterAll, afterEach, describe } from "vitest";
import { controlCases } from "./helpers/control-cases";
import { matrixCases } from "./helpers/matrix-cases";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";

/** Controls and the lock matrix on real PostgreSQL as the app role. */
describe.skipIf(!ADMIN_URL)("finance controls on real PostgreSQL", () => {
  afterAll(closeAll);
  afterEach(closeAll);
  describe("grants, log, periods, exceptions", () => {
    controlCases(() => freshPgPair(2));
  });
  describe("the lock matrix", () => {
    matrixCases(() => freshPgPair(2));
  });
});
