import { OVERDUE_LABEL } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { postRun, seedCompany, type Seeded } from "./helpers/seed";
import { seedHeadcount } from "./helpers/seed-headcount";
import { ackAndApprove, setWps } from "./helpers/seed-owner";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

async function june(name: string, start = "2026-07-01T13:00:00.000Z") {
  const ctx = await makeApp({ start });
  const s = await seedCompany(ctx, name);
  await setWps(ctx, s);
  const run = await postRun(ctx, s.hr, s, "jun", { period: { year: 2026,
    month: 6 }, entries: [] });
  const ok = await ackAndApprove(ctx.app, s.owner, s.companyId,
    run.body.id);
  if (ok.status !== 200) throw new Error(ok.text);
  return { ctx, s };
}

const get = (ctx: Ctx, s: Seeded, q: string) => call(ctx.app, s.hr.token,
  s.companyId, "GET", `/v1/deadlines${q}`);
const row = (r: any, id: string) =>
  r.body.items.find((d: any) => d.id === id);

describe("deadline calendar", () => {
  it("wps_overdue_uses_dubai_date (Review Focus 5)", async () => {
    const { ctx, s } = await june("dlwps");
    const q = "?from=2026-06-01&to=2026-07-31";
    ctx.clock.now = new Date("2026-07-01T19:59:00Z");
    const a = row(await get(ctx, s, q), "wps-salary:2026-06");
    expect([a.status, a.dueDate, a.alertFrom]).toEqual(["due-soon",
      "2026-07-01", "2026-07-02"]);
    expect(a.rule.rules[0].status).toBe("secondary");
    ctx.clock.now = new Date("2026-07-01T20:00:00Z");
    const b = row(await get(ctx, s, q), "wps-salary:2026-06");
    expect([b.status, b.statusLabel]).toEqual(["overdue", OVERDUE_LABEL]);
    const put = await call(ctx.app, s.hr.token, s.companyId, "PUT",
      "/v1/filings/wps-salary/2026/6", { doneOn: "2026-07-01" });
    expect(put.status, put.text).toBe(200);
    const c = row(await get(ctx, s, q), "wps-salary:2026-06");
    expect([c.status, c.doneOn]).toEqual(["done", "2026-07-01"]);
    const early = await get(ctx, s, "?from=2026-01-01&to=2026-05-31");
    expect(early.body.items.filter((d: any) => d.kind === "wps-salary"))
      .toEqual([]);
  });

  it("gpssa_rows_only_with_nationals", async () => {
    const { ctx, s } = await june("dlgpssa");
    const q = "?from=2026-07-01&to=2026-07-31";
    expect(row(await get(ctx, s, q), "gpssa-contribution:2026-06"))
      .toBeUndefined();
    await call(ctx.app, s.hr.token, s.companyId, "POST", "/v1/employees",
      { number: "N-1", fullName: "National", jobTitle: "Clerk",
        nationality: "AE", workerClass: "uae-national",
        joiningDate: "2020-01-01" });
    const g = row(await get(ctx, s, q), "gpssa-contribution:2026-06");
    expect([g.dueDate, g.rule.rules[0].status]).toEqual(["2026-07-15",
      "official"]);
  });

  it("emiratisation_dates_from_plan7_pack", async () => {
    const ctx = await makeApp({ start: "2026-07-01T08:00:00.000Z" });
    const s = await seedCompany(ctx, "dlemir");
    const q = "?from=2026-07-01&to=2026-12-31";
    const none = await get(ctx, s, q);
    expect(none.body.items.filter((d: any) =>
      d.kind === "emiratisation-checkpoint")).toEqual([]);
    await seedHeadcount(ctx, s, 60, { nationals: 1, skilled: 60 });
    const r = await get(ctx, s, q);
    const e = r.body.items.filter((d: any) =>
      d.kind === "emiratisation-checkpoint");
    expect(e.map((d: any) => [d.dueDate, d.status])).toEqual(
      [["2026-12-31", "info"]]);
  });

  it("filing_amount_only_for_gpssa; range and ICS", async () => {
    const { ctx, s } = await june("dlfile");
    const bad = await call(ctx.app, s.hr.token, s.companyId, "PUT",
      "/v1/filings/wps-salary/2026/6", { doneOn: "2026-07-01",
        amountDue: "10.00" });
    expect([bad.status, bad.body.error.code]).toEqual([422,
      "FILING_AMOUNT_NOT_ALLOWED"]);
    const ok = await call(ctx.app, s.hr.token, s.companyId, "PUT",
      "/v1/filings/gpssa/2026/6", { doneOn: "2026-07-14",
        amountDue: "1234.56" });
    expect(ok.body.amountDue).toBe("1234.56");
    const list = await call(ctx.app, s.owner.token, s.companyId, "GET",
      "/v1/filings?year=2026");
    expect(list.body.items.length).toBe(1);
    const audit = await call(ctx.app, s.owner.token, s.companyId, "GET",
      "/v1/audit-events?limit=50");
    expect(audit.text).toContain("filing.recorded");
    expect(audit.text).not.toContain("1234.56");
    const long = await get(ctx, s, "?from=2026-01-01&to=2027-03-01");
    expect(long.body.error.code).toBe("RANGE_TOO_LONG");
    const ics = await call(ctx.app, s.hr.token, s.companyId, "GET",
      "/v1/deadlines/ics?from=2026-06-01&to=2026-07-31");
    expect(ics.status).toBe(200);
    expect(ics.headers.get("content-type")).toMatch(/^text\/calendar/);
    expect(ics.text).toContain("BEGIN:VCALENDAR");
    const mgr = await call(ctx.app, s.manager.token, s.companyId, "GET",
      "/v1/deadlines/ics?from=2026-06-01&to=2026-07-31");
    expect(mgr.status).toBe(403);
  });
});
