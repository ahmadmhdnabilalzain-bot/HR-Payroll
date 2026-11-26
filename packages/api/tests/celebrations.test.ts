import { describe, expect, it } from "vitest";
import { celebrationsBetween, type CelebrationPerson } from
  "../src/intranet/celebrations";
import { importWorld } from "./helpers/import-world";
import { call } from "./helpers/test-app";

const ON = { showAnniversaries: true, showBirthdays: true };
const p = (o: Partial<CelebrationPerson>): CelebrationPerson => ({
  employeeId: "e", fullName: "A", joiningDate: "2020-03-15",
  birthday: null, showBirthday: false, ...o });
const march = { from: "2026-03-01", to: "2026-03-31" };

describe("celebrationsBetween", () => {
  it("anniversaries of a year or more", () => {
    expect(celebrationsBetween([p({})], march, ON)).toEqual([{
      kind: "anniversary", employeeId: "e", fullName: "A",
      date: "2026-03-15", years: 6 }]);
    expect(celebrationsBetween([p({ joiningDate: "2026-03-01" })], march,
      ON)).toEqual([]);
    expect(celebrationsBetween([p({ joiningDate: "2020-01-05" })],
      { from: "2026-12-20", to: "2027-01-10" }, ON)
      .map((c) => c.date)).toEqual(["2027-01-05"]);
  });
  it("birthdays need the person's opt-in and the company setting", () => {
    const leap = p({ joiningDate: "2026-01-01",
      birthday: { month: 2, day: 29 }, showBirthday: true });
    const feb = { from: "2027-02-01", to: "2027-02-28" };
    expect(celebrationsBetween([leap], feb, ON).map((c) => c.date))
      .toEqual(["2027-02-28"]);
    expect(celebrationsBetween([{ ...leap, showBirthday: false }], feb, ON))
      .toEqual([]);
    expect(celebrationsBetween([leap], feb, { ...ON,
      showBirthdays: false })).toEqual([]);
  });
  it("a 63-day range is refused", async () => {
    const { ctx, s } = await importWorld("cele");
    const r = await call(ctx.app, s.employee.token, s.companyId, "GET",
      "/v1/intranet/celebrations?from=2026-03-01&to=2026-05-02");
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("VALIDATION_FAILED");
    const ok = await call(ctx.app, s.employee.token, s.companyId, "GET",
      "/v1/intranet/celebrations?from=2026-01-01&to=2026-01-31");
    expect(ok.status, ok.text).toBe(200);
  });
});
