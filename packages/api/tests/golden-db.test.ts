import { buildDemoCompany } from "@payroll/demo-data/company";
import { FAKE_EMPLOYER_ID } from "@payroll/demo-data/fake-ids";
import { UNPAID_DATES, PROBATION_SICK_DATE, OVERTIME, NIGHT_OVERTIME }
  from "@payroll/demo-data/pay-inputs";
import type { DemoEmployee } from "@payroll/demo-data/types";
import { fils } from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { saveBank } from "../src/people/employee-writes";
import { rebuild, loadSheet } from "../src/time/timesheets";
import { toMoney } from "../src/db/money";
import { BACK_PAY } from "./helpers/demo-run";
import { member, type SeedUser } from "./helpers/seed";
import { call, enableMfa, makeApp, signup } from "./helpers/test-app";

/**
 * The golden fixture: the demo company's records loaded into the test
 * database through the API's own routes (and, where no route exists,
 * the tables), then the API's pay run against the demo's headline
 * figures. Nothing computed by the demo is copied across: only stored
 * facts (people, salary, account, leave, overtime, loan).
 */
const demo = buildDemoCompany();
const money = (n: bigint) => toMoney(fils(n));
const TODAY = "2026-10-27";

/** An IBAN with the right mod 97 check digits for its body. */
function withCheckDigits(iban: string): string {
  const body = iban.slice(4);
  const n = BigInt(`${body}1014`.replace(/[A-Z]/g, (c) =>
    String(c.charCodeAt(0) - 55)) + "00");
  return `AE${String(98n - (n % 97n)).padStart(2, "0")}${body}`;
}

describe("golden (database): the API pay run on the demo company", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let owner: SeedUser;
  let hr: SeedUser;
  let owner2: SeedUser;
  let company = "";
  const api = new Map<string, string>();
  const as = (u: SeedUser, method: string, path: string, body?: unknown,
    headers?: Record<string, string>) =>
    call(ctx.app, u.token, company, method, path, body, headers);
  const inTx = <T>(f: (tx: import("../src/db/db").Db) => Promise<T>) =>
    withTenant(ctx.deps.db, { companyId: company, userId: null }, f);

  async function load(e: DemoEmployee) {
    const made = await as(owner, "POST", "/v1/employees", {
      number: e.number, fullName: e.fullName, jobTitle: "Staff",
      nationality: "IN", workerClass: e.workerClass,
      joiningDate: e.joiningDate, labourPersonId: e.labourPersonId,
      ...(e.leavingDate === null ? {} : { lastWorkingDate: e.leavingDate }) });
    expect(made.status, made.text).toBe(201);
    const id = made.body.id as string;
    api.set(e.id, id);
    const comps = [{ code: "basic", label: "Basic salary", labelAr: null,
      amount: money(e.basicMonthly), sifBucket: "fixed" },
    ...e.allowances.map((a) => ({ code: a.code,
      label: `Allowance ${a.code}`, labelAr: null,
      amount: money(a.monthly), sifBucket: ({ housing: "housing",
        conveyance: "conveyance", medical: "medical", passage: "passage",
        other: "otherAllowances" } as const)[a.kind] }))];
    expect((await as(owner, "PUT", `/v1/employees/${id}/salary`,
      { components: comps })).status).toBe(200);
    if (e.iban !== null) {
      // The typo IBAN fails the entry check; it goes in with a valid
      // one first and is then written direct, as an old value was.
      const typo = e.cases.includes("iban-typo");
      const first = typo ? demo.employees.find((x) =>
        x.iban !== null && !x.cases.includes("iban-typo"))!.iban!.value
        : e.iban.value;
      const b = await as(owner, "PUT", `/v1/employees/${id}/bank`,
        { routingCode: e.routingCode, iban: first });
      expect(b.status, b.text).toBe(200);
      if (typo) {
        await inTx((tx) => saveBank(tx, ctx.deps, company, id,
          { routingCode: e.routingCode, iban: e.iban!.value }));
      }
    }
    const t = await as(owner, "PUT", `/v1/employees/${id}/pay-terms`,
      { probationEndDate: e.probationEndDate, normalHoursPerDay: 8,
        shiftWorker: false });
    expect(t.status, t.text).toBe(200);
  }

  async function leave(kind: "unpaid" | "sick" | "annual", typeId: string,
    employeeId: string, dates: string[]) {
    const id = ctx.deps.newId();
    await inTx(async (tx) => {
      await tx.query(`INSERT INTO leave_requests (id, company_id,
        employee_id, leave_type_id, start_date, end_date, half_units,
        status, created_by, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7,
        'approved', $8, now())`, [id, company, employeeId, typeId,
        dates[0], dates.at(-1), dates.length * 2, owner.userId]);
      for (const d of dates) {
        await tx.query(`INSERT INTO leave_request_dates (company_id,
          request_id, date, halves, part) VALUES ($1, $2, $3, 2, 'full')`,
        [company, id, d]);
      }
    });
    return kind;
  }

  async function approvedSheet(employeeId: string, ot: typeof OVERTIME) {
    await inTx(async (tx) => {
      const id = ctx.deps.newId();
      await tx.query(`INSERT INTO timesheets (id, company_id, employee_id,
        year, month, status, created_at) VALUES ($1, $2, $3, 2026, 10,
        'draft', now())`, [id, company, employeeId]);
      const row = await loadSheet(tx, company, id);
      const built = await rebuild(tx, company, row, TODAY, null);
      const days = built.days.map((d) => {
        const o = ot.find((x) => x.date === d.date);
        return { ...d, decision: null, wfh: null, ...(o === undefined ? {}
          : { kind: "work" as const, overtimeMinutes: o.minutes,
            overtimeNightMinutes: o.nightMinutes }) };
      });
      await tx.query(`UPDATE timesheets SET status = 'approved',
        days_json = $3, source_hash = $4, approved_at = now(),
        approved_by = $5 WHERE company_id = $1 AND id = $2`,
      [company, id, JSON.stringify(days), built.hash, owner.userId]);
      for (const o of ot) {
        await tx.query(`INSERT INTO overtime_decisions (company_id,
          timesheet_id, date, approved_minutes, approved_night_minutes,
          decided_by, decided_at) VALUES ($1, $2, $3, $4, $5, $6, now())`,
        [company, id, o.date, o.minutes, o.nightMinutes, owner.userId]);
      }
    });
  }

  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-10-27T06:00:00.000Z" });
    const a = await signup(ctx.app, "golden");
    const m = await enableMfa(ctx.app, ctx.clock, a);
    owner = { token: m.token, userId: a.userId, email: a.email };
    company = a.companyId;
    hr = await member(ctx, owner, company, "hr.golden@example.com", "hr");
    owner2 = await member(ctx, owner, company, "o2.golden@example.com",
      "owner");
    for (const e of demo.employees) await load(e);
    const un = await as(owner, "POST", "/v1/leave-types",
      { name: "Unpaid", paid: false, annualDays: null });
    const sk = await as(owner, "POST", "/v1/leave-types",
      { name: "Sick", paid: true, annualDays: null });
    const an = await as(owner, "POST", "/v1/leave-types",
      { name: "Annual", paid: true, annualDays: 30 });
    expect(un.status, un.text).toBe(201);
    expect(sk.status, sk.text).toBe(201);
    expect(an.status, an.text).toBe(201);
    await inTx((tx) => tx.query(`INSERT INTO leave_policies (company_id,
      leave_type_id, payroll_kind, accrual, joining_year_pro_rata,
      day_count, half_days, min_notice_days, allow_negative, updated_at)
      VALUES ($1, $2, 'annual', 'monthly', false, 'working', true, 0,
      false, now())`, [company, an.body.id]));
    await inTx((tx) => tx.query(`INSERT INTO leave_policies (company_id,
      leave_type_id, payroll_kind, accrual, joining_year_pro_rata,
      day_count, half_days, min_notice_days, allow_negative, updated_at)
      VALUES ($1, $2, 'sick', 'upfront', false, 'calendar', false, 0, true,
      now())`, [company, sk.body.id]));
    for (const e of demo.employees) {
      const id = api.get(e.id)!;
      if (e.cases.includes("unpaid-leave")) {
        await leave("unpaid", un.body.id, id, UNPAID_DATES);
      }
      // The stored annual leave of the demo (the leaver's five days).
      for (const r of demo.leaveRequests.filter((x) =>
        x.employeeId === e.id && x.leaveTypeId === "lt-annual")) {
        const days: string[] = [];
        for (let t = Date.parse(`${r.startDate}T00:00:00Z`);
          t <= Date.parse(`${r.endDate}T00:00:00Z`); t += 86_400_000) {
          days.push(new Date(t).toISOString().slice(0, 10));
        }
        await leave("annual", an.body.id, id, days);
      }
      if (e.cases.includes("probation")) {
        await leave("sick", sk.body.id, id, [PROBATION_SICK_DATE]);
      }
    }
    for (const e of demo.employees) {
      await approvedSheet(api.get(e.id)!, [
        ...(e.cases.includes("overtime") ? OVERTIME : []),
        ...(e.cases.includes("night-overtime") ? NIGHT_OVERTIME : [])]);
      if (e.cases.includes("loan-over-cap")) {
        const l = await as(owner, "POST", "/v1/pay-deductions", {
          employeeId: api.get(e.id), kind: "loan", ref: "LN-2041",
          amount: "24000.00", instalment: "6000.00", consentOnFile: true });
        expect(l.status, l.text).toBe(201);
      }
    }
    expect((await as(owner, "PATCH", "/v1/company", { wps: {
      employerId: FAKE_EMPLOYER_ID, bankRoutingCode: "899900001" } }))
      .status).toBe(200);
  }, 300_000);

  const leaver = demo.employees.find((e) => e.cases.includes("leaver"))!;
  const backPay = demo.employees.find((e) => e.cases.includes("back-pay"))!;
  const body = () => ({ period: { year: 2026, month: 10 }, entries: [
    { employeeId: api.get(backPay.id), oneOffs: [BACK_PAY] },
    { employeeId: api.get(leaver.id), serviceUnpaidLeaveDays: 0 }] });
  let runId = "";

  it("creates the run: gross, net and what is held", async () => {
    const r = await as(hr, "POST", "/v1/pay-runs", body(),
      { "idempotency-key": "oct-1" });
    expect(r.status, r.text).toBe(201);
    runId = r.body.id;
    expect(r.body).toMatchObject({ employeeCount: 31,
      gross: "938680.94", net: "933730.94", heldPayees: 1,
      heldNet: "25300.00", timeInputs: "timesheets",
      payeesWithInvalidIban: 1 });
    expect(r.body.notComputed).not.toContain("proration for partial months");
  });

  it("the same key and body replay the same run", async () => {
    const r = await as(hr, "POST", "/v1/pay-runs", body(),
      { "idempotency-key": "oct-1" });
    expect(r.status).toBe(200);
    expect(r.body.id).toBe(runId);
  });

  it("each payslip equals the demo's, person by person", async () => {
    const r = await as(hr, "GET", `/v1/pay-runs/${runId}/payslips`);
    const byId = new Map((r.body.items as any[]).map((p) =>
      [p.employeeId, p]));
    for (const d of demo.payRun.payslips) {
      const p = byId.get(api.get(d.employeeId))!;
      expect(p.gross, d.employeeId).toBe(money(d.payslip.gross));
      expect(p.salaryNet, d.employeeId).toBe(money(d.payslip.net));
    }
    const lv = byId.get(api.get(leaver.id))!;
    expect(lv.settlement.status).toBe("computed");
    // Unused leave is derived from the stored annual leave: gratuity,
    // leave pay and total equal the demo's to the fil (LEDGER 24bg).
    const dm = demo.payRun.settlements[0]!.result;
    expect(lv.settlement.gratuity).toBe(money(dm.gratuity));
    expect(lv.settlement.leavePay).toBe(money(dm.leavePay));
    expect(lv.settlement.total).toBe(money(dm.total));
    expect(lv.settlement.total).toBe("191702.27");
  });

  it("approval refuses the typo account, then goes through", async () => {
    const refused = await as(owner2, "POST",
      `/v1/pay-runs/${runId}/approve`);
    expect(refused.status).toBe(422);
    expect(refused.body.error.code).toBe("PAYEE_IBAN_INVALID");
    expect((await as(hr, "POST", `/v1/pay-runs/${runId}/void`)).status)
      .toBe(200);
    const typo = demo.employees.find((e) => e.cases.includes("iban-typo"))!;
    // The same account body with its check digits put right (the demo's
    // own fix is a corrected number, not another person's account).
    await inTx((tx) => saveBank(tx, ctx.deps, company, api.get(typo.id)!,
      { routingCode: typo.routingCode, iban: withCheckDigits(
        typo.iban!.value) }));
    const r = await as(hr, "POST", "/v1/pay-runs", body(),
      { "idempotency-key": "oct-2" });
    expect(r.status, r.text).toBe(201);
    runId = r.body.id;
    expect(r.body.payeesWithInvalidIban).toBe(0);
    const ok = await as(owner2, "POST", `/v1/pay-runs/${runId}/approve`);
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.net).toBe("933730.94");
  });

  it("the salary file pays net: 908,430.94, with 25,300.00 held", async () => {
    // The held person has no account: by default no file is made. The
    // client pays that person another way (manual), and the file is
    // made by a second person, not the one who prepared the run.
    const stop = await as(hr, "POST", `/v1/pay-runs/${runId}/sif`);
    expect(stop.body.error.code).toBe("FILE_HELD_PAYEES");
    expect((await as(owner, "PUT", "/v1/payroll-policy", {
      overtimeMinMinutes: 0, overtimeRoundMinutes: 1,
      overtimeRounding: "nearest", noAccountPolicy: "manual" })).status)
      .toBe(200);
    const f = await as(owner2, "POST", `/v1/pay-runs/${runId}/sif`);
    expect(f.status, f.text).toBe(201);
    expect(f.body.total).toBe("908430.94");
    expect(f.body.heldLeftOut).toBe(1);
    const run = await as(hr, "GET", `/v1/pay-runs/${runId}`);
    expect(run.body.heldNet).toBe("25300.00");
    expect(933730.94 - 25300 === 908430.94).toBe(true);
  });

  it("the loan took the capped instalment when approved", async () => {
    const l = await as(hr, "GET", "/v1/pay-deductions");
    expect(l.body.items[0]).toMatchObject({ taken: "4950.00",
      remaining: "19050.00", status: "open" });
  });
});
