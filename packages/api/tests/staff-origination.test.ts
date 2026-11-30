import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { openPayload } from "../src/ledger/outbox";
import { backfillOriginationPosting } from "../src/ledger/staff-origination";
import { companyKeyOf } from "../src/ledger/outbox";
import {
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * The origination of what staff owe (LEDGER 24bg audit): creating a
 * loan, a violation or a damage charge queues one `staff-origination`
 * event in the same transaction; other kinds queue nothing; no ledger
 * entity queues nothing and the backfill queues what was missed, once.
 */
type Ctx = Awaited<ReturnType<typeof makeApp>>;
const AT = "2026-03-01T08:00:00.000Z";
const ENTITY = "00000000-0000-4000-8000-00000000ee01";

describe("staff origination is queued when a deduction is created", () => {
  let ctx: Ctx;
  let s: Seeded;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const sql = <T = unknown>(q: string, p: unknown[] = []) =>
    ctx.deps.db.query<T>(q, p);
  const make = (kind: string, ref: string, amount: string,
    instalment?: string) => as(s.hr, "POST", "/v1/pay-deductions", {
    employeeId: s.emp.report, kind, ref, amount,
    ...(instalment === undefined ? {} : { instalment }),
    consentOnFile: true });
  const events = () => sql<{ source_id: string; event: string;
    revision: number; prepared_by: string; signed_off_by: string }>(
    `SELECT source_id, event, revision, prepared_by, signed_off_by
     FROM posting_events WHERE source_type = 'pay-deduction'
     ORDER BY created_at, source_id`);

  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-03-31T15:00:00.000Z" });
    s = await seedCompany(ctx, "orig");
  }, 120_000);

  it("no ledger entity: the deduction is made, nothing is queued",
    async () => {
      const r = await make("loan", "LN-0", "1000.00", "100.00");
      expect(r.status, r.text).toBe(201);
      expect(await events()).toEqual([]);
    });

  it("backfill queues the loan made before the entity, once",
    async () => {
      await sql(
        `INSERT INTO ledger_entities (id, company_id, code, name, mode,
           fiscal_year_start_month, created_by, created_at)
         VALUES ($1, $2, 'E1', 'Entity', 'books', 1, $3, $4)`,
        [ENTITY, s.companyId, s.owner.userId, AT]);
      const deps = { ...ctx.deps, now: () => new Date(AT) };
      const run = () => withTenant(ctx.deps.db,
        { companyId: s.companyId, userId: null }, (tx) =>
          backfillOriginationPosting(tx, deps, s.companyId, AT));
      expect(await run()).toHaveLength(1);
      expect(await run()).toEqual([]);
      expect(await events()).toHaveLength(1);
    });

  it("a loan, a violation and a damage charge each queue one event",
    async () => {
      const before = (await events()).length;
      const loan = await make("loan", "LN-1", "12000.00", "1000.00");
      const fine = await make("violation", "VI-1", "350.00");
      const dmg = await make("damage", "DM-1", "75.50");
      for (const r of [loan, fine, dmg]) {
        expect(r.status, r.text).toBe(201);
      }
      const got = await events();
      expect(got).toHaveLength(before + 3);
      const ids = [loan, fine, dmg].map((r) => r.body.id as string);
      for (const id of ids) {
        const e = got.find((x) => x.source_id === id)!;
        expect(e).toMatchObject({ event: "staff-origination", revision: 1,
          prepared_by: s.hr.userId, signed_off_by: s.hr.userId });
      }
    });

  it("the queued amounts are the deduction's, in the right term",
    async () => {
      const rows = await sql<{ id: string; payload_enc: string }>(
        `SELECT id, payload_enc FROM posting_events
         WHERE source_type = 'pay-deduction'`);
      const key = await withTenant(ctx.deps.db,
        { companyId: s.companyId, userId: null }, (tx) =>
          companyKeyOf(tx, ctx.deps, s.companyId));
      const terms = rows.map((r) => openPayload(key, s.companyId, r.id,
        r.payload_enc).groups[0]!.terms);
      const has = (k: string, v: string) => terms.some((t) => t[k] === v &&
        t["origination.cash"] === v);
      expect(has("origination.loan", "1200000")).toBe(true);
      expect(has("origination.fine", "35000")).toBe(true);
      expect(has("origination.fine", "7550")).toBe(true);
    });

  it("an overpayment owed back is originated like an advance",
    async () => {
      const before = (await events()).length;
      const r = await make("overpayment", "OP-1", "100.00");
      expect(r.status, r.text).toBe(201);
      expect(await events()).toHaveLength(before + 1);
    });

  it("a court debt or a scheme queues nothing",
    async () => {
      const before = (await events()).length;
      for (const [kind, ref] of [["court-debt", "CD-1"],
        ["scheme", "SC-1"]] as const) {
        const r = await make(kind, ref, "100.00");
        expect(r.status, r.text).toBe(201);
      }
      expect(await events()).toHaveLength(before);
    });

  it("a repeated queue for the same deduction is one event", async () => {
    const [d] = await sql<{ id: string }>(
      "SELECT id FROM pay_deductions WHERE ref = 'LN-1'");
    const deps = { ...ctx.deps, now: () => new Date(AT) };
    const n = await withTenant(ctx.deps.db,
      { companyId: s.companyId, userId: null }, (tx) =>
        backfillOriginationPosting(tx, deps, s.companyId, AT));
    expect(n).toEqual([]);
    expect((await events()).filter((e) => e.source_id === d!.id))
      .toHaveLength(1);
  });
});
