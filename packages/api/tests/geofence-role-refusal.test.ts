import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { asUser, seedTime, type TimeSeed } from "./helpers/seed-time";
import { makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

/** Non-HR seats are refused (FORBIDDEN) on the geofence write routes. */
describe("geofence write routes refuse non-HR seats", () => {
  let ctx: Ctx;
  let s: Seeded;
  let t: TimeSeed;
  let recordId: string;
  let as: ReturnType<typeof asUser>;
  const profile = {
    workMode: "site", geofenceMode: "require",
    workSiteIds: [] as string[], wfhTracked: false, shiftWorker: false,
  };
  const path = () => `/v1/employees/${s.emp.report}/time-profile`;

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "geo-refuse");
    t = await seedTime(ctx, s);
    as = asUser(ctx, s);
    // A real attendance record for the correction route to target.
    const rec = await as(s.employee, "POST", "/v1/attendance/clock-in",
      { method: "web" });
    expect(rec.status, rec.text).toBe(201);
    recordId = rec.body.id;
  });

  const roles = ["manager", "employee"] as const;

  for (const role of roles) {
    it(`POST /v1/time/work-sites: ${role} gets 403 FORBIDDEN`, async () => {
      const r = await as(s[role], "POST", "/v1/time/work-sites",
        { name: "Site Refused", point: { lat: 1.5, lng: 1.5 },
          radiusM: 200 });
      expect(r.status, r.text).toBe(403);
      expect(r.body.error.code).toBe("FORBIDDEN");
    });

    it(`PATCH /v1/time/work-sites/{id}: ${role} gets 403 FORBIDDEN`,
      async () => {
        const r = await as(s[role], "PATCH",
          `/v1/time/work-sites/${t.siteId}`, { name: "Renamed" });
        expect(r.status, r.text).toBe(403);
        expect(r.body.error.code).toBe("FORBIDDEN");
      });

    it(`PUT /v1/employees/{id}/time-profile: ${role} gets 403 FORBIDDEN`,
      async () => {
        const r = await as(s[role], "PUT", path(),
          { ...profile, workSiteIds: [t.siteId] });
        expect(r.status, r.text).toBe(403);
        expect(r.body.error.code).toBe("FORBIDDEN");
      });

    it(`PUT /v1/attendance/{id}: ${role} gets 403 FORBIDDEN`,
      async () => {
        const r = await as(s[role], "PUT", `/v1/attendance/${recordId}`, {
          clockIn: "2026-03-01T05:00:00.000Z",
          clockOut: "2026-03-01T13:00:00.000Z", note: "role probe" });
        expect(r.status, r.text).toBe(403);
        expect(r.body.error.code).toBe("FORBIDDEN");
      });
  }
});
