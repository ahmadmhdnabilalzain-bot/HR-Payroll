import { describe, expect, it } from "vitest";
import { openPg } from "../src/db/pg";
import { ADMIN_URL, appName, freshPgPair } from "./helpers/pg-env";

/**
 * Guard: the pools a case opens through pg-env are closed when the
 * case ends. Each test file opens many cases against one server whose
 * `max_connections` is 100; a leak per case fills it.
 */
const ROLES = ["plan3_owner", "plan3_runtime"];
const CASES = 8;
const seen: number[] = [];

/**
 * Count this worker's test-role backends (other test files share the
 * server and roles, so application_name tells them apart). A closed
 * pool's backend leaves pg_stat_activity a moment after the client
 * ends, so poll until the count stops falling (a real leak never
 * falls).
 */
async function live(): Promise<number> {
  let last = await sample();
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 50));
    const n = await sample();
    if (n >= last) return n;
    last = n;
  }
  return last;
}

async function sample(): Promise<number> {
  const probe = await openPg(ADMIN_URL!, { max: 1 });
  try {
    const [r] = await probe.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM pg_stat_activity
       WHERE usename = ANY($1) AND application_name = $2
         AND pid <> pg_backend_pid()`, [ROLES, appName()]);
    return r!.n;
  } finally {
    await probe.close();
  }
}

describe.skipIf(!ADMIN_URL)("pg-env closes each case's pools", () => {
  let baseline = -1;
  it("records the baseline", async () => {
    baseline = await live();
  });
  for (let i = 0; i < CASES; i++) {
    it(`case ${i} leaves no connections behind the previous case`,
      async () => {
        // The previous case's handles must be gone by now.
        seen.push(await live());
        const { db, admin, owner } = await freshPgPair(6);
        // Fill the pools so connections really exist.
        await Promise.all(Array.from({ length: 6 }, () =>
          db.query("SELECT pg_sleep(0.05)")));
        await admin.query("SELECT 1");
        await owner.query("SELECT 1");
        expect(await live()).toBeGreaterThan(baseline);
      });
  }
  it("the connection count returned to baseline after every case",
    async () => {
      expect(seen).toHaveLength(CASES);
      for (const n of seen) expect(n).toBe(baseline);
      expect(await live()).toBe(baseline);
    });
});
