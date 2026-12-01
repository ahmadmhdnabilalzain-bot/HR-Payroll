import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const P = "/v1/attendance/device-punches";

/**
 * A punch counts for a person only from their joining date to their
 * last working date, both days included (Dubai days). The manual match
 * and the reader sync share one guard, so the match route is the place
 * to prove it: a refused match writes no attendance row.
 */
describe("punches and the employment span", () => {
  let ctx: Ctx;
  let s: Seeded;
  let n = 0;
  const as = (method: string, path: string, body?: unknown) =>
    call(ctx.app, s.hr.token, s.companyId, method, path, body);
  const setDates = (id: string, joining: string,
    last: string | null) => ctx.deps.db.query(
    `UPDATE employees SET joining_date = $2, last_working_date = $3
     WHERE id = $1`, [id, joining, last]);
  const attendanceOf = async (id: string) => (await ctx.deps.db.query<
    { n: number }>("SELECT count(*)::int AS n FROM attendance " +
    "WHERE employee_id = $1", [id]))[0]!.n;
  /** A fresh punch from a new badge, at the given UTC instant. */
  const punchAt = async (at: string) => {
    n += 1;
    const badge = `88${String(n).padStart(2, "0")}`;
    const r = await as("POST", P, { punches: [{ deviceCode: "NG-SPAN-01",
      badge, at, direction: "in" }] });
    expect(r.status, r.text).toBe(201);
    return r.body.items[0].id as string;
  };
  const match = (punchId: string, employeeId: string) =>
    as("POST", `${P}/${punchId}/match`, { employeeId });

  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-03-02T06:00:00.000Z" });
    s = await seedCompany(ctx, "span");
  });

  it("a punch on the day after the last working date is refused", async () => {
    const id = s.emp.report;
    await setDates(id, "2019-01-01", "2026-03-02");
    const after = await punchAt("2026-03-03T06:00:00.000Z"); // 10:00 Dubai
    const r = await match(after, id);
    expect(r.status, r.text).toBe(422);
    expect(r.body.error.code).toBe("PUNCH_OUTSIDE_EMPLOYMENT");
    expect(r.body.error.message).toBe("after last working date");
    expect(await attendanceOf(id)).toBe(0);
    const still = await as("GET", `${P}?status=awaiting-match`);
    expect(still.body.items.map((x: { id: string }) => x.id))
      .toContain(after);
  });

  it("a punch on the last working date still matches", async () => {
    const id = s.emp.report;
    const last = await punchAt("2026-03-02T06:00:00.000Z"); // 10:00 Dubai
    const r = await match(last, id);
    expect(r.status, r.text).toBe(200);
    expect(await attendanceOf(id)).toBe(1);
  });

  it("a punch before the joining date is refused, the joining day allowed",
    async () => {
      const id = s.emp.report2;
      await setDates(id, "2026-03-04", null);
      const early = await punchAt("2026-03-02T06:00:00.000Z");
      const r = await match(early, id);
      expect(r.status).toBe(422);
      expect(r.body.error.message).toBe("before start date");
      expect(await attendanceOf(id)).toBe(0);
      // 04 March, 00:30 in Dubai: the joining day itself.
      const joining = await punchAt("2026-03-03T20:30:00.000Z");
      expect((await match(joining, id)).status).toBe(200);
      expect(await attendanceOf(id)).toBe(1);
    });

  it("a re-hire is a new span: punches match again from the new start",
    async () => {
      // The manager leaves on 4 March, then is hired again from the 10th.
      const id = s.emp.manager;
      await setDates(id, "2019-01-01", "2026-03-04");
      await setDates(id, "2026-03-10", null);
      const before = await punchAt("2026-03-05T06:00:00.000Z");
      expect((await match(before, id)).status).toBe(422);
      const again = await punchAt("2026-03-11T06:00:00.000Z");
      expect((await match(again, id)).status).toBe(200);
    });
});
