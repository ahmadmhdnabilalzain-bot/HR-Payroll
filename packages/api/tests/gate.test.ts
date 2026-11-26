import { beforeAll, describe, expect, it } from "vitest";
import {
  EXPENSE_START,
  meal,
  setupExpenses,
  submitted,
} from "./helpers/expense-fixtures";
import {
  salaryOf,
  SENTINELS,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { ackAll, seedTwoMonths } from "./helpers/seed-owner";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

async function world(name: string, start?: string) {
  const ctx = await makeApp(start === undefined ? {} : { start });
  const s = await seedCompany(ctx, name);
  return { ctx, s };
}

function helpers(ctx: Ctx, s: Seeded) {
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const gate = (runId: string) => as(s.hr, "GET",
    `/v1/pay-runs/${runId}/gate`);
  const ack = (runId: string, fingerprint: string, note = "checked") =>
    as(s.hr, "POST", `/v1/pay-runs/${runId}/gate/acknowledgements`,
      { fingerprint, note });
  return { as, gate, ack };
}

const ALL_SENTINELS = Object.values(SENTINELS).flatMap((v) =>
  [v.salary, v.fils, v.gross, v.iban, v.labour, v.eid]);

describe("pre-pay gate (March over February)", () => {
  let ctx: Ctx;
  let s: Seeded;
  let mar: string;
  let h: ReturnType<typeof helpers>;
  beforeAll(async () => {
    ({ ctx, s } = await world("gate"));
    mar = (await seedTwoMonths(ctx, s)).marRunId;
    h = helpers(ctx, s);
  });

  it("gate_report_for_march", async () => {
    const r = await h.gate(mar);
    expect(r.status, r.text).toBe(200);
    const of = (id: string) => r.body.findings.find((f: any) =>
      f.employeeIds.includes(id) && f.code.startsWith("VARIANCE"));
    expect(of(s.emp.report).code).toBe("VARIANCE_EXPLAINED");
    expect(of(s.emp.report).causes).toEqual(["SALARY_CHANGED"]);
    expect(of(s.emp.report2).causes).toEqual(["ONE_OFF"]);
    expect(of(s.emp.manager)).toBeUndefined();
    expect(ALL_SENTINELS.filter((x) => r.text.includes(x))).toEqual([]);
  });

  it("gate_contract_mismatch_from_record", async () => {
    const before = await h.gate(mar);
    expect(before.body.checksNotRun).toContain(`contract:${s.emp.report}`);
    expect(before.body.findings.some((f: any) =>
      f.code === "CONTRACT_FIGURE_MISSING")).toBe(true);
    const put = await h.as(s.hr, "POST",
      `/v1/employees/${s.emp.report}/contract-salaries`, { basic: "2000.00",
        total: "3722.22", effectiveFrom: "2026-01-01",
        source: "mohre-contract", note: "from MOHRE copy" });
    expect(put.status, put.text).toBe(201);
    expect(put.text).not.toContain("MOHRE copy");
    const after = await h.gate(mar);
    const m = after.body.findings.filter((f: any) =>
      f.code === "CONTRACT_MISMATCH");
    expect(m.map((f: any) => [f.employeeIds, f.detail.fields])).toEqual(
      [[[s.emp.report], "basic,total"]]);
    expect(after.body.checksNotRun).not.toContain(
      `contract:${s.emp.report}`);
    const list = await h.as(s.owner, "GET",
      `/v1/employees/${s.emp.report}/contract-salaries`);
    expect(list.body.items.map((x: any) => x.basic)).toEqual(["2000.00"]);
  });

  it("gate_ack_audit_has_no_note", async () => {
    const g = await h.gate(mar);
    const f = g.body.findings.find((x: any) => x.severity === "review");
    const r = await h.ack(mar, f.fingerprint, "secret-note-text");
    expect(r.status, r.text).toBe(200);
    const again = await h.ack(mar, f.fingerprint, "secret-note-text");
    expect(again.status).toBe(200);
    const audit = await h.as(s.owner, "GET", "/v1/audit-events?limit=200");
    expect(audit.text).toContain("gate.acknowledged");
    expect(audit.text).not.toContain("secret-note-text");
    expect(audit.text).not.toContain("MOHRE copy");
  });

  it("an unknown fingerprint is 404, an info finding 422", async () => {
    expect((await h.ack(mar, "f".repeat(64))).body.error.code)
      .toBe("FINDING_NOT_FOUND");
    const g = await h.gate(mar);
    const info = g.body.findings.find((x: any) => x.severity === "info");
    const r = await h.ack(mar, info.fingerprint);
    expect([r.status, r.body.error.code]).toEqual([422,
      "FINDING_NOT_ACKNOWLEDGEABLE"]);
  });

  it("gate_manager_forbidden", async () => {
    for (const u of [s.manager, s.employee]) {
      for (const [m, p, b] of [["GET", `/v1/pay-runs/${mar}/gate`],
        ["POST", `/v1/pay-runs/${mar}/gate/acknowledgements`,
          { fingerprint: "a".repeat(64), note: "abc" }],
        ["GET", `/v1/employees/${s.emp.report}/contract-salaries`],
        ["POST", `/v1/employees/${s.emp.report}/contract-salaries`,
          { basic: "1.00", total: "1.00", effectiveFrom: "2026-01-01",
            source: "other" }]] as const) {
        const r = await h.as(u, m, p, b);
        expect([r.status, r.body.error.code], p).toEqual([403,
          "FORBIDDEN"]);
      }
    }
  });
});

describe("approval through the gate", () => {
  it("approve_blocked_until_reviewed", async () => {
    const { ctx, s } = await world("gateapp");
    const { marRunId } = await seedTwoMonths(ctx, s);
    const h = helpers(ctx, s);
    const g = await h.gate(marRunId);
    const open = g.body.findings.filter((f: any) =>
      f.severity === "review").map((f: any) => f.code);
    expect(open.length).toBeGreaterThan(0);
    const no = await h.as(s.owner, "POST",
      `/v1/pay-runs/${marRunId}/approve`);
    expect([no.status, no.body.error.code]).toEqual([409,
      "GATE_NOT_CLEAR"]);
    expect([...no.body.error.detail.codes].sort())
      .toEqual([...new Set(open)].sort());
    expect(no.text).not.toContain(SENTINELS.report.iban);
    await ackAll(ctx.app, s.hr.token, s.companyId, marRunId);
    const ok = await h.as(s.owner, "POST",
      `/v1/pay-runs/${marRunId}/approve`);
    expect(ok.status, ok.text).toBe(200);
    const late = await h.ack(marRunId, g.body.findings[0].fingerprint);
    expect(late.body.error.code).toBe("RUN_NOT_DRAFT");
  });

  it("gate_new_finding_after_ack_blocks", async () => {
    const { ctx, s } = await world("gatenew");
    const { marRunId } = await seedTwoMonths(ctx, s);
    const h = helpers(ctx, s);
    await ackAll(ctx.app, s.hr.token, s.companyId, marRunId);
    await h.as(s.owner, "PUT", `/v1/employees/${s.emp.outsider}/salary`,
      salaryOf("6700.00"));
    const no = await h.as(s.owner, "POST",
      `/v1/pay-runs/${marRunId}/approve`);
    expect([no.status, no.body.error.code]).toEqual([409,
      "GATE_NOT_CLEAR"]);
    expect(no.body.error.detail.codes).toContain("SALARY_CHANGED_AFTER_RUN");
  });

  it("gate_duplicate_bank_account", async () => {
    const { ctx, s } = await world("gatedup");
    await h0(ctx, s).as(s.owner, "PUT",
      `/v1/employees/${s.emp.outsider}/bank`,
      { routingCode: "803320101", iban: SENTINELS.report.iban });
    const { marRunId } = await seedTwoMonths(ctx, s);
    const g = await helpers(ctx, s).gate(marRunId);
    const d = g.body.findings.filter((f: any) =>
      f.code === "DUPLICATE_BANK_ACCOUNT");
    expect(d.map((f: any) => f.employeeIds)).toEqual(
      [[s.emp.report, s.emp.outsider].sort()]);
    expect(g.text).not.toContain(SENTINELS.report.iban);
  });

  it("gate_unpaid_leave_approved_after_run_blocks", async () => {
    const { ctx, s } = await world("gateleave");
    const { marRunId } = await seedTwoMonths(ctx, s);
    const h = helpers(ctx, s);
    const lt = await h.as(s.hr, "POST", "/v1/leave-types",
      { name: "Unpaid", paid: false, annualDays: 30 });
    const req = await h.as(s.employee, "POST", "/v1/leave-requests",
      { leaveTypeId: lt.body.id, startDate: "2026-03-16",
        endDate: "2026-03-16" });
    expect(req.status, req.text).toBe(201);
    const pend = await h.gate(marRunId);
    expect(pend.body.findings.some((f: any) =>
      f.code === "LEAVE_PENDING")).toBe(true);
    await h.as(s.hr, "POST", `/v1/leave-requests/${req.body.id}/approve`,
      {});
    const g = await h.gate(marRunId);
    expect(g.body.status).toBe("blocked");
    const f = g.body.findings.find((x: any) =>
      x.code === "UNPAID_LEAVE_CHANGED");
    expect(f.employeeIds).toEqual([s.emp.report]);
    const r = await h.ack(marRunId, f.fingerprint);
    expect([r.status, r.body.error.code]).toEqual([422,
      "FINDING_NOT_ACKNOWLEDGEABLE"]);
  });

  it("gate_claims_pending_counts", async () => {
    const { ctx, s } = await world("gateclaim", EXPENSE_START);
    const { marRunId } = await seedTwoMonths(ctx, s);
    const cats = await setupExpenses(ctx, s);
    await submitted(ctx, s.employee, s, [meal(cats, "50.00")]);
    const g = await helpers(ctx, s).gate(marRunId);
    const c = g.body.findings.find((x: any) => x.code === "CLAIMS_PENDING");
    expect(c.detail).toEqual({ count: "1" });
    expect(c.severity).toBe("review");
  });
});

function h0(ctx: Ctx, s: Seeded) {
  return helpers(ctx, s);
}
