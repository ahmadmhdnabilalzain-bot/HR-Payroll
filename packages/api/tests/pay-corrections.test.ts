import { RECOVERY_NOTE } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import {
  A_MARCH_BASIC,
  ackAndApprove,
  seedTwoMonths,
} from "./helpers/seed-owner";
import {
  addOwner,
  postRun,
  SENTINELS,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, login, makeApp, PASSWORD } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

describe("pay run corrections", () => {
  let ctx: Ctx;
  let s: Seeded;
  let o2: SeedUser;
  let mar: string;
  let n = 0;
  const as = (u: SeedUser, method: string, path: string, body?: unknown,
    h: Record<string, string> = {}) => call(ctx.app, u.token, s.companyId,
    method, path, body, h);
  const create = (u: SeedUser, basic: string, key = `k${n++}`,
    reason = "Basic was entered wrong") => as(u, "POST",
    `/v1/pay-runs/${mar}/corrections`, { category: "data-entry", reason,
      entries: [{ employeeId: s.emp.report, componentOverrides: [
        { code: "basic", amount: basic },
        { code: "housing", amount: "1500.00" }] }] },
    { "idempotency-key": key });
  const decide = (u: SeedUser, approvalId: string) => as(u, "POST",
    `/v1/approvals/${approvalId}/approve`, { stepOrder: 1 });
  const marSlips = async () => (await as(s.employee, "GET",
    "/v1/me/payslips")).body.items.filter((p: any) =>
    p.period.month === 3);

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "corr");
    o2 = await addOwner(ctx, s);
    mar = (await seedTwoMonths(ctx, s)).marRunId;
    const ok = await ackAndApprove(ctx.app, s.owner, s.companyId, mar);
    expect(ok.status, ok.text).toBe(200);
  });

  it("no_change_refused", async () => {
    const r = await create(s.hr, A_MARCH_BASIC);
    expect([r.status, r.body.error.code]).toEqual([422,
      "CORRECTION_NO_CHANGE"]);
    expect(r.body.error.detail.employeeIds).toEqual([s.emp.report]);
  });

  it("chain_locked", async () => {
    const r = await as(s.owner, "PUT",
      "/v1/approval-chains/pay-run-correction", { expectedVersion: 0,
        tiers: [{ approver: { kind: "role", role: "hr" },
          minTotal: "0.00" }], overLimitApprover: "owner" });
    expect([r.status, r.body.error.code]).toEqual([422, "CHAIN_LOCKED"]);
  });

  it("correction_flow_owner_approves", async () => {
    const before = await marSlips();
    const r = await create(s.hr, "2622.22", "flow-1");
    expect(r.status, r.text).toBe(201);
    expect(r.body.status).toBe("pending");
    expect(r.body.rows.length).toBe(1);
    expect(r.body.totals.grossDelta).toBe("200.00");
    const again = await create(s.hr, "2622.22", "flow-1");
    expect(again.status).toBe(200);
    expect(again.body.id).toBe(r.body.id);
    const other = await create(s.hr, "2700.00", "flow-1");
    expect(other.body.error.code).toBe("IDEMPOTENCY_KEY_REUSED");
    expect((await create(s.hr, "2700.00")).body.error.code)
      .toBe("CORRECTION_OPEN");
    const ap = await as(s.hr, "POST",
      `/v1/pay-runs/${r.body.correctionRunId}/approve`);
    expect(ap.status).toBe(403);
    const own = await as(s.owner, "POST",
      `/v1/pay-runs/${r.body.correctionRunId}/approve`);
    expect(own.body.error.code).toBe("RUN_IS_CORRECTION");
    const plain = await login(ctx.app, o2.email, PASSWORD);
    const noMfa = await call(ctx.app, plain.body.token, s.companyId, "POST",
      `/v1/approvals/${r.body.approval.id}/approve`, { stepOrder: 1 });
    expect(noMfa.body.error.code).toBe("MFA_REQUIRED");
    const inbox = await as(o2, "GET", "/v1/approvals/inbox");
    expect(inbox.body.items.some((t: any) =>
      t.subjectType === "pay-run-correction")).toBe(true);
    const d = await decide(o2, r.body.approval.id);
    expect(d.status, d.text).toBe(200);
    const done = await as(s.hr, "GET",
      `/v1/pay-run-corrections/${r.body.id}`);
    expect(done.body.status).toBe("approved");
    const slips = await marSlips();
    expect(slips.length).toBe(before.length + 1);
    const old = slips.find((p: any) => p.id === before[0].id);
    expect(old.status).toBe("superseded");
    const fresh = slips.find((p: any) => p.id !== before[0].id);
    expect(old.supersededBy).toBe(fresh.id);
    expect(fresh.correctionOf).toBe(old.id);
    const v = (u: string) => call(ctx.app, null, null, "POST",
      "/v1/verify/payslip", { token: u.split("#")[1] });
    expect((await v(before[0].verificationUrl)).body.status)
      .toBe("superseded");
    expect((await v(fresh.verificationUrl)).body.status).toBe("genuine");
    // Downloading the replaced payslip's PDF never revives its seal.
    const pdf = await as(s.employee, "GET",
      `/v1/payslips/${before[0].id}/pdf`);
    expect(pdf.status).toBe(200);
    expect((await v(before[0].verificationUrl)).body.status)
      .toBe("superseded");
    expect(old.verificationUrl).toBe(before[0].verificationUrl);
    const rows = await ctx.deps.db.query<{ token: string }>(
      "SELECT token FROM payslip_seals");
    const clear = before[0].verificationUrl.split("#")[1];
    expect(rows.some((r) => r.token === clear)).toBe(false);
  });

  it("delta_csv", async () => {
    const list = await as(s.hr, "GET",
      `/v1/pay-run-corrections?payRunId=${mar}`);
    const id = list.body.items[0].id;
    const csv = await as(s.hr, "GET", `/v1/pay-run-corrections/${id}/delta`);
    expect(csv.status, csv.text).toBe(200);
    expect(csv.headers.get("content-type")).toMatch(/^text\/csv/);
    expect(csv.text).toContain("E-2,Person 2,basic,2422.22,2622.22,200.00");
    const plain = await login(ctx.app, s.hr.email, PASSWORD);
    const no = await call(ctx.app, plain.body.token, s.companyId, "GET",
      `/v1/pay-run-corrections/${id}/delta`);
    expect(no.status).toBe(403);
  });

  it("second_correction_diffs_current_payslip", async () => {
    const r = await create(s.hr, "2722.22");
    expect(r.status, r.text).toBe(201);
    expect(r.body.rows[0].before.gross).toBe("4122.22");
    expect(r.body.rows[0].lines).toEqual([{ code: "basic",
      before: "2622.22", after: "2722.22", delta: "100.00" }]);
    await decide(o2, r.body.approval.id);
    const current = (await marSlips()).filter((p: any) =>
      p.status === "current");
    expect(current.length).toBe(1);
  });

  it("negative_delta_flagged_not_deducted", async () => {
    const r = await create(s.hr, "2000.00");
    expect(r.status, r.text).toBe(201);
    expect(r.body.totals.netDelta).toBe("-722.22");
    expect(r.body.totals.overpaymentCount).toBe(1);
    expect(r.body.recoveryNote).toBe(RECOVERY_NOTE);
    const slips = await as(s.hr, "GET",
      `/v1/pay-runs/${r.body.correctionRunId}/payslips`);
    expect(slips.body.items[0].lines.map((l: any) => l.code))
      .toEqual(["basic", "housing"]);
    const c = await as(s.hr, "POST",
      `/v1/pay-run-corrections/${r.body.id}/cancel`);
    expect(c.body.status).toBe("cancelled");
    const again = await as(s.hr, "POST",
      `/v1/pay-run-corrections/${r.body.id}/cancel`);
    expect(again.body.error.code).toBe("CORRECTION_NOT_PENDING");
  });

  it("creator_cannot_approve", async () => {
    const r = await create(s.owner, "2800.00");
    expect(r.status, r.text).toBe(201);
    const d = await decide(s.owner, r.body.approval.id);
    expect(d.body.error.code).toBe("SOD_VIOLATION");
    await as(s.hr, "POST", `/v1/pay-run-corrections/${r.body.id}/cancel`);
  });

  it("regular_period_still_unique", async () => {
    const r = await postRun(ctx, s.hr, s, "mar-again",
      { period: { year: 2026, month: 3 }, entries: [] });
    expect(r.body.error.code).toBe("RUN_EXISTS_FOR_PERIOD");
  });

  it("correction_audit_has_no_reason", async () => {
    const a = await as(s.owner, "GET", "/v1/audit-events?limit=200");
    const ev = a.body.items.filter((e: any) =>
      e.action.startsWith("correction."));
    expect(ev.length).toBeGreaterThan(2);
    const text = JSON.stringify(ev);
    expect(text).not.toContain("Basic was entered wrong");
    expect(text).not.toContain("2622.22");
    expect(text).not.toContain(SENTINELS.report.salary);
  });
});

describe("a company with one owner", () => {
  it("creator_cannot_approve: no other owner gives 422", async () => {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "corr1");
    const { marRunId } = await seedTwoMonths(ctx, s);
    await ackAndApprove(ctx.app, s.owner, s.companyId, marRunId);
    const r = await call(ctx.app, s.owner.token, s.companyId, "POST",
      `/v1/pay-runs/${marRunId}/corrections`, { category: "other",
        reason: "Owner fixes a figure", entries: [{
          employeeId: s.emp.report, componentOverrides: [
            { code: "basic", amount: "3000.00" },
            { code: "housing", amount: "1500.00" }] }] },
      { "idempotency-key": "solo" });
    expect([r.status, r.body.error.code]).toEqual([422,
      "NO_ELIGIBLE_APPROVER"]);
  });
});
