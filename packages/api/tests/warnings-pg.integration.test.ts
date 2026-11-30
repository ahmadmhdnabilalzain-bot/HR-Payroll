import { afterAll, describe, expect, it } from "vitest";
import { ADMIN_URL, closeAll, freshPgPair } from "./helpers/pg-env";
import { member, seedCompany } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

const statuses = (rs: { status: number }[]) =>
  rs.map((r) => r.status).sort((a, b) => a - b);

const SETTINGS = (v: number) => ({
  rules: [
    { id: "late", enabled: false, threshold: 3, windowDays: 30 },
    { id: "absence", enabled: false, threshold: 1, windowDays: 30 },
    { id: "short", enabled: false, threshold: 3, windowDays: 30 }],
  ladder: ["caution", "warning"], ladderDays: 365, standardMinutes: 480,
  discoverDays: 30, imposeDays: 60,
  templates: { caution: null, warning: null }, expectedVersion: v });

/**
 * Warnings and day justifications on real PostgreSQL, as the
 * non-superuser runtime role (row level security in force): the
 * races pglite cannot show, and isolation between two companies.
 */
describe.skipIf(!ADMIN_URL)("warnings on real PostgreSQL", () => {
  afterAll(closeAll);

  it("two bookings of one date at once: one case, one 409", async () => {
    const { db, admin } = await freshPgPair(6);
    const ctx = await makeApp({ db });
    const s = await seedCompany(ctx, "warnrace");
    const book = () => call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/warning-cases", { employeeId: s.emp.report, ruleId: "manual",
        evidence: ["2026-02-02"], decision: "book" });
    const rs = await Promise.all([book(), book(), book()]);
    expect(statuses(rs)).toEqual([201, 409, 409]);
    expect(rs.find((r) => r.status === 409)!.body.error.code)
      .toBe("WARNING_EVIDENCE_USED");
    const rows = await admin.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM warning_cases WHERE company_id = $1",
      [s.companyId]);
    expect(rows[0]!.n).toBe(1);
  });

  it("references are numbered without gaps or repeats", async () => {
    const { db, admin } = await freshPgPair(6);
    const ctx = await makeApp({ db });
    const s = await seedCompany(ctx, "warnnum");
    const book = (i: number) => call(ctx.app, s.hr.token, s.companyId,
      "POST", "/v1/warning-cases", { employeeId: s.emp.report,
        ruleId: "manual", evidence: [`2026-02-0${i}`],
        decision: "book" });
    const rs = await Promise.all([1, 2, 3, 4].map(book));
    expect(statuses(rs)).toEqual([201, 201, 201, 201]);
    const refs = (await admin.query<{ reference: string }>(
      `SELECT reference FROM warning_cases WHERE company_id = $1
       ORDER BY reference`, [s.companyId])).map((r) => r.reference);
    expect(refs).toEqual(["WRN-2026-0001", "WRN-2026-0002",
      "WRN-2026-0003", "WRN-2026-0004"]);
  });

  it("sign off and take back at once: they queue on the case", async () => {
    const { db } = await freshPgPair(6);
    const ctx = await makeApp({ db });
    const s = await seedCompany(ctx, "warnqueue");
    const c = await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/warning-cases", { employeeId: s.emp.report, ruleId: "manual",
        evidence: ["2026-02-02"], decision: "book" });
    await call(ctx.app, s.hr.token, s.companyId, "POST",
      `/v1/warning-cases/${c.body.id}/statement`, { text: "Heard" });
    const issue = () => call(ctx.app, s.hr.token, s.companyId, "POST",
      `/v1/warning-cases/${c.body.id}/issue`);
    const rs = await Promise.all([issue(), issue()]);
    expect(statuses(rs)).toEqual([200, 409]);
    const g = await call(ctx.app, s.hr.token, s.companyId, "GET",
      `/v1/warning-cases/${c.body.id}`);
    expect(g.body.events.filter((e: { kind: string }) =>
      e.kind === "issued")).toHaveLength(1);
  });

  it("two settings saves from one version: one wins, one 409",
    async () => {
      const { db } = await freshPgPair(6);
      const ctx = await makeApp({ db });
      const s = await seedCompany(ctx, "warnset");
      const save = () => call(ctx.app, s.hr.token, s.companyId, "PUT",
        "/v1/warning-settings", SETTINGS(0));
      const rs = await Promise.all([save(), save()]);
      expect(statuses(rs)).toEqual([200, 409]);
      const g = await call(ctx.app, s.hr.token, s.companyId, "GET",
        "/v1/warning-settings");
      expect(g.body.version).toBe(1);
    });

  it("one day justified twice at once: one record, one 409", async () => {
    const { db, admin } = await freshPgPair(6);
    const ctx = await makeApp({ db });
    const s = await seedCompany(ctx, "warnjust");
    const send = () => call(ctx.app, s.employee.token, s.companyId, "POST",
      "/v1/day-justifications", { date: "2026-02-02",
        factKind: "absence", reason: "A reason" });
    const rs = await Promise.all([send(), send(), send()]);
    expect(statuses(rs)).toEqual([201, 409, 409]);
    const rows = await admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM day_justifications
       WHERE company_id = $1`, [s.companyId]);
    expect(rows[0]!.n).toBe(1);
  });

  it("a second company reads nothing of the first (row security)",
    async () => {
      const { db, admin } = await freshPgPair(6);
      const ctx = await makeApp({ db });
      const a = await seedCompany(ctx, "warniso-a");
      const b = await seedCompany(ctx, "warniso-b");
      const c = await call(ctx.app, a.hr.token, a.companyId, "POST",
        "/v1/warning-cases", { employeeId: a.emp.report,
          ruleId: "manual", evidence: ["2026-02-02"], decision: "book" });
      expect(c.status, c.text).toBe(201);
      const peek = await call(ctx.app, b.hr.token, b.companyId, "GET",
        `/v1/warning-cases/${c.body.id}`);
      expect(peek.status).toBe(404);
      const list = await call(ctx.app, b.hr.token, b.companyId, "GET",
        "/v1/warning-cases");
      expect(list.body.items).toEqual([]);
      // The header cannot be swapped for the first company's id.
      const cross = await call(ctx.app, b.hr.token, a.companyId, "GET",
        "/v1/warning-cases");
      expect(cross.status).toBe(403);
      const all = await admin.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM warning_cases");
      expect(all[0]!.n).toBe(1);
    });

  it("the HR seat of a case's own person cannot sign it off", async () => {
    const { db } = await freshPgPair(6);
    const ctx = await makeApp({ db });
    const s = await seedCompany(ctx, "warnsod");
    const hr2 = await member(ctx, s.owner, s.companyId,
      "hr2.warnsod@example.com", "hr", s.emp.report2);
    const c = await call(ctx.app, s.owner.token, s.companyId, "POST",
      "/v1/warning-cases", { employeeId: s.emp.report2,
        ruleId: "manual", evidence: ["2026-02-02"], decision: "book" });
    expect(c.status, c.text).toBe(201);
    await call(ctx.app, hr2.token, s.companyId, "POST",
      `/v1/warning-cases/${c.body.id}/statement`, { text: "Mine" });
    const own = await call(ctx.app, hr2.token, s.companyId, "POST",
      `/v1/warning-cases/${c.body.id}/issue`);
    expect(own.body.error.code).toBe("SOD_VIOLATION");
  });
});
