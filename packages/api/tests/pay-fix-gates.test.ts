import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { attentionOf, undecidedDays } from "../src/payroll/attention";
import { refuseStoredStops } from "../src/payroll/pay-runs";
import { applyDecisions } from "../src/payroll/run-load-inputs";
import { EMPTY_INPUTS } from "../src/payroll/run-types";
import {
  addOwner,
  postRun,
  seedCompany,
  type SeedUser,
} from "./helpers/seed";
import { seedAttendance } from "./helpers/seed-attendance";
import { call, makeApp } from "./helpers/test-app";

/**
 * Gates on the pay path found in review (LEDGER 24bo): the month a run
 * may be made for, the one ledger entity pay posts to, the typed
 * one-offs the second person is shown, HR's decision on an unexplained
 * absence, the stored stop items every signer meets, and the notice to
 * HR for people held out of the file.
 */
const NOW = "2028-01-05T08:00:00.000Z";
const AT = "2026-03-01T08:00:00.000Z";
const code = (r: { body: { error: { code: string } } }) =>
  r.body.error.code;

describe("the pure parts", () => {
  const policy = { unjustifiedDeductionDays: 2 };
  const span = { from: "2026-03-01", to: "2026-03-31" };
  const none = new Set<string>();

  it("an undecided day stays unexplained and adds no absence", () => {
    const r = applyDecisions(["2026-03-10", "2026-03-10"], new Map(), none,
      span, policy);
    expect(r).toEqual({ unexplained: ["2026-03-10"], applied: [],
      absences: [] });
  });

  it("unpaid leave is one day; unjustified is the policy's days", () => {
    const decided = new Map<string, "unpaid-leave" | "unjustified" |
      "justified-leave">([["2026-03-10", "unpaid-leave"],
      ["2026-03-11", "unjustified"], ["2026-03-12", "justified-leave"]]);
    const r = applyDecisions(["2026-03-12", "2026-03-11", "2026-03-10"],
      decided, none, span, policy);
    expect(r.unexplained).toEqual([]);
    expect(r.absences).toEqual([{ date: "2026-03-10", kind: "unpaid" },
      { date: "2026-03-11", kind: "unpaid", extraDays: 1 }]);
    expect(r.applied.map((a) => a.decision)).toEqual(["unpaid-leave",
      "unjustified", "justified-leave"]);
  });

  it("a day on leave or outside the person's service is not asked",
    () => {
      const r = applyDecisions(["2026-03-05", "2026-02-27", "2026-04-02"],
        new Map(), new Set(["2026-03-05"]), span, policy);
      expect(r.unexplained).toEqual([]);
    });

  const emp = (unexplained: string[]) => ({ employeeId: "e", bank: null,
    inputs: { ...EMPTY_INPUTS, unexplained } }) as any;

  it("attention counts stops and reviews, never a name or an account",
    () => {
      const snapshot = { employees: [emp(["2026-03-10", "2026-03-11"]),
        emp([])] } as any;
      expect(undecidedDays(snapshot)).toBe(2);
      const list = attentionOf({ payslips: [], snapshot,
        uncomputed: [{ employeeId: "a", code: "VALIDATION_FAILED",
          missing: ["gross"] }, { employeeId: "a", code: "X",
          missing: ["y"] }] as any });
      expect(list).toContainEqual({ code: "PEOPLE_NOT_COMPUTED",
        level: "stop", count: 1 });
      expect(list).toContainEqual({ code: "ABSENCE_UNDECIDED",
        level: "stop", count: 2 });
      expect(JSON.stringify(list)).not.toMatch(/"a"|IBAN/);
    });

  it("a signer is refused on a stored stop item, with its count", () => {
    expect(() => refuseStoredStops([])).not.toThrow();
    expect(() => refuseStoredStops([{ code: "SHARED_ACCOUNTS",
      level: "review", count: 3 }])).not.toThrow();
    expect(() => refuseStoredStops([{ code: "ABSENCE_UNDECIDED",
      level: "stop", count: 2 }])).toThrowError(
      expect.objectContaining({ code: "RUN_ABSENCE_UNDECIDED" }));
    expect(() => refuseStoredStops([{ code: "PEOPLE_NOT_COMPUTED",
      level: "stop", count: 1 }, { code: "ABSENCE_UNDECIDED",
      level: "stop", count: 2 }])).toThrowError(
      expect.objectContaining({ code: "RUN_PEOPLE_NOT_COMPUTED" }));
  });
});

describe("the month, the entity, the one-offs and HR's notice", () => {
  it("runs", async () => {
    const ctx = await makeApp({ mfaRecentMinutes: 15, start: NOW });
    const s = await seedCompany(ctx, "gates");
    const owner2 = await addOwner(ctx, s);
    const as = (u: SeedUser, m: string, p: string, b?: unknown) =>
      call(ctx.app, u.token, s.companyId, m, p, b);
    const sql = <T = unknown>(q: string, p: unknown[] = []) =>
      withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
        (tx) => tx.query<T>(q, p));
    const audit = async (action: string) => (await sql<{ data: any }>(
      "SELECT data FROM audit_events WHERE action = $1 ORDER BY seq",
      [action])).map((r) => r.data);
    const make = (key: string, year: number, month: number, extra = {}) =>
      postRun(ctx, s.hr, s, key, { period: { year, month }, entries: [],
        allowEarlierPeriod: false, ...extra });

    // A month after the current Dubai month cannot be paid yet.
    const future = await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/pay-runs", { period: { year: 2028, month: 2 }, entries: [] },
      { "idempotency-key": "future-1" });
    expect(future.status, future.text).toBe(422);
    expect(code(future)).toBe("RUN_PERIOD_FUTURE");
    expect((await make("cur-1", 2028, 1)).status).toBe(201);
    await as(s.hr, "POST", "/v1/pay-runs/" + (await sql<{ id: string }>(
      "SELECT id FROM pay_runs WHERE year = 2028")).at(0)!.id + "/void");

    // A month before the latest signed-off one needs the explicit flag.
    const apr = await make("apr-1", 2026, 4);
    expect(apr.status, apr.text).toBe(201);
    expect((await as(owner2, "POST", `/v1/pay-runs/${apr.body.id}/approve`))
      .status).toBe(200);
    const early = await make("mar-1", 2026, 3);
    expect(early.status, early.text).toBe(409);
    expect(code(early)).toBe("RUN_PERIOD_OUT_OF_ORDER");
    const flagged = await make("mar-2", 2026, 3,
      { allowEarlierPeriod: true });
    expect(flagged.status, flagged.text).toBe(201);
    expect((await audit("pay-run.created")).some((d) =>
      d.earlierPeriod === true)).toBe(true);
    await as(s.hr, "POST", `/v1/pay-runs/${flagged.body.id}/void`);

    // No ledger entity: approved, the run says it was not posted.
    const approved = await as(s.owner, "GET", `/v1/pay-runs/${apr.body.id}`);
    expect(approved.body.attention).toContainEqual(
      { code: "NOT_POSTED", level: "review", count: 4 });
    expect((await audit("pay-run.approved"))[0]).toMatchObject(
      { posted: false });

    // More than one active entity: pay would post to the wrong one.
    for (const [i, n] of ["A", "B"].entries()) {
      await sql(`INSERT INTO ledger_entities (id, company_id, code, name,
        mode, fiscal_year_start_month, created_by, created_at)
        VALUES ($1, $2, $3, $3, 'sub-ledger', 1, $4, $5)`,
      [`00000000-0000-4000-8000-00000000e00${i}`, s.companyId, n,
        s.owner.userId, AT]);
    }
    const may = await make("may-1", 2026, 5);
    const refused = await as(owner2, "POST",
      `/v1/pay-runs/${may.body.id}/approve`);
    expect(refused.status).toBe(409);
    expect(code(refused)).toBe("LEDGER_ENTITY_REQUIRED");
    expect((await as(s.hr, "GET", `/v1/pay-runs/${may.body.id}`)).body
      .status).toBe("draft");
    await as(s.hr, "POST", `/v1/pay-runs/${may.body.id}/void`);
    await sql("UPDATE ledger_entities SET active = false WHERE code = 'B'");

    // Typed one-offs are listed for the second person, and the audit
    // line says they were shown (count only, never an amount).
    const bonus = { employeeId: s.emp.report, oneOffs: [{ code: "bonus",
      label: "Bonus", amount: "500.00", sifBucket: "otherAllowances" }] };
    const jun = await make("jun-1", 2026, 6, { entries: [bonus] });
    expect(jun.status, jun.text).toBe(201);
    expect(jun.body.attention).toContainEqual({ code: "ONE_OFFS_TYPED",
      level: "review", count: 1, amount: "500.00" });
    expect((await as(owner2, "POST", `/v1/pay-runs/${jun.body.id}/approve`))
      .status).toBe(200);
    const listed = await audit("pay-run.one-offs.listed");
    expect(listed).toEqual([{ oneOffs: 1 }]);
    expect((await audit("pay-run.approved")).at(-1)).toMatchObject(
      { oneOffs: 1, posted: true });

    // The same on a chain: shown when the second step signs.
    expect((await as(s.owner, "PUT", "/v1/pay-run-chain", { steps: [
      { who: "hr", mfaStepUp: false }, { who: "owner", mfaStepUp: true }] }))
      .status).toBe(200);
    const jul = await make("jul-1", 2026, 7, { entries: [bonus] });
    expect(jul.status, jul.text).toBe(201);
    expect((await as(owner2, "POST", `/v1/pay-runs/${jul.body.id}/sign-off`))
      .status).toBe(200);
    expect(await audit("pay-run.one-offs.listed")).toHaveLength(2);

    // A stop item stored on the run is met by every signer.
    const aug = await make("aug-1", 2026, 8);
    await sql(`UPDATE pay_runs SET attention = '[{"code":
      "ABSENCE_UNDECIDED","level":"stop","count":2}]'::jsonb
      WHERE id = $1`, [aug.body.id]);
    const stop = await as(owner2, "POST",
      `/v1/pay-runs/${aug.body.id}/sign-off`);
    expect(stop.status).toBe(409);
    expect(code(stop)).toBe("RUN_ABSENCE_UNDECIDED");
    expect(stop.body.error.detail.count).toBe("2");
    await as(s.hr, "POST", `/v1/pay-runs/${aug.body.id}/void`);

    // HR hears of a person held out of the file, a count and no name.
    const h = await as(s.owner, "POST", "/v1/employees", { number: "H-9",
      fullName: "Held Person", jobTitle: "Clerk", nationality: "IN",
      workerClass: "expat-full-time", joiningDate: "2019-01-01",
      labourPersonId: "77000000000009" });
    await as(s.owner, "PUT", `/v1/employees/${h.body.id}/salary`,
      { components: [{ code: "basic", label: "Basic", labelAr: null,
        amount: "2500.00", sifBucket: "fixed" }] });
    await seedAttendance(ctx.deps, s.companyId, { year: 2026, month: 9 },
      s.hr.userId);
    const sep = await make("sep-1", 2026, 9);
    expect(sep.status, sep.text).toBe(201);
    const note = async (u: SeedUser) => (await as(u, "GET",
      "/v1/me/notifications")).body.items.filter((n: { kind: string }) =>
      n.kind === "pay-run-attention");
    expect(await note(s.hr)).toHaveLength(1);
    expect(JSON.stringify(await note(s.hr))).not.toContain("Held Person");
    expect(await note(s.employee)).toHaveLength(0);
    expect(await note(s.manager)).toHaveLength(0);
    // Held people stop the file, not the sign-off; HR hears again then.
    expect(sep.body.attention).toContainEqual({ code: "HELD_PAYEES",
      level: "stop", count: 1 });
    const signed = await as(owner2, "POST",
      `/v1/pay-runs/${sep.body.id}/sign-off`);
    expect(signed.status, signed.text).toBe(200);
    expect(await note(s.hr)).toHaveLength(2);
  }, 240_000);
});

describe("HR's decision on an unexplained absence", () => {
  it("is versioned, audited by word, and for owner and HR only",
    async () => {
      const ctx = await makeApp({ start: NOW });
      const s = await seedCompany(ctx, "absence");
      const as = (u: SeedUser, m: string, p: string, b?: unknown) =>
        call(ctx.app, u.token, s.companyId, m, p, b);
      const body = { employeeId: s.emp.report, date: "2026-03-10",
        decision: "unpaid-leave" };
      for (const u of [s.manager, s.employee]) {
        expect((await as(u, "POST", "/v1/absence-decisions", body)).status)
          .toBe(403);
      }
      const one = await as(s.hr, "POST", "/v1/absence-decisions", body);
      expect(one.status, one.text).toBe(201);
      expect(one.body).toMatchObject({ version: 1, decision: "unpaid-leave",
        decidedBy: s.hr.userId });
      const two = await as(s.owner, "POST", "/v1/absence-decisions",
        { ...body, decision: "justified-leave" });
      expect(two.body.version).toBe(2);
      const outside = await as(s.hr, "POST", "/v1/absence-decisions",
        { ...body, date: "1999-01-01" });
      expect(outside.status).toBe(400);
      expect(code(outside)).toBe("VALIDATION_FAILED");
      const run = await postRun(ctx, s.hr, s, "abs-1", { period:
        { year: 2026, month: 3 }, entries: [] });
      const list = await as(s.hr, "GET",
        `/v1/pay-runs/${run.body.id}/unexplained-absences`);
      expect(list.status, list.text).toBe(200);
      expect(list.body.items).toEqual([]);
      const events = await ctx.deps.db.query<{ data: unknown }>(
        "SELECT data FROM audit_events WHERE action = 'pay-absence.decided'" +
        " ORDER BY seq");
      expect(events.map((e) => e.data)).toEqual([
        { absenceDecision: "unpaid-leave", version: 1 },
        { absenceDecision: "justified-leave", version: 2 }]);
    }, 120_000);
});
