import { afterAll, describe } from "vitest";
import { ledgerModuleCases, ledgerRlsCases } from "./helpers/ledger-cases";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";

/**
 * The same finance kernel cases on real PostgreSQL as the non-superuser
 * runtime role: grants, column-level UPDATE and RLS as deployed.
 */
describe.skipIf(!ADMIN_URL)("finance kernel on real PostgreSQL", () => {
  afterAll(closeAll);
  describe("row-level security", () => {
    ledgerRlsCases(() => freshPgPair(1));
  });
  describe("the module hook", () => {
    ledgerModuleCases(() => freshPgPair(1));
  });
});
