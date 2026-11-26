import { beforeAll, describe, expect, it } from "vitest";
import { importWorld, sql, type Ctx } from "./helpers/import-world";
import type { Seeded } from "./helpers/seed";
import { call } from "./helpers/test-app";

const ALL = { allStaff: true, departmentIds: [], employeeIds: [],
  roles: [] };

describe("intranet news", () => {
  let ctx: Ctx;
  let s: Seeded;
  let d1 = "";
  beforeAll(async () => {
    ({ ctx, s } = await importWorld("news"));
    d1 = (await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/departments", { name: "D1" })).body.id;
    await call(ctx.app, s.hr.token, s.companyId, "PATCH",
      `/v1/employees/${s.emp.report}`, { departmentId: d1 });
  });
  const as = (token: string, method: string, path: string, body?: unknown) =>
    call(ctx.app, token, s.companyId, method, `/v1/intranet/news${path}`,
      body);
  const draft = async (title: string, extra: object = {}) => {
    const r = await as(s.hr.token, "POST", "", { title, body: "Hello",
      audience: ALL, pinned: false, ...extra });
    expect(r.status, r.text).toBe(201);
    return r.body.id as string;
  };
  const ids = async (token: string) =>
    (await as(token, "GET", "")).body.items.map((p: { id: string }) => p.id);

  it("drafts are hidden; publish to a department; withdraw", async () => {
    const id = await draft("Office move", { audience: { ...ALL,
      allStaff: false, departmentIds: [d1] } });
    expect(await ids(s.employee.token)).not.toContain(id);
    expect((await as(s.employee.token, "GET", `/${id}`)).status).toBe(404);
    const p = await as(s.hr.token, "POST", `/${id}/publish`);
    expect(p.body.status).toBe("published");
    expect((await as(s.employee.token, "GET", `/${id}`)).status).toBe(200);
    expect((await as(s.manager.token, "GET", `/${id}`)).status).toBe(404);
    expect((await as(s.employee.token, "GET", "")).body.items[0].audience)
      .toBeNull();
    const again = await as(s.hr.token, "POST", `/${id}/publish`);
    expect(again.body.error.code).toBe("POST_NOT_DRAFT");
    await as(s.hr.token, "POST", `/${id}/withdraw`);
    expect(await ids(s.employee.token)).not.toContain(id);
    const n = await sql(ctx, s.companyId, `SELECT count(*) AS n FROM
      notifications WHERE kind = 'intranet-news'`);
    expect(Number(n[0]!.n)).toBe(1);
  });

  it("links must be https; employees cannot write; pinned first",
    async () => {
      const bad = await as(s.hr.token, "POST", "", { title: "x",
        body: "[x](javascript:alert(1))", audience: ALL, pinned: false });
      expect(bad.status).toBe(422);
      expect(bad.body.error.code).toBe("INTRANET_LINK_INVALID");
      const emp = await as(s.employee.token, "POST", "", { title: "x",
        body: "y", audience: ALL, pinned: false });
      expect(emp.status).toBe(403);
      const a = await draft("Plain");
      const b = await draft("Pinned", { pinned: true });
      await as(s.hr.token, "POST", `/${b}/publish`);
      ctx.clock.advance(1000);
      await as(s.hr.token, "POST", `/${a}/publish`);
      const list = await ids(s.employee.token);
      expect(list[0]).toBe(b);
      const u = await as(s.hr.token, "PATCH", `/${a}`, { title: "Renamed" });
      expect(u.body.title).toBe("Renamed");
    });
});
