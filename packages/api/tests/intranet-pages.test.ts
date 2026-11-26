import { beforeAll, describe, expect, it } from "vitest";
import { importWorld, type Ctx } from "./helpers/import-world";
import type { Seeded } from "./helpers/seed";
import { call } from "./helpers/test-app";

const ALL = { allStaff: true, departmentIds: [], employeeIds: [],
  roles: [] };

describe("intranet pages", () => {
  let ctx: Ctx;
  let s: Seeded;
  beforeAll(async () => {
    ({ ctx, s } = await importWorld("pages"));
  });
  const as = (token: string, method: string, path: string, body?: unknown) =>
    call(ctx.app, token, s.companyId, method, `/v1/intranet/pages${path}`,
      body);
  const page = (slug: string, extra: object = {}) => as(s.hr.token, "POST",
    "", { slug, title: "Leave policy", body: "Annual leave carries over.",
      audience: ALL, isPolicy: true, status: "published", ...extra });

  it("versions, slugs, audiences and drafts", async () => {
    const c = await page("leave-policy");
    expect(c.status, c.text).toBe(201);
    expect(c.body.version).toBe(1);
    expect((await page("leave-policy")).body.error.code)
      .toBe("PAGE_SLUG_TAKEN");
    const u = await as(s.hr.token, "PATCH", "/leave-policy",
      { body: "Up to 5 days carry over." });
    expect(u.body.version).toBe(2);
    const v = await as(s.hr.token, "GET", "/leave-policy/versions");
    expect(v.body.items.map((x: { version: number }) => x.version))
      .toEqual([1, 2]);
    expect((await as(s.employee.token, "GET", "/leave-policy")).body.body)
      .toBe("Up to 5 days carry over.");
    await page("hr-only", { audience: { ...ALL, allStaff: false,
      roles: ["hr"] } });
    expect((await as(s.employee.token, "GET", "/hr-only")).status)
      .toBe(404);
    await page("draft-page", { status: "draft" });
    expect((await as(s.employee.token, "GET", "/draft-page")).status)
      .toBe(404);
    expect((await as(s.hr.token, "GET", "/draft-page")).status).toBe(200);
    const list = await as(s.employee.token, "GET", "");
    expect(list.body.items.map((p: { slug: string }) => p.slug))
      .toEqual(["leave-policy"]);
  });
});
