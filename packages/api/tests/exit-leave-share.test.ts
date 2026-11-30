import {
  calculateSettlement,
  GRATUITY_PACKS,
  unusedLeaveAtExit,
  fils,
} from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { toMoney } from "../src/db/money";
import { exitFixtures, MIN_NOTICE } from "./helpers/exit-fixtures";
import { salaryOf, seedCompany, type Seeded } from "./helpers/seed";
import { policy } from "./helpers/seed-time";
import { call, makeApp } from "./helpers/test-app";

/** LEDGER 24bg: the exit takes the exact leave share like the run. */
type Ctx = Awaited<ReturnType<typeof makeApp>>;
let ctx: Ctx;
let s: Seeded;
let fx: ReturnType<typeof exitFixtures>;
let n = 700;

const hr = (m: string, p: string, b?: unknown) =>
  call(ctx.app, s.hr.token, s.companyId, m, p, b);

async function person(joined: string): Promise<string> {
  const e = await fx.must(fx.by(s.hr, "POST", "/v1/employees", {
    number: `S-${n++}`, fullName: "Leaver", jobTitle: "Clerk",
    nationality: "IN", workerClass: "expat-full-time", joiningDate: joined,
    managerId: s.emp.manager }), 201);
  await fx.must(fx.by(s.hr, "PUT", `/v1/employees/${e.id}/salary`,
    salaryOf("4000.00")));
  await fx.must(fx.by(s.hr, "PUT", `/v1/employees/${e.id}/terms`,
    { probationMonths: 0, contractNoticeDays: MIN_NOTICE }));
  return e.id;
}

const body = (extra = {}) => ({ serviceUnpaidLeaveDays: 0, ...extra });
const send = (id: string, b: unknown) =>
  hr("POST", `/v1/exits/${id}/settlement`, b);

/** The engine's pay for the share the records should give. */
function enginePay(joined: string, last: string, annualDays: number) {
  const u = unusedLeaveAtExit({ joiningDate: joined,
    lastWorkingDate: last, annualDays, takenHalves: 0 });
  const r = calculateSettlement({ gratuity: { joiningDate: joined,
    lastWorkingDate: last, unpaidLeaveDays: 0,
    lastBasicMonthly: fils(400000n), workerClass: "expat-full-time" },
  unusedLeaveDays: u }, GRATUITY_PACKS);
  return { r, u };
}

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "share");
  fx = exitFixtures(ctx, s);
});

describe("without an annual leave type the days are asked for", () => {
  it("exit_leave_asked_when_no_annual_type", async () => {
    const x = await fx.approvedExit(await person("2019-01-01"),
      "2026-01-15");
    const r = await send(x.id, body());
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("SETTLEMENT_INPUT_REQUIRED");
    expect(r.body.error.detail.fields).toEqual(["unusedLeaveDays"]);
    const ok = await send(x.id, body({ unusedLeaveDays: 4 }));
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.settlement.inputs.unusedLeaveSource).toBe("entered");
  });
});

describe("with the annual leave type stored", () => {
  beforeAll(async () => {
    const a = await fx.must(fx.by(s.hr, "POST", "/v1/leave-types", {
      name: "Annual", paid: true, annualDays: 30 }), 201);
    await fx.must(fx.by(s.hr, "PUT", `/v1/leave-types/${a.id}/policy`,
      policy({ payrollKind: "annual", accrual: "monthly" })));
  });

  it("exit_leave_share_equals_engine_share", async () => {
    const x = await fx.approvedExit(await person("2019-01-01"),
      "2026-01-15");
    const r = await fx.must(fx.by(s.hr, "POST",
      `/v1/exits/${x.id}/settlement`, body()));
    const { r: want, u } = enginePay("2019-01-01", x.lastWorkingDate, 30);
    const st = r.settlement;
    expect(st.settlement.leavePay).toBe(toMoney(want.value.leavePay));
    expect(st.settlement.total).toBe(toMoney(want.value.total));
    expect(st.inputs.unusedLeaveSource).toBe("records");
    const ids = st.settlement.trace.map((l: { id: string }) => l.id);
    expect(ids.indexOf("leave.accrued")).toBe(ids.indexOf("leave.pay") - 1);
    expect(st.inputs.unusedLeaveDays).toBe(Number(u.num * 100n / u.den) / 100);
  });

  it("exit_leave_entered_equal_whole_days_is_accepted", async () => {
    const x = await fx.approvedExit(await person("2019-01-01"),
      "2026-01-15");
    const u = unusedLeaveAtExit({ joiningDate: "2019-01-01",
      lastWorkingDate: x.lastWorkingDate, annualDays: 30, takenHalves: 0 });
    // Only a whole number of days can be entered; it must equal the share.
    const whole = u.num % u.den === 0n ? Number(u.num / u.den) : -1;
    const entered = whole >= 0 ? whole : Number(u.num / u.den) + 1;
    const r = await send(x.id, body({ unusedLeaveDays: entered }));
    if (whole >= 0) expect(r.status, r.text).toBe(200);
    else {
      expect(r.status).toBe(400);
      expect(r.body.error.detail.fields)
        .toEqual(["unusedLeaveDays:differsFromRecords"]);
    }
  });

  it("exit_leave_entered_different_is_refused", async () => {
    const x = await fx.approvedExit(await person("2019-01-01"),
      "2026-01-15");
    const r = await send(x.id, body({ unusedLeaveDays: 999 }));
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("VALIDATION_FAILED");
    expect(r.body.error.detail.fields)
      .toEqual(["unusedLeaveDays:differsFromRecords"]);
  });

  it("exit_leave_six_to_twelve_months_is_derived", async () => {
    const x = await fx.approvedExit(await person("2025-06-10"),
      "2026-01-15");
    const r = await fx.must(fx.by(s.hr, "POST",
      `/v1/exits/${x.id}/settlement`, body()));
    const u = unusedLeaveAtExit({ joiningDate: "2025-06-10",
      lastWorkingDate: x.lastWorkingDate, annualDays: 30, takenHalves: 0 });
    expect(u.firstYear).toBe(true);
    const st = r.settlement;
    expect(st.inputs.unusedLeaveSource).toBe("records");
    const line = st.settlement.trace.find((l: { id: string }) =>
      l.id === "leave.accrued");
    expect(line.inputs.annualDays).toBe("24");
    expect(line.inputs.basis).toContain("Article 29(1)(b)");
  });
});
