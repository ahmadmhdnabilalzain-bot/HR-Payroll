import { randomUUID } from "node:crypto";
import {
  BalanceSheet,
  CashView,
  CloseChecklist,
  DimensionReport,
  FINANCE_DEFAULTS,
  GeneralLedger,
  ProfitAndLoss,
  ReportDocument,
  TrialBalance,
  type FinanceGrant,
  type FinanceSettings,
} from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { applyFinanceSettings } from "../src/ledger/module";
import {
  addOwner,
  march,
  postRun,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

const SETTINGS: FinanceSettings = { ...FINANCE_DEFAULTS.bank,
  entities: [{ code: "MAIN", name: "Main entity", nameAr: null,
    mode: "sub-ledger", fiscalYearStart: 1, vatTaxYearEnd: null,
    lockPolicy: "strict", glExportTarget: null,
    apportionmentMethod: null, extMap: {} }] };
const AT = "2026-03-01T08:00:00.000Z";
const UNTIL = "to=2030-12-31";

/**
 * The report routes end to end: who may read, what a reader without
 * view-pay-cost is given, the file and document forms, and every
 * response against its contract schema.
 */
describe("ledger report routes", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let owner2: SeedUser;
  let entity: string;
  let gross: string;
  const as = (u: SeedUser, path: string) =>
    call(ctx.app, u.token, s.companyId, "GET", path);
  const q = (path: string, extra = "") =>
    `/v1/ledger/reports/${path}?entityId=${entity}&${UNTIL}${extra}`;
  const give = async (u: SeedUser, ...grants: FinanceGrant[]) => {
    for (const g of grants) {
      const id = randomUUID();
      await ctx.deps.db.query(
        `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
           grant_name, expires_at, proposed_by, proposed_at)
         VALUES ($1, $2, $3, $4, $5, '2030-01-01T00:00:00Z', $6, $7)`,
        [id, s.companyId, entity, u.userId, g, randomUUID(), AT]);
      await ctx.deps.db.query(
        `UPDATE finance_grants SET status = 'active', decided_by = $2,
           decided_at = $3, step_up_checked = true WHERE id = $1`,
        [id, randomUUID(), AT]);
    }
  };

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "reports");
    owner2 = await addOwner(ctx, s);
    await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: s.owner.userId }, (tx) => applyFinanceSettings(tx,
      { companyId: s.companyId, userId: s.owner.userId, at: AT,
        newId: () => randomUUID() }, SETTINGS));
    const [e] = await ctx.deps.db.query<{ id: string }>(
      "SELECT id FROM ledger_entities WHERE company_id = $1",
      [s.companyId]);
    entity = e!.id;
    await give(s.hr, "audit-read");
    await give(s.owner, "view-pay-cost");
    const pin = await call(ctx.app, s.owner.token, s.companyId, "POST",
      `/v1/ledger/posting-worker?entityId=${entity}`, {});
    expect(pin.status, pin.text).toBe(201);
    const run = await postRun(ctx, s.hr, s, "rep-1", march);
    expect(run.status, run.text).toBe(201);
    const ok = await call(ctx.app, owner2.token, s.companyId, "POST",
      `/v1/pay-runs/${run.body.id}/approve`);
    expect(ok.status, ok.text).toBe(200);
    const posted = await call(ctx.app, s.owner.token, s.companyId, "POST",
      `/v1/ledger/posting/run?entityId=${entity}`);
    expect(posted.body, posted.text).toMatchObject({ posted: 1 });
    const [j] = await ctx.deps.db.query<{ total_debit: bigint }>(
      "SELECT total_debit FROM journals WHERE company_id = $1",
      [s.companyId]);
    const t = j!.total_debit;
    gross = `${t / 100n}.${String(t % 100n).padStart(2, "0")}`;
  });

  it("a member with no finance grant, or the wrong entity, gets nothing",
    async () => {
      const paths = ["trial-balance", "general-ledger", "by-dimension",
        "profit-and-loss", "balance-sheet", "cash", "close-checklist",
        "trial-balance/document"];
      for (const path of paths) {
        const r = await as(s.employee, `/v1/ledger/reports/${path}`
          + `?entityId=${entity}&accountCode=5010&dimension=department`
          + "&period=2026-03");
        expect(r.status, path).toBe(403);
        expect(r.body.error.code, path).toBe("GRANT_REQUIRED");
      }
      const other = await as(s.hr, "/v1/ledger/reports/trial-balance"
        + `?entityId=${randomUUID()}`);
      expect(other.status).toBe(404);
    });

  it("a holder reads every report, each as its contract says", async () => {
    const get = async (path: string, extra = "") => {
      const r = await as(s.owner, q(path, extra));
      expect(r.status, `${path} ${r.text}`).toBe(200);
      return r.body;
    };
    const tb = TrialBalance.parse(await get("trial-balance"));
    expect(tb.totals).toMatchObject({ debit: gross, credit: gross,
      closing: "0.00" });
    expect(tb.balanced).toBe(true);
    expect(tb.snapshot.chainSeq).toBe(1);
    const gl = GeneralLedger.parse(await get("general-ledger",
      "&accountCode=5010"));
    expect(gl.lines.length).toBeGreaterThan(0);
    expect(gl.next).toBeNull();
    const pl = ProfitAndLoss.parse(await get("profit-and-loss"));
    expect(pl.expenses.total).toBe(gross);
    DimensionReport.parse(await get("by-dimension",
      "&dimension=department"));
    const bs = BalanceSheet.parse(await get("balance-sheet", ""));
    expect(bs.balanced).toBe(true);
    CashView.parse(await get("cash"));
    const close = CloseChecklist.parse(await get("close-checklist",
      "&period=2026-03"));
    expect(close.items.find((i) => i.id === "statement-lines")).toMatchObject({
      status: "unavailable", count: null });
    const bad = await as(s.owner, q("trial-balance", "&from=2031-01-01"));
    expect(bad.status).toBe(422);
    expect(bad.body.error.code).toBe("REPORT_RANGE");
    const none = await as(s.owner, q("general-ledger",
      "&accountCode=9999"));
    expect(none.body.error.code).toBe("ACCOUNT_NOT_FOUND");
  });

  it("a reader without view-pay-cost is given no pay figure", async () => {
    const texts: string[] = [];
    for (const [path, extra] of [["trial-balance", ""],
      ["general-ledger", "&accountCode=5010"],
      ["by-dimension", "&dimension=department"],
      ["profit-and-loss", ""], ["balance-sheet", ""], ["cash", ""],
      ["close-checklist", "&period=2026-03"]] as const) {
      const r = await as(s.hr, q(path, extra));
      expect(r.status, `${path} ${r.text}`).toBe(200);
      texts.push(r.text);
    }
    const all = texts.join("\n");
    expect(all).not.toContain(gross);
    expect(all).toContain('"accountCode":null');
    const tb = TrialBalance.parse(JSON.parse(texts[0]!));
    expect(tb.totals.closing).toBeNull();
    expect(tb.balanced).toBe(true);
  });

  it("the CSV form is a file with the same figures, and no minus sign "
    + "in front of an amount", async () => {
    const r = await as(s.owner, q("trial-balance", "&format=csv"));
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toContain("text/csv");
    expect(r.headers.get("content-disposition")).toContain(
      "ledger-trial-balance.csv");
    expect(r.text).toContain("Trial balance");
    expect(r.text).toContain(gross);
    expect(r.text).not.toMatch(/'-?\d+\.\d\d/);
    const hidden = await as(s.hr, q("trial-balance", "&format=csv"));
    expect(hidden.text).not.toContain(gross);
    const gl = await as(s.owner, q("general-ledger",
      "&accountCode=5010&format=csv"));
    expect(gl.text).toContain("General ledger");
  });

  it("the document form is the letterhead data for PDF and Excel",
    async () => {
      for (const [report, extra] of [["trial-balance", ""],
        ["general-ledger", "&accountCode=5010"],
        ["by-dimension", "&dimension=department"],
        ["profit-and-loss", ""], ["balance-sheet", ""], ["cash", ""],
        ["close-checklist", "&period=2026-03"]] as const) {
        const r = await as(s.owner, q(`${report}/document`, extra));
        expect(r.status, `${report} ${r.text}`).toBe(200);
        const d = ReportDocument.parse(r.body);
        expect(d.letterhead).toBe(true);
        expect(d.meta.map(([k]) => k)).toContain("Head hash");
        expect(r.text).not.toMatch(/"amount":"-/);
      }
      const need = await as(s.owner, q("general-ledger/document"));
      expect(need.status).toBe(400);
      expect(need.body.error.code).toBe("VALIDATION_FAILED");
    });
});
