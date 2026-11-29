import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { backfillPayRunPosting } from "../src/ledger/payroll-events";
import {
  addOwner,
  postRun,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * Which ledger entity a pay run posts to (LEDGER 24bq). No entity: the
 * run is approved and nothing is queued (a company can run payroll
 * without a ledger). One: the event is queued. More than one: the
 * approval is refused by name, never lost. A run approved before the
 * entity existed is queued by the backfill, once.
 */
type Ctx = Awaited<ReturnType<typeof makeApp>>;
const AT = "2026-03-01T08:00:00.000Z";
const ENTITY = (n: number) =>
  `00000000-0000-4000-8000-00000000ee0${String(n)}`;

describe("a pay run and the ledger entity it posts to", () => {
  let ctx: Ctx;
  let s: Seeded;
  let owner2: SeedUser;
  let n = 0;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const sql = <T = unknown>(q: string, p: unknown[] = []) =>
    ctx.deps.db.query<T>(q, p);
  const draft = async () => {
    const r = await postRun(ctx, s.hr, s, `ent-${++n}`,
      { period: { year: 2027, month: n }, entries: [] });
    expect(r.status, r.text).toBe(201);
    return r.body.id as string;
  };
  const events = async (id: string) => (await sql<{ n: string }>(
    `SELECT count(*)::text AS n FROM posting_events
     WHERE source_type = 'pay-run' AND source_id = $1`, [id]))[0]!.n;
  const entity = (k: number) => sql(
    `INSERT INTO ledger_entities (id, company_id, code, name, mode,
       fiscal_year_start_month, created_by, created_at)
     VALUES ($1, $2, $3, 'Entity', 'sub-ledger', 1, $4, $5)`,
    [ENTITY(k), s.companyId, `E${String(k)}`, s.owner.userId, AT]);

  beforeAll(async () => {
    ctx = await makeApp({ mfaRecentMinutes: 15 });
    s = await seedCompany(ctx, "entities");
    owner2 = await addOwner(ctx, s);
  });

  it("no entity: approved, nothing queued (by design)", async () => {
    const id = await draft();
    const ok = await as(owner2, "POST", `/v1/pay-runs/${id}/approve`);
    expect(ok.status, ok.text).toBe(200);
    expect(await events(id)).toBe("0");
  });

  it("backfill queues that run once the entity exists, and only once",
    async () => {
      const [old] = await sql<{ id: string }>(
        "SELECT id FROM pay_runs WHERE status = 'approved'");
      await entity(1);
      const key = { now: () => new Date(AT), newId: ctx.deps.newId };
      const first = await withTenant(ctx.deps.db,
        { companyId: s.companyId, userId: null }, (tx) =>
          backfillPayRunPosting(tx, { ...ctx.deps, ...key }, s.companyId,
            AT));
      expect(first).toEqual([old!.id]);
      expect(await events(old!.id)).toBe("1");
      const again = await withTenant(ctx.deps.db,
        { companyId: s.companyId, userId: null }, (tx) =>
          backfillPayRunPosting(tx, { ...ctx.deps, ...key }, s.companyId,
            AT));
      expect(again).toEqual([]);
      expect(await events(old!.id)).toBe("1");
    });

  it("one entity: the approval queues the pay entry", async () => {
    const id = await draft();
    const ok = await as(owner2, "POST", `/v1/pay-runs/${id}/approve`);
    expect(ok.status, ok.text).toBe(200);
    expect(await events(id)).toBe("1");
  });

  it("more than one entity: refused by name, the run stays a draft",
    async () => {
      await entity(2);
      const id = await draft();
      const no = await as(owner2, "POST", `/v1/pay-runs/${id}/approve`);
      expect(no.body.error.code).toBe("PAYROLL_ENTITY_AMBIGUOUS");
      expect(no.status).toBe(409);
      expect((await sql<{ status: string }>(
        "SELECT status FROM pay_runs WHERE id = $1", [id]))[0]!.status)
        .toBe("draft");
      expect(await events(id)).toBe("0");
    });
});
