import { afterAll, describe, expect, it } from "vitest";
import { openPg } from "../src/db/pg";
import { ADMIN_URL, closeAll } from "./helpers/pg-env";

/** Review I-6 on real PostgreSQL, as the deployed roles. */
describe.skipIf(!ADMIN_URL)("uploads on real PostgreSQL", () => {
  afterAll(closeAll);

  it("the runtime pool sets statement and idle-transaction timeouts",
    async () => {
      const db = await openPg(ADMIN_URL!, { max: 1, runtime: true });
      const [a] = await db.query<{ t: string }>(
        "SELECT current_setting('statement_timeout') AS t");
      const [b] = await db.query<{ t: string }>(
        "SELECT current_setting('idle_in_transaction_session_timeout') AS t");
      await db.close();
      expect(a!.t).toBe("30s");
      expect(b!.t).toBe("15s");
    });
});
