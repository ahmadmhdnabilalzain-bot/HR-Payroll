import { randomUUID } from "node:crypto";
import {
  FINANCE_DEFAULTS,
  JournalReadList,
  PostingExceptionList,
  type FinanceSettings,
} from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { insertJournal } from "../src/ledger/journal-post";
import { applyFinanceSettings } from "../src/ledger/module";
import { companyKey, simple } from "./helpers/journal-world";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

const SETTINGS: FinanceSettings = { ...FINANCE_DEFAULTS.bank,
  entities: [{ code: "MAIN", name: "Main entity", nameAr: null,
    mode: "sub-ledger", fiscalYearStart: 1, vatTaxYearEnd: null,
    lockPolicy: "strict", glExportTarget: null,
    apportionmentMethod: null, extMap: {} }] };

const AT = "2026-03-01T08:00:00.000Z";

/**
 * A list never hides rows: a page says `truncated` and carries a
 * cursor; paging from the cursor yields every row once, newest first.
 */
describe("ledger list pages", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let entity: string;
  const get = (path: string) => call(ctx.app, s.owner.token, s.companyId,
    "GET", `${path}${path.includes("?") ? "&" : "?"}entityId=${entity}`);

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "pages");
    const me = { companyId: s.companyId, userId: s.owner.userId };
    await withTenant(ctx.deps.db, me, async (tx) => {
      await applyFinanceSettings(tx, { ...me, at: AT,
        newId: () => randomUUID() }, SETTINGS);
    });
    [{ id: entity }] = await ctx.deps.db.query<{ id: string }>(
      "SELECT id FROM ledger_entities WHERE company_id = $1",
      [s.companyId]) as [{ id: string }];
    const writer = { ...me, at: AT, newId: () => randomUUID(),
      key: companyKey(s.companyId) };
    // Five journals: three in March, two in April.
    const days = ["2026-03-10", "2026-03-11", "2026-03-12", "2026-04-02",
      "2026-04-03"];
    for (const [i, d] of days.entries()) {
      await withTenant(ctx.deps.db, me, (tx) => insertJournal(tx, writer,
        simple(entity, 10_000n + BigInt(i), { entryDate: d,
          postingDate: d, sourceId: `ev-${i}` })));
    }
    // Five exceptions; two share one instant, so the id breaks the tie.
    const stamps = ["2026-03-01T08:00:00.123456Z",
      "2026-03-01T08:00:00.123456Z", "2026-03-01T08:00:01.000001Z",
      "2026-03-01T08:00:02.000000Z", "2026-03-01T08:00:03.999999Z"];
    for (const [i, at] of stamps.entries()) {
      const ev = randomUUID();
      await ctx.deps.db.query(
        `INSERT INTO posting_events (id, company_id, entity_id,
           source_type, source_id, revision, event, entry_date,
           payload_enc, prepared_by, signed_off_by, created_at)
         VALUES ($1, $2, $3, 'pay-run', $4, 1, 'pay-run', '2026-01-31',
           'v1.k.sealed', $5, $6, $7)`,
        [ev, s.companyId, entity, randomUUID(), s.owner.userId,
          randomUUID(), AT]);
      await ctx.deps.db.query(
        `INSERT INTO posting_exceptions (id, company_id, entity_id,
           event_id, code, detail, created_at)
         VALUES ($1, $2, $3, $4, 'ACCOUNT_NOT_OPEN', $5, $6)`,
        [randomUUID(), s.companyId, entity, ev, `row ${i}`, at]);
    }
  });

  /** Every page of a list, following `next` until it is null. */
  async function allPages(path: string, limit: number) {
    const pages: { items: { id: string }[]; truncated: boolean;
      next: string | null }[] = [];
    let after: string | null = null;
    for (let n = 0; n < 20; n++) {
      const sep = path.includes("?") ? "&" : "?";
      const cursor = after === null ? ""
        : `&after=${encodeURIComponent(after)}`;
      const r = await get(`${path}${sep}limit=${limit}${cursor}`);
      expect(r.status, r.text).toBe(200);
      pages.push(r.body);
      after = r.body.next;
      if (after === null) break;
    }
    return pages;
  }

  it("journals: a page of 2 says more follows, never drops a row",
    async () => {
      const first = await get("/v1/ledger/journals?limit=2");
      expect(first.status, first.text).toBe(200);
      JournalReadList.parse(first.body);
      expect(first.body.items).toHaveLength(2);
      expect(first.body.truncated).toBe(true);
      expect(first.body.next).toMatch(/^[0-9]+$/);
    });

  it("journals: paging from the cursor yields all five once, newest first",
    async () => {
      const pages = await allPages("/v1/ledger/journals", 2);
      expect(pages.map((p) => p.items.length)).toEqual([2, 2, 1]);
      expect(pages.map((p) => p.truncated)).toEqual([true, true, false]);
      expect(pages[2]!.next).toBeNull();
      const ids = pages.flatMap((p) => p.items.map((j) => j.id));
      expect(new Set(ids).size).toBe(5);
      const nums = pages.flatMap((p) => p.items
        .map((j) => (j as unknown as { number: number }).number));
      expect(nums).toEqual([...nums].sort((a, b) => b - a));
    });

  it("journals: no limit asked, all five, not truncated", async () => {
    const r = await get("/v1/ledger/journals");
    expect(r.body.items).toHaveLength(5);
    expect(r.body.truncated).toBe(false);
    expect(r.body.next).toBeNull();
  });

  it("journals: a page exactly full is not truncated", async () => {
    const r = await get("/v1/ledger/journals?limit=5");
    expect(r.body.items).toHaveLength(5);
    expect(r.body.truncated).toBe(false);
  });

  it("journals: the period filter and the cursor work together",
    async () => {
      const pages = await allPages("/v1/ledger/journals?period=2026-03", 2);
      expect(pages.map((p) => p.items.length)).toEqual([2, 1]);
      expect(pages[0]!.truncated).toBe(true);
      expect(pages[1]!.truncated).toBe(false);
    });

  it("journals: a malformed cursor or limit is refused", async () => {
    for (const bad of ["after=abc", "after=1;DROP", "limit=0",
      "limit=201", "limit=x"]) {
      const r = await get(`/v1/ledger/journals?${bad}`);
      expect(r.status, bad).toBe(400);
      expect(r.body.error.code, bad).toBe("VALIDATION_FAILED");
    }
  });

  it("exceptions: paging by time and id yields all five once",
    async () => {
      const first = await get("/v1/ledger/posting/exceptions?limit=2");
      PostingExceptionList.parse(first.body);
      expect(first.body.truncated).toBe(true);
      expect(first.body.next).toMatch(/\.\d{6}Z\|[0-9a-f-]{36}$/);
      const pages = await allPages("/v1/ledger/posting/exceptions", 2);
      expect(pages.map((p) => p.items.length)).toEqual([2, 2, 1]);
      const rows = pages.flatMap((p) => p.items) as
        { id: string; detail: string }[];
      expect(new Set(rows.map((r) => r.id)).size).toBe(5);
      // Newest first: row 4 (08:00:03) down to the tied rows 0 and 1.
      expect(rows.map((r) => r.detail).slice(0, 3))
        .toEqual(["row 4", "row 3", "row 2"]);
    });

  it("exceptions: a malformed cursor is refused", async () => {
    const r = await get("/v1/ledger/posting/exceptions?after=nonsense");
    expect(r.status).toBe(400);
  });
});
