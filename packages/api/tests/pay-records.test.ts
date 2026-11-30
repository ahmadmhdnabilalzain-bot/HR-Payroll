import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { driftOf } from "../src/payroll/run-totals";
import {
  addOwner,
  postRun,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

const WPS = { employerId: "0000000123456", bankRoutingCode: "802420101" };
const LOAN = (employeeId: string, ref = "LN-1") => ({ employeeId,
  kind: "loan", ref, amount: "2000.00", instalment: "600.00",
  consentOnFile: true });

describe("pay records, policy and the computed run", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let owner2: SeedUser;
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-03-31T15:00:00.000Z" });
    s = await seedCompany(ctx, "rec");
    owner2 = await addOwner(ctx, s);
  }, 120_000);

  it("only owner and HR touch pay terms, deductions and policy", async () => {
    const e = s.emp.report;
    for (const u of [s.manager, s.employee]) {
      for (const [m, p, b] of [
        ["GET", `/v1/employees/${e}/pay-terms`, undefined],
        ["PUT", `/v1/employees/${e}/pay-terms`, { probationEndDate: null,
          normalHoursPerDay: 8, shiftWorker: false }],
        ["GET", "/v1/pay-deductions", undefined],
        ["POST", "/v1/pay-deductions", LOAN(e)],
        ["GET", "/v1/payroll-policy", undefined],
      ] as const) {
        expect((await as(u, m, p, b)).status, `${m} ${p}`).toBe(403);
      }
    }
    const put = await as(s.hr, "PUT", "/v1/payroll-policy", {
      overtimeMinMinutes: 0, overtimeRoundMinutes: 1,
      overtimeRounding: "nearest" });
    expect(put.status, "hr may not set policy").toBe(403);
  });

  it("pay terms: written, read back, audited by field name", async () => {
    const e = s.emp.report;
    expect((await as(s.hr, "GET", `/v1/employees/${e}/pay-terms`)).status)
      .toBe(404);
    const w = await as(s.hr, "PUT", `/v1/employees/${e}/pay-terms`,
      { probationEndDate: "2026-02-01", normalHoursPerDay: 7,
        shiftWorker: true });
    expect(w.status, w.text).toBe(200);
    expect((await as(s.hr, "GET", `/v1/employees/${e}/pay-terms`)).body)
      .toMatchObject({ employeeId: e, normalHoursPerDay: 7,
        shiftWorker: true, probationEndDate: "2026-02-01" });
    const a = await as(s.hr, "GET", "/v1/audit-events?limit=50");
    const ev = (a.body.items as any[]).find((x) =>
      x.action === "employee.pay-terms.updated")!;
    expect(ev.data.changed).toEqual(["probationEndDate",
      "normalHoursPerDay", "shiftWorker"]);
    // Above the engine's own ceiling on a normal day: refused here.
    expect((await as(s.hr, "PUT", `/v1/employees/${e}/pay-terms`,
      { probationEndDate: null, normalHoursPerDay: 9,
        shiftWorker: false })).status).toBe(400);
    expect((await as(s.hr, "PUT", `/v1/employees/${e}/pay-terms`,
      { probationEndDate: null, normalHoursPerDay: 99,
        shiftWorker: false })).status).toBe(400);
    expect((await as(s.hr, "PUT",
      "/v1/employees/00000000-0000-4000-8000-0000000000aa/pay-terms",
      { probationEndDate: null, normalHoursPerDay: 8,
        shiftWorker: false })).status).toBe(404);
  });

  it("deductions: validated, unique per person, audited, cancellable",
    async () => {
      const e = s.emp.report2;
      const made = await as(s.hr, "POST", "/v1/pay-deductions", LOAN(e));
      expect(made.status, made.text).toBe(201);
      expect(made.body).toMatchObject({ status: "open", taken: "0.00",
        remaining: "2000.00", instalment: "600.00" });
      const bad = [
        { ...LOAN(e, "LN-2"), instalment: undefined },
        { ...LOAN(e, "LN-3"), kind: "damage" },
        LOAN(e, "gpssa"), LOAN(e, "GPSSA"), LOAN(e, "has space"),
        LOAN(e, "x".repeat(21)),
        { ...LOAN(e, "LN-4"), amount: "0.00" }];
      for (const b of bad) {
        expect((await as(s.hr, "POST", "/v1/pay-deductions", b)).status,
          JSON.stringify(b)).toBe(400);
      }
      expect((await as(s.hr, "POST", "/v1/pay-deductions", LOAN(e))).status)
        .toBe(400);
      expect((await as(s.hr, "POST", "/v1/pay-deductions", LOAN(
        "00000000-0000-4000-8000-0000000000aa"))).status).toBe(404);
      const list = await as(s.hr, "GET",
        `/v1/pay-deductions?employeeId=${e}&status=open`);
      expect(list.body.items).toHaveLength(1);
      const gone = await as(s.hr, "POST",
        `/v1/pay-deductions/${made.body.id}/cancel`);
      expect(gone.body.status).toBe("cancelled");
      expect((await as(s.hr, "POST",
        `/v1/pay-deductions/${made.body.id}/cancel`)).status).toBe(400);
      const a = await as(s.hr, "GET", "/v1/audit-events?limit=50");
      const text = JSON.stringify(a.body);
      expect(text).toContain("pay-deduction.created");
      expect(text).toContain("pay-deduction.cancelled");
      expect(text).not.toContain("2000.00");
      expect(text).not.toContain("LN-1");
    });

  it("policy: defaults, then versions, each audited", async () => {
    expect((await as(s.owner, "GET", "/v1/payroll-policy")).body)
      .toMatchObject({ version: 0, overtimeMinMinutes: 0,
        overtimeRoundMinutes: 1, overtimeRounding: "nearest",
        setBy: null });
    const v1 = await as(s.owner, "PUT", "/v1/payroll-policy",
      { overtimeMinMinutes: 30, overtimeRoundMinutes: 15,
        overtimeRounding: "down" });
    expect(v1.status, v1.text).toBe(200);
    expect(v1.body).toMatchObject({ version: 1, overtimeMinMinutes: 30 });
    const v2 = await as(s.owner, "PUT", "/v1/payroll-policy",
      { overtimeMinMinutes: 30, overtimeRoundMinutes: 15,
        overtimeRounding: "up" });
    expect(v2.body.version).toBe(2);
    const a = await as(s.hr, "GET", "/v1/audit-events?limit=50");
    const evs = (a.body.items as any[]).filter((x) =>
      x.action === "payroll-policy.updated");
    expect(evs.map((x) => x.data.changed).sort()).toEqual(
      [["overtimeRounding"], ["overtimeMinMinutes", "overtimeRoundMinutes",
        "overtimeRounding"]].sort());
    expect((await as(s.owner, "PUT", "/v1/payroll-policy",
      { overtimeMinMinutes: 0, overtimeRoundMinutes: 0,
        overtimeRounding: "up" })).status).toBe(400);
  });

  it("a month with some timesheets names who has none, by count",
    async () => {
      await withTenant(ctx.deps.db, { companyId: s.companyId,
        userId: null }, (tx) => tx.query(`INSERT INTO timesheets (id,
        company_id, employee_id, year, month, status, created_at) VALUES
        ($1, $2, $3, 2026, 2, 'draft', now())`,
      [ctx.deps.newId(), s.companyId, s.emp.report]));
      // No attendance records: named by input and count, never paid in
      // full by default (24bj 5). Called direct: postRun seeds them.
      const r = await call(ctx.app, s.hr.token, s.companyId, "POST",
        "/v1/pay-runs", { period:
        { year: 2026, month: 2 }, entries: [] },
      { "idempotency-key": "feb-1" });
      expect(r.status, r.text).toBe(422);
      expect(r.body.error.code).toBe("PAY_RUN_PROBLEMS");
      expect(r.body.error.detail.counts).toEqual([
        { name: "attendanceNotApproved", count: "1" },
        { name: "attendanceRecords", count: "3" }]);
      expect(r.body.error.detail.problems).toHaveLength(4);
      expect(r.text).not.toMatch(/\d+\.\d{2}/);
    });

  it("a run takes the deduction off pay, the file pays the net, " +
    "and approval records the take", async () => {
    const e = s.emp.report;
    expect((await as(s.hr, "POST", "/v1/pay-deductions", LOAN(e, "LN-9")))
      .status).toBe(201);
    const run = await postRun(ctx, s.hr, s, "mar-1", { period:
      { year: 2026, month: 3 }, entries: [] });
    expect(run.status, run.text).toBe(201);
    expect(run.body.timeInputs).toBe("timesheets");
    const slips = (await as(s.hr, "GET",
      `/v1/pay-runs/${run.body.id}/payslips`)).body.items as any[];
    const mine = slips.find((p) => p.employeeId === e)!;
    expect(mine).toMatchObject({ gross: "3722.22", totalDeductions: "600.00",
      salaryNet: "3122.22", net: "3122.22" });
    expect(mine.deductions).toEqual([expect.objectContaining({
      ref: "LN-9", kind: "loan", amount: "600.00" })]);
    expect(mine.notComputed.join(" ")).not.toMatch(/timesheet/i);
    const gross = Number(run.body.gross) * 100;
    expect(Number(run.body.net) * 100).toBe(gross - 60000);
    const ok = await as(owner2, "POST", `/v1/pay-runs/${run.body.id}/approve`);
    expect(ok.status, ok.text).toBe(200);
    const d = (await as(s.hr, "GET", `/v1/pay-deductions?employeeId=${e}`))
      .body.items[0];
    expect(d).toMatchObject({ taken: "600.00", remaining: "1400.00" });
    expect((await as(s.owner, "PATCH", "/v1/company", { wps: WPS })).status)
      .toBe(200);
    const f = await as(s.hr, "POST", `/v1/pay-runs/${run.body.id}/sif`);
    expect(f.status, f.text).toBe(201);
    expect(f.body.total).toBe(run.body.net);
  });
});

describe("a held payee (no account on file)", () => {
  it("is computed and held; a correction before the file puts them in " +
    "it; after the file there is no route", async () => {
    const ctx = await makeApp({ start: "2026-03-31T15:00:00.000Z" });
    const s = await seedCompany(ctx, "held");
    const owner2 = await addOwner(ctx, s);
    const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
      call(ctx.app, u.token, s.companyId, method, path, body);
    const h = await as(s.owner, "POST", "/v1/employees", { number: "H-1",
      fullName: "Held", jobTitle: "Clerk", nationality: "IN",
      workerClass: "expat-full-time", joiningDate: "2019-01-01",
      labourPersonId: "77000000000009" });
    await as(s.owner, "PUT", `/v1/employees/${h.body.id}/salary`,
      { components: [{ code: "basic", label: "Basic", labelAr: null,
        amount: "2500.00", sifBucket: "fixed" }] });
    const run = await postRun(ctx, s.hr, s, "held-1", { period:
      { year: 2026, month: 3 }, entries: [] });
    expect(run.status, run.text).toBe(201);
    expect(run.body).toMatchObject({ heldPayees: 1, heldNet: "2500.00" });
    expect((await as(owner2, "POST",
      `/v1/pay-runs/${run.body.id}/approve`)).status).toBe(200);
    await as(s.owner, "PATCH", "/v1/company", { wps: WPS });
    // The person who wrote the account may not ask for or sign off its
    // correction (24ac): the owner writes, HR asks, the second owner signs.
    await as(s.owner, "PUT", `/v1/employees/${h.body.id}/bank`,
      { routingCode: "803320101", iban: "AE070331234567890123456" });
    const ask = await as(s.hr, "POST",
      `/v1/pay-runs/${run.body.id}/account-corrections`);
    expect(ask.status, ask.text).toBe(201);
    expect((await as(owner2, "POST",
      `/v1/account-corrections/${ask.body.id}/sign-off`)).status)
      .toBe(200);
    const f = await as(s.hr, "POST", `/v1/pay-runs/${run.body.id}/sif`);
    expect(f.status, f.text).toBe(201);
    expect(f.body.total).toBe(run.body.net);
    // Once a usable file exists the run has no route for a later account.
    const again = await as(s.hr, "POST",
      `/v1/pay-runs/${run.body.id}/account-corrections`);
    expect(again.body.error.code).toBe("CORRECTION_FILE_ISSUED");
  });

  it("a file made while the payee is held leaves their net out",
    async () => {
      const ctx = await makeApp({ start: "2026-03-31T15:00:00.000Z" });
      const s = await seedCompany(ctx, "held2");
      const owner2 = await addOwner(ctx, s);
      const as = (u: SeedUser, m: string, p: string, b?: unknown) =>
        call(ctx.app, u.token, s.companyId, m, p, b);
      const h = await as(s.owner, "POST", "/v1/employees", { number: "H-2",
        fullName: "Held", jobTitle: "Clerk", nationality: "IN",
        workerClass: "expat-full-time", joiningDate: "2019-01-01",
        labourPersonId: "77000000000008" });
      await as(s.owner, "PUT", `/v1/employees/${h.body.id}/salary`,
        { components: [{ code: "basic", label: "Basic", labelAr: null,
          amount: "2500.00", sifBucket: "fixed" }] });
      const run = await postRun(ctx, s.hr, s, "held-2", { period:
        { year: 2026, month: 3 }, entries: [] });
      await as(owner2, "POST", `/v1/pay-runs/${run.body.id}/approve`);
      await as(s.owner, "PATCH", "/v1/company", { wps: WPS });
      // The default policy holds the file while the payee is unresolved.
      const stop = await as(s.hr, "POST", `/v1/pay-runs/${run.body.id}/sif`);
      expect(stop.status).toBe(409);
      expect(stop.body.error.code).toBe("FILE_HELD_PAYEES");
      expect(stop.body.error.detail.count).toBe("1");
      // By design (manual payment): left out, and a second person makes it.
      expect((await as(s.owner, "PUT", "/v1/payroll-policy", {
        overtimeMinMinutes: 0, overtimeRoundMinutes: 1,
        overtimeRounding: "nearest", noAccountPolicy: "manual" })).status)
        .toBe(200);
      const own = await as(s.hr, "POST", `/v1/pay-runs/${run.body.id}/sif`);
      expect(own.status).toBe(403);
      expect(own.body.error.code).toBe("FILE_SECOND_PERSON_REQUIRED");
      const f = await as(owner2, "POST", `/v1/pay-runs/${run.body.id}/sif`);
      expect(f.status, f.text).toBe(201);
      expect(f.body.heldLeftOut).toBe(1);
      expect(Number(f.body.total) * 100).toBe(
        Number(run.body.net) * 100 - 250000);
    });
});

describe("driftOf", () => {
  const slip = (id: string, gross: string, net: string) =>
    ({ employeeId: id, gross, salaryNet: net }) as any;
  const now = (id: string, gross: bigint, net: bigint) =>
    ({ employeeId: id, gross, salaryNet: net }) as any;
  it("is empty when the run reproduces, and names who differs", () => {
    expect(driftOf([slip("a", "10.00", "9.00")],
      [now("a", 1000n, 900n)])).toEqual([]);
    expect(driftOf([slip("a", "10.00", "9.00"), slip("b", "1.00", "1.00")],
      [now("a", 1000n, 899n), now("c", 1n, 1n)])).toEqual(["a", "b", "c"]);
  });
});
