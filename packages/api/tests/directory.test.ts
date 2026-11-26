import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { importWorld, type Ctx } from "./helpers/import-world";
import { SENTINELS, type Seeded } from "./helpers/seed";
import { call } from "./helpers/test-app";

describe("directory", () => {
  let ctx: Ctx;
  let s: Seeded;
  beforeAll(async () => {
    ({ ctx, s } = await importWorld("dir"));
    await call(ctx.app, s.hr.token, s.companyId, "PATCH",
      `/v1/employees/${s.emp.report}`, { email: "two@example.com",
        jobTitle: "Engineer" });
    await call(ctx.app, s.hr.token, s.companyId, "PATCH",
      `/v1/employees/${s.emp.outsider}`, { lastWorkingDate: "2026-01-31" });
  });
  const dir = (q = "") => call(ctx.app, s.employee.token, s.companyId,
    "GET", `/v1/directory${q}`);
  const mine = (body: unknown) => call(ctx.app, s.employee.token,
    s.companyId, "PUT", "/v1/me/directory-prefs", body);
  const entry = async (id: string) => (await dir()).body.items
    .find((e: { employeeId: string }) => e.employeeId === id);

  it("lists active staff without protected fields", async () => {
    const r = await dir();
    expect(r.status).toBe(200);
    const ids = r.body.items.map((e: { employeeId: string }) =>
      e.employeeId);
    expect(ids).not.toContain(s.emp.outsider);
    for (const t of Object.values(SENTINELS)) {
      for (const x of [t.salary, t.iban, t.labour, t.eid]) {
        expect(r.text).not.toContain(x);
      }
    }
  });

  it("phone and email follow the person's own choice", async () => {
    expect((await entry(s.emp.report)).workPhone).toBeNull();
    expect((await entry(s.emp.report)).email).toBe("two@example.com");
    const p = await mine({ showEmail: false, showPhone: true,
      workPhone: "+971 4 123 4567", showBirthday: false, birthday: null });
    expect(p.status, p.text).toBe(200);
    expect((await entry(s.emp.report)).workPhone).toBe("+971 4 123 4567");
    expect((await entry(s.emp.report)).email).toBeNull();
    const own = await call(ctx.app, s.hr.token, s.companyId, "GET",
      "/v1/me/directory-prefs");
    expect(own.body.error.code).toBe("NO_EMPLOYEE_LINK");
  });

  it("q matches the job title", async () => {
    const r = await dir("?q=engineer");
    expect(r.body.items.map((e: { employeeId: string }) => e.employeeId))
      .toEqual([s.emp.report]);
  });

  it("the serializer reads no protected column", () => {
    const text = readFileSync(join(import.meta.dirname, "..", "src",
      "intranet", "directory.ts"), "utf8");
    for (const col of ["salary", "iban", "labour_person", "emirates_id",
      "date_of_birth"]) expect(text).not.toContain(col);
  });
});
