import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { withTenant } from "../src/db/tenant";
import { DEMO_COMPANY_ID, demoDbState, wipeDemoDb } from "../src/demo/reset";
import { runDemoSeed } from "../src/demo/seed/run";
import { memoryBlobStore } from "../src/storage/blob";
import { checkAudit, checkPayroll } from "./helpers/demo-checks";
import { dumpTables } from "./helpers/demo-dump";
import { seedWorld, type DemoWorld } from "./helpers/demo-world";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { call, signup, TEST_KEK } from "./helpers/test-app";
import { tenantTables } from "./helpers/test-db";

type Pair = Awaited<ReturnType<typeof freshPgPair>>;
const ROOT = join(import.meta.dirname, "..", "..", "..");

async function schemaUrl(admin: Db): Promise<string> {
  const [r] = await admin.query<{ s: string }>(
    "SELECT current_schema() AS s");
  const u = new URL(ADMIN_URL!);
  u.searchParams.set("options", `-csearch_path=${r!.s}`);
  return u.toString();
}

/** The deploy command, as an operator runs it; exit 0 means intact. */
function verifyCommand(url: string): string {
  return execFileSync("node", ["--import", "tsx",
    "deploy/verify-audit-chain.ts", DEMO_COMPANY_ID], { cwd: ROOT,
    env: { ...process.env, VERIFY_DATABASE_URL: url }, encoding: "utf8",
    timeout: 120_000 });
}

describe.skipIf(!ADMIN_URL)("demo seed on real PostgreSQL", () => {
  let a: Pair;
  let w: DemoWorld;
  let dumpA: string;
  beforeAll(async () => {
    a = await freshPgPair(4);
    w = await seedWorld(a.db);
    dumpA = await dumpTables(a.admin);
  }, 900_000);
  afterAll(closeAll);

  it("seeds as the runtime role; every invariant holds", async () => {
    expect(w.seed.counts.employees).toBe(48);
    await checkPayroll(w);
    await checkAudit(w);
  });

  it("the deploy audit-chain command verifies the demo company",
    async () => {
      const out = verifyCommand(await schemaUrl(a.admin));
      expect(out).toMatch(/"ok":true/);
      expect(out).toMatch(/"broken":0/);
    });

  it("is deterministic: a second schema holds the same rows", async () => {
    const b = await freshPgPair(4);
    await runDemoSeed({ db: b.db, kek: TEST_KEK, blobs: memoryBlobStore() });
    expect(await dumpTables(b.admin)).toBe(dumpA);
  });

  it("demo-reset restores the seeded state after changes", async () => {
    const t = await w.as("owner");
    const pending = (await w.get(t, "/v1/leave-requests?status=pending"))
      .body.items[0];
    const r = await call(w.app.app, t, w.seed.companyId, "POST",
      `/v1/leave-requests/${pending.id}/approve`, {});
    expect(r.status, r.text).toBe(200);
    expect(await dumpTables(a.admin)).not.toBe(dumpA);
    expect(await demoDbState(a.owner)).toBe("demo");
    await wipeDemoDb(a.owner);
    expect(await demoDbState(a.owner)).toBe("empty");
    await runDemoSeed({ db: a.db, kek: TEST_KEK, blobs: memoryBlobStore() });
    expect(await dumpTables(a.admin)).toBe(dumpA);
  });

  it("no other tenant sees a demo row (RLS), and reset then refuses",
    async () => {
      const other = await signup(w.app.app, "other");
      const tables = await tenantTables(a.admin);
      for (const table of tables) {
        const col = table === "companies" ? "id" : "company_id";
        const seen = await withTenant(a.db, { companyId: other.companyId,
          userId: null }, (tx) => tx.query<{ n: bigint }>(
          `SELECT count(*) AS n FROM "${table}" WHERE ${col} = $1`,
          [DEMO_COMPANY_ID]));
        expect(Number(seen[0]!.n), table).toBe(0);
      }
      const api = await call(w.app.app, other.token, DEMO_COMPANY_ID,
        "GET", "/v1/employees");
      expect(api.status).toBe(403);
      expect(await demoDbState(a.owner)).toBe("foreign");
      await expect(wipeDemoDb(a.owner)).rejects.toThrow(/refused/);
    });
});
