import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { asUser, seedTime, type TimeSeed } from "./helpers/seed-time";
import { makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const deg = (m: number) => m / 6371008.8 * 180 / Math.PI;
const IN = "/v1/attendance/clock-in";
const OUT = "/v1/attendance/clock-out";

/** Ruling 12: record and flag by default; the company setting refuses. */
describe("clock-in outside the site: company refusal setting", () => {
  let ctx: Ctx;
  let s: Seeded;
  let t: TimeSeed;
  let as: ReturnType<typeof asUser>;
  const profile = (geofenceMode: string) =>
    as(s.hr, "PUT", `/v1/employees/${s.emp.report}/time-profile`, {
      workMode: "site", geofenceMode, workSiteIds: [t.siteId],
      wfhTracked: false, shiftWorker: false });
  const refuse = (on: boolean) =>
    as(s.hr, "PUT", "/v1/time/settings", { refuseOutsideSite: on });
  const far = { lat: 1.5 + deg(2000), lng: 1.5, accuracyM: 10 };
  const near = { lat: 1.5 + deg(50), lng: 1.5, accuracyM: 10 };
  const clockIn = (body: unknown) => as(s.employee, "POST", IN, body);
  const clockOut = async () => {
    ctx.clock.advance(60_000);
    await as(s.employee, "POST", OUT);
    ctx.clock.advance(60_000);
  };
  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "refuse");
    t = await seedTime(ctx, s);
    as = asUser(ctx, s);
  });
  beforeEach(() => ctx.clock.advance(3_600_000));

  it("the setting is off by default and is readable", async () => {
    const r = await as(s.hr, "GET", "/v1/time/settings");
    expect(r.status, r.text).toBe(200);
    expect(r.body.refuseOutsideSite).toBe(false);
  });

  it("by default an outside clock-in is accepted and flagged", async () => {
    await refuse(false);
    await profile("require");
    const r = await clockIn({ method: "web", location: far });
    expect(r.status, r.text).toBe(201);
    expect(r.body.exception).toBe("outside-geofence");
    await clockOut();
  });

  it("with the setting on, an outside clock-in is refused", async () => {
    await refuse(true);
    await profile("require");
    const r = await clockIn({ method: "web", location: far });
    expect(r.status, r.text).toBe(422);
    expect(r.body.error.code).toBe("OUTSIDE_SITE_REFUSED");
    expect(JSON.stringify(r.body)).not.toMatch(/lat|lng|1\.5/);
  });

  it("with the setting on, no location is refused too", async () => {
    await refuse(true);
    await profile("record");
    const r = await clockIn({ method: "web", locationDecision: "declined" });
    expect(r.status, r.text).toBe(422);
    expect(r.body.error.code).toBe("OUTSIDE_SITE_REFUSED");
  });

  it("with the setting on, an inside clock-in is accepted", async () => {
    await refuse(true);
    await profile("require");
    const r = await clockIn({ method: "web", location: near });
    expect(r.status, r.text).toBe(201);
    expect(r.body.exception).toBeNull();
    await clockOut();
  });

  it("geofence off never refuses, even with the setting on", async () => {
    await refuse(true);
    await profile("off");
    const r = await clockIn({ method: "web", location: far });
    expect(r.status, r.text).toBe(201);
    expect(r.body.geofence.result).toBe("not-applied");
    await clockOut();
    await refuse(false);
  });
});
