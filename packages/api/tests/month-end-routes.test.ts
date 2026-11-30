import { randomUUID } from "node:crypto";
import {
  ACCRUAL_METHOD_LIST,
  BLOCKED_REASON_CODES,
  FINANCE_DEFAULTS,
  MONTH_END_ROUTES,
  RULE_EVENTS,
  RULE_TERMS,
  SCHEDULE_CLASS_LIST,
  SCHEDULE_KIND_LIST,
  type FinanceGrant,
  type FinanceSettings,
} from "@payroll/contract";
import {
  ACCRUAL_METHODS,
  MONTH_END_RULES,
  POSTING_EVENTS,
  POSTING_TERMS,
  SCHEDULE_CLASSES,
  SCHEDULE_KINDS,
} from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { applyFinanceSettings } from "../src/ledger/module";
import {
  addOwner,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, login, makeApp, PASSWORD } from "./helpers/test-app";

const SETTINGS: FinanceSettings = { ...FINANCE_DEFAULTS.bank,
  entities: [{ code: "MAIN", name: "Main entity", nameAr: null,
    mode: "sub-ledger", fiscalYearStart: 1, vatTaxYearEnd: null,
    lockPolicy: "strict", glExportTarget: null,
    apportionmentMethod: null, extMap: {} }] };

const AT = "2026-03-01T08:00:00.000Z";

/**
 * The month end over HTTP: the method (no default), the dry run, a
 * prepare by one person, a sign-off by another in a step-up session,
 * the booking, the masked reports, schedules and the refusals. The
 * money itself is tested in accrual*.test.ts on the services.
 */
describe("month-end routes", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let owner2: SeedUser;
  let entity: string;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const q = (p: string, more = "") => `${p}?entityId=${entity}${more}`;
  const give = async (u: SeedUser, ...grants: FinanceGrant[]) => {
    for (const g of grants) {
      const id = randomUUID();
      await ctx.deps.db.query(
        `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
           grant_name, expires_at, proposed_by, proposed_at)
         VALUES ($1, $2, $3, $4, $5, '2027-12-01T00:00:00Z', $6, $7)`,
        [id, s.companyId, entity, u.userId, g, randomUUID(), AT]);
      await ctx.deps.db.query(
        `UPDATE finance_grants SET status = 'active', decided_by = $2,
           decided_at = $3, step_up_checked = true WHERE id = $1`,
        [id, randomUUID(), AT]);
    }
  };
  const plain = async (u: SeedUser) => ({ ...u, token: (await login(
    ctx.app, u.email, PASSWORD)).body.token as string });
  const prepare = (over: Record<string, unknown> = {}) =>
    as(s.hr, "POST", "/v1/ledger/month-end/runs", { entityId: entity,
      period: "2026-02", ...over });
  let runId = "";
  let hash = "";

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "monthend");
    owner2 = await addOwner(ctx, s);
    await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: s.owner.userId }, (tx) => applyFinanceSettings(tx,
      { companyId: s.companyId, userId: s.owner.userId, at: AT,
        newId: () => randomUUID() }, SETTINGS));
    const [e] = await ctx.deps.db.query<{ id: string }>(
      "SELECT id FROM ledger_entities WHERE company_id = $1",
      [s.companyId]);
    entity = e!.id;
    await give(s.hr, "prepare");
    await give(s.manager, "audit-read");
    await give(s.owner, "manage-rules", "close-period", "view-pay-cost");
    await give(owner2, "approve", "post", "manage-rules", "close-period",
      "view-pay-cost");
  });

  it("the contract lists are the engine's lists", () => {
    expect([...ACCRUAL_METHOD_LIST]).toEqual([...ACCRUAL_METHODS]);
    expect([...RULE_TERMS].sort()).toEqual([...POSTING_TERMS].sort());
    expect([...RULE_EVENTS].sort()).toEqual(POSTING_EVENTS.filter((e) =>
      e !== "pay-run-correction" && e !== "expense-claim-void").sort());
    expect([...SCHEDULE_CLASS_LIST]).toEqual([...SCHEDULE_CLASSES]);
    expect([...SCHEDULE_KIND_LIST]).toEqual([...SCHEDULE_KINDS]);
    for (const r of MONTH_END_ROUTES) {
      expect(r.id.startsWith("ledger"), r.id).toBe(false);
      expect(r.path.startsWith("/v1/ledger/"), r.id).toBe(true);
    }
  });

  it("a member with no finance grant reads and writes nothing",
    async () => {
      for (const path of [q("/v1/ledger/accrual-method"),
        q("/v1/ledger/month-end/runs"), q("/v1/ledger/provisions/tie-out"),
        q("/v1/ledger/provisions/roll-forward"),
        q("/v1/ledger/expense-schedules"),
        q("/v1/ledger/month-end/dry-run", "&period=2026-02")]) {
        const r = await as(s.employee, "GET", path);
        expect(r.status, path).toBe(403);
        expect(r.body.error.code).toBe("GRANT_REQUIRED");
      }
      const w = await as(s.employee, "POST", "/v1/ledger/month-end/runs",
        { entityId: entity, period: "2026-02" });
      expect(w.body.error.code).toBe("GRANT_REQUIRED");
    });

  it("another company's entity is not found", async () => {
    const r = await as(s.hr, "GET", `/v1/ledger/accrual-method?entityId=${
      randomUUID()}`);
    expect(r.status).toBe(404);
  });

  it("with no accrual method the month end is blocked, with the reason",
    async () => {
      const m = await as(s.hr, "GET", q("/v1/ledger/accrual-method"));
      expect(m.body).toEqual({ entityId: entity, method: null });
      const dry = await as(s.hr, "GET", q("/v1/ledger/month-end/dry-run",
        "&period=2026-02"));
      expect(dry.status, dry.text).toBe(200);
      expect(dry.body.blocked.length).toBeGreaterThan(0);
      // Stable codes, never prose: a code, the item and a detail.
      expect(dry.body.blocked).toContainEqual({
        code: "ACCRUAL_METHOD_NOT_SET", item: "provision", detail: null });
      for (const b of dry.body.blocked) {
        expect(BLOCKED_REASON_CODES).toContain(b.code);
      }
      const p = await prepare();
      expect(p.status).toBe(422);
      expect(p.body.error.code).toBe("MONTH_END_BLOCKED");
    });

  it("setting the method needs a step-up session and close-period",
    async () => {
      const body = { entityId: entity, method: "statutory-entitlement" };
      const noMfa = await as(await plain(s.owner), "POST",
        "/v1/ledger/accrual-method", body);
      expect(noMfa.body.error.code).toBe("MFA_REQUIRED");
      const noGrant = await as(s.hr, "POST", "/v1/ledger/accrual-method",
        body);
      expect(noGrant.status).toBe(403);
      const bad = await as(s.owner, "POST", "/v1/ledger/accrual-method",
        { ...body, method: "guess" });
      expect(bad.status).toBe(400);
      const ok = await as(s.owner, "POST", "/v1/ledger/accrual-method",
        body);
      expect(ok.status, ok.text).toBe(201);
      expect((await as(s.hr, "GET", q("/v1/ledger/accrual-method"))).body)
        .toEqual({ entityId: entity, method: "statutory-entitlement" });
    });

  it("the rules and the posting worker go live by two people",
    async () => {
      expect((await as(s.owner, "POST", q("/v1/ledger/posting-worker"),
        {})).status).toBe(201);
      for (const r of MONTH_END_RULES) {
        const p = await as(s.owner, "POST", "/v1/ledger/rules", {
          entityId: entity, ruleId: r.id, event: r.event,
          series: r.series, effectiveFrom: "2026-01-01", lines: r.lines });
        expect(p.status, p.text).toBe(204);
        const [v] = await ctx.deps.db.query<{ v: number }>(
          `SELECT max(version) AS v FROM posting_rule_versions
           WHERE company_id = $1 AND rule_id = $2`, [s.companyId, r.id]);
        const ok = await as(owner2, "POST",
          `/v1/ledger/rules/${r.id}/${v!.v}/sign-off?entityId=${entity}`);
        expect(ok.status, ok.text).toBe(204);
      }
    });

  it("a dry run is a reader's, and amounts follow view-pay-cost",
    async () => {
      const see = await as(s.owner, "GET", q("/v1/ledger/month-end/dry-run",
        "&period=2026-02"));
      expect(see.status, see.text).toBe(200);
      expect(see.body).toMatchObject({ masked: false, blocked: [] });
      expect(see.body.closing.gratuity).toMatch(/^\d+\.\d{2}$/);
      const hid = await as(s.manager, "GET", q(
        "/v1/ledger/month-end/dry-run", "&period=2026-02"));
      expect(hid.status, hid.text).toBe(200);
      expect(hid.body).toMatchObject({ masked: true, opening: null,
        closing: null });
      for (const i of hid.body.items) {
        expect(i.total).toBeNull();
        for (const l of i.lines) {
          expect([l.debit, l.credit]).toEqual([null, null]);
        }
      }
      expect(hid.text).not.toContain(see.body.closing.gratuity);
    });

  it("prepare keeps the dry run; a second prepare for the month is " +
    "refused", async () => {
    const p = await prepare();
    expect(p.status, p.text).toBe(201);
    runId = p.body.id;
    hash = p.body.view.hash;
    expect(p.body.view.masked).toBe(true);
    expect((await prepare()).body.error.code).toBe("MONTH_END_EXISTS");
    const g = await as(s.owner, "GET", `/v1/ledger/month-end/runs/${runId}`);
    expect(g.body).toMatchObject({ status: "prepared", planHash: hash,
      statusWord: "Waiting for sign-off", masked: false });
    const hidden = await as(s.manager, "GET",
      `/v1/ledger/month-end/runs/${runId}`);
    expect(hidden.body).toMatchObject({ masked: true, closing: null,
      opening: null, adjustment: null });
    const list = await as(s.manager, "GET", q("/v1/ledger/month-end/runs"));
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0].closing).toBeNull();
  });

  it("a month end is signed off by someone else, in a step-up session, "
    + "on the hash that was prepared", async () => {
    const path = `/v1/ledger/month-end/runs/${runId}/sign-off`;
    const noMfa = await as(await plain(owner2), "POST", path,
      { planHash: hash });
    expect(noMfa.body.error.code).toBe("MFA_REQUIRED");
    await give(s.owner, "approve");
    const self = await as(s.hr, "POST", path, { planHash: hash });
    expect(self.status).toBe(403);
    const maker = await as(s.owner, "POST", path, { planHash: hash });
    expect(maker.status, maker.text).toBe(200);
    expect(maker.body.status).toBe("signed-off");
  });

  it("the preparer cannot sign off their own month end", async () => {
    await give(s.hr, "approve");
    const p = await as(s.hr, "POST", "/v1/ledger/month-end/runs", {
      entityId: entity, period: "2026-01" });
    expect(p.status, p.text).toBe(201);
    const path = `/v1/ledger/month-end/runs/${p.body.id}/sign-off`;
    const own = await as(s.hr, "POST", path,
      { planHash: p.body.view.hash });
    expect(own.status).toBe(403);
    const stale = await as(owner2, "POST", path,
      { planHash: "0".repeat(64) });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe("DRY_RUN_STALE");
    const gone = await as(owner2, "POST",
      `/v1/ledger/month-end/runs/${p.body.id}/decline`);
    expect(gone.status, gone.text).toBe(200);
    expect(gone.body.status).toBe("declined");
    const twice = await as(owner2, "POST",
      `/v1/ledger/month-end/runs/${p.body.id}/decline`);
    expect(twice.body.error.code).toBe("MONTH_END_NOT_WAITING");
  });

  it("booking needs a poster in a step-up session and posts once",
    async () => {
      const path = `/v1/ledger/month-end/runs/${runId}/book`;
      expect((await as(await plain(owner2), "POST", path)).body.error.code)
        .toBe("MFA_REQUIRED");
      expect((await as(s.hr, "POST", path)).status).toBe(403);
      const ok = await as(owner2, "POST", path);
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body).toMatchObject({ id: runId, status: "booked" });
      expect(ok.body.posted).toBeGreaterThan(0);
      const again = await as(owner2, "POST", path);
      expect(again.body).toEqual({ id: runId, status: "booked",
        reversed: 0, posted: 0 });
      const g = await as(owner2, "GET", `/v1/ledger/month-end/runs/${runId}`);
      expect(g.body.status).toBe("booked");
    });

  it("the tie-out and roll-forward close, and hide pay from a reader",
    async () => {
      const tie = await as(owner2, "GET", q("/v1/ledger/provisions/tie-out"));
      expect(tie.status, tie.text).toBe(200);
      expect(tie.body.masked).toBe(false);
      expect(tie.body.rows.map((r: { account: string }) => r.account))
        .toEqual(["2210", "2220"]);
      for (const r of tie.body.rows) expect(r.difference).toBe("0.00");
      const roll = await as(owner2, "GET",
        q("/v1/ledger/provisions/roll-forward"));
      expect(roll.body.masked).toBe(false);
      expect(roll.body.rows).toHaveLength(1);
      const g = roll.body.rows[0].gratuity;
      expect(g.closing).toBe(tie.body.rows[0].books);
      const hidden = await as(s.manager, "GET",
        q("/v1/ledger/provisions/tie-out"));
      expect(hidden.body).toEqual({ entityId: entity, masked: true,
        rows: [] });
      const hid2 = await as(s.manager, "GET",
        q("/v1/ledger/provisions/roll-forward"));
      expect(hid2.body).toEqual({ entityId: entity, masked: true,
        rows: [] });
    });

  it("expense schedules: prepared by one, signed off by another",
    async () => {
      const body = { entityId: entity, kind: "prepaid", klass: "software",
        amount: "12000.00", startPeriod: "2026-03", months: 12,
        description: "Annual licence" };
      const bad = await as(s.hr, "POST", "/v1/ledger/expense-schedules",
        { ...body, amount: "0.00" });
      expect(bad.status).toBe(422);
      expect(bad.body.error.code).toBe("SCHEDULE_SHAPE");
      const mk = await as(s.hr, "POST", "/v1/ledger/expense-schedules",
        body);
      expect(mk.status, mk.text).toBe(201);
      expect(mk.body).toMatchObject({ status: "prepared",
        amount: "12000.00", statusWord: "Waiting for sign-off" });
      const path = `/v1/ledger/expense-schedules/${mk.body.id}/decision`;
      const own = await as(s.hr, "POST", path, { decision: "sign-off" });
      expect(own.status).toBe(403);
      const ok = await as(owner2, "POST", path, { decision: "sign-off" });
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body.status).toBe("active");
      const again = await as(owner2, "POST", path,
        { decision: "decline" });
      expect(again.body.error.code).toBe("SCHEDULE_NOT_WAITING");
      const list = await as(s.manager, "GET",
        q("/v1/ledger/expense-schedules"));
      expect(list.body.items).toHaveLength(1);
      const none = await as(owner2, "GET", `/v1/ledger/month-end/runs/${
        randomUUID()}`);
      expect(none.status).toBe(404);
    });

  it("with two active entities the month end refuses, never accrues "
    + "everyone twice", async () => {
    await ctx.deps.db.query(
      `INSERT INTO ledger_entities (id, company_id, code, name, mode,
         fiscal_year_start_month, created_by, created_at, active)
       SELECT $2, company_id, 'SECOND', 'Second', mode,
         fiscal_year_start_month, created_by, created_at, true
       FROM ledger_entities WHERE id = $1`, [entity, randomUUID()]);
    const r = await as(s.owner, "GET", q("/v1/ledger/month-end/dry-run",
      "&period=2026-02"));
    expect(r.status, r.text).toBe(422);
    expect(r.body.error.code).toBe("MONTH_END_ENTITY_SCOPE");
  });
});
