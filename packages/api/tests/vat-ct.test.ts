import { CT_NOTE, routeById, TAX_NOT_ADVICE } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { withTenant } from "../src/db/tenant";
import { asUser } from "./helpers/seed-vat";
import { makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const BASE = "/v1/corporate-tax/worksheets";

const inputs = (over: Record<string, unknown> = {}) => ({
  accountingProfit: "475000.00", adjustments: [],
  revenue: "2500000.00", sbr: { elected: false,
    revenueWithinThresholdInPriorPeriods: null,
    qualifyingFreeZoneOrMneMember: null },
  sbrLastPeriodEndOverride: null, ...over });

const ELECTED = { elected: true, revenueWithinThresholdInPriorPeriods: true,
  qualifyingFreeZoneOrMneMember: false };

describe("corporate tax worksheet", () => {
  let ctx: Ctx;
  let s: Seeded;
  const hr = () => asUser(ctx, s, s.hr);
  const create = async (start: string, end: string) => hr()("POST", BASE,
    { periodStart: start, periodEnd: end });
  const put = (id: string, body: unknown, v: number) =>
    hr()("PUT", `${BASE}/${id}`, { inputs: body, expectedVersion: v });
  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-11-26T08:00:00.000Z" });
    s = await seedCompany(ctx, "ct");
  });

  it("worksheet_compute", async () => {
    const c = await create("2026-01-01", "2026-12-31");
    expect(c.status, c.text).toBe(201);
    expect(c.body).toMatchObject({ version: 0, status: "draft",
      inputs: null, result: null, note: CT_NOTE,
      disclaimer: TAX_NOT_ADVICE });
    const r = await put(c.body.id, inputs(), 0);
    expect(r.status, r.text).toBe(200);
    expect(r.body.version).toBe(1);
    expect(r.body.result).toMatchObject({ taxableIncome: "475000.00",
      taxBeforeRelief: "9000.00", taxAfterRelief: "9000.00",
      sbrStatus: "not-elected", dueDate: "2027-09-30" });
    const main = r.body.result.rules.find((x: { key: string }) =>
      x.key === "mainRateBps");
    expect(main).toMatchObject({ status: "secondary", overridden: false });
    const dup = await create("2026-01-01", "2026-12-31");
    expect(dup.body.error.code).toBe("CT_PERIOD_TAKEN");
    const stale = await put(c.body.id, inputs(), 0);
    expect(stale.body.error.code).toBe("CT_VERSION_CONFLICT");
  });

  it("sbr_not_assessed_by_default (Review Focus 5)", async () => {
    const c = await create("2027-01-01", "2027-12-31");
    const r = await put(c.body.id, inputs({ sbr: ELECTED }), 0);
    expect(r.status, r.text).toBe(200);
    expect(r.body.result.sbrStatus).toBe("not-assessed");
    expect(r.body.result.taxAfterRelief).toBeNull();
    const unsourced = r.body.result.rules.find((x: { key: string }) =>
      x.key === "sbrLastPeriodEnd");
    expect(unsourced).toMatchObject({ value: null, status: "unsourced" });
  });

  it("sbr_override_marked", async () => {
    const c = await create("2028-01-01", "2028-12-31");
    const r = await put(c.body.id, inputs({ sbr: ELECTED,
      sbrLastPeriodEndOverride: "2029-12-31" }), 0);
    expect(r.body.result).toMatchObject({ sbrStatus: "conditions-met",
      taxAfterRelief: "0.00" });
    expect(r.body.result.rules.some((x: { overridden: boolean }) =>
      x.overridden)).toBe(true);
  });

  it("negative_profit_allowed", async () => {
    const c = await create("2029-01-01", "2029-12-31");
    const r = await put(c.body.id, inputs({ accountingProfit: "-1000.00" }),
      0);
    expect(r.body.result).toMatchObject({ periodLoss: "1000.00",
      taxableIncome: "0.00" });
  });

  it("inputs_encrypted", async () => {
    const rows = await ctx.deps.db.query("SELECT * FROM ct_worksheets " +
      "WHERE company_id = $1", [s.companyId]);
    expect(rows.length).toBeGreaterThan(0);
    const text = JSON.stringify(rows, (_k, v) =>
      typeof v === "bigint" ? String(v) : v);
    expect(text).not.toContain("475000");
    expect(text).not.toContain("2500000");
  });

  it("period_2025_refused", async () => {
    const r = await create("2025-01-01", "2025-12-31");
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("CT_PERIOD_INVALID");
    const bad = await create("2026-06-01", "2026-03-31");
    expect(bad.body.error.code).toBe("CT_PERIOD_INVALID");
  });

  it("final_locks", async () => {
    const c = await create("2030-01-01", "2030-12-31");
    const empty = await asUser(ctx, s, s.owner)("POST",
      `${BASE}/${c.body.id}/finalise`);
    expect(empty.body.error.code).toBe("CT_NO_INPUTS");
    await put(c.body.id, inputs(), 0);
    const h = await hr()("POST", `${BASE}/${c.body.id}/finalise`);
    expect(h.body.error.code).toBe("FORBIDDEN");
    const f = await asUser(ctx, s, s.owner)("POST",
      `${BASE}/${c.body.id}/finalise`);
    expect(f.status, f.text).toBe(200);
    expect(f.body.status).toBe("final");
    const later = await put(c.body.id, inputs(), 1);
    expect(later.body.error.code).toBe("CT_FINAL");
    const list = await hr()("GET", BASE);
    expect(list.body.items.length).toBeGreaterThan(4);
  });

  it("a final worksheet keeps its stored result; its row is fixed (I5)",
    async () => {
      const c = await create("2031-01-01", "2031-12-31");
      await put(c.body.id, inputs(), 0);
      const f = await asUser(ctx, s, s.owner)("POST",
        `${BASE}/${c.body.id}/finalise`);
      // Sealed like the inputs (Ruling 14): the finalised row shows no
      // figure in clear (re-review N1).
      const rows = await ctx.deps.db.query(
        "SELECT * FROM ct_worksheets WHERE id = $1", [c.body.id]);
      const text = JSON.stringify(rows, (_k, v) =>
        typeof v === "bigint" ? String(v) : v);
      expect(f.body.result.taxableIncome).toBe("475000.00");
      for (const x of ["475000", "2500000", "9000"]) {
        expect(text, x).not.toContain(x);
      }
      const g = await hr()("GET", `${BASE}/${c.body.id}`);
      expect(g.body.result).toEqual(f.body.result);
      const upd = withTenant(ctx.deps.db, { companyId: s.companyId,
        userId: null }, (tx) => tx.query(
        "UPDATE ct_worksheets SET version = 9 WHERE id = $1", [c.body.id]));
      await expect(upd).rejects.toThrow(/final/);
    });

  it("worksheet periods may not overlap (M11)", async () => {
    const r = await create("2032-06-01", "2033-05-31");
    expect(r.status, r.text).toBe(201);
    const o = await create("2033-01-01", "2033-12-31");
    expect(o.status).toBe(409);
    expect(o.body.error.code).toBe("CT_PERIOD_OVERLAP");
  });

  it("ct_audit_no_profit", async () => {
    const r = await asUser(ctx, s, s.owner)("GET",
      "/v1/audit-events?limit=100");
    const ev = r.body.items.filter((e: { action: string }) =>
      e.action.startsWith("ct.worksheet"));
    expect(ev.length).toBeGreaterThan(3);
    const upd = ev.find((e: { action: string }) =>
      e.action === "ct.worksheet.updated");
    expect(Object.keys(upd.data).sort()).toEqual(["changed", "version"]);
    const text = JSON.stringify(ev);
    for (const x of ["475000", "2500000", "9000.00"]) {
      expect(text).not.toContain(x);
    }
  });

  it("ct_roles", async () => {
    for (const u of [s.manager, s.employee]) {
      for (const id of ["listCtWorksheets", "createCtWorksheet",
        "getCtWorksheet", "updateCtWorksheet", "finaliseCtWorksheet"]) {
        const d = routeById(id);
        const r = await asUser(ctx, s, u)(d.method, d.path.replace("{id}",
          "00000000-0000-4000-8000-0000000000ff"),
        d.method === "GET" ? undefined : {});
        expect(r.status, id).toBe(403);
      }
    }
  });
});
