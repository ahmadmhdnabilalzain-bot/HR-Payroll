import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import {
  seedTalent,
  talentHit,
  type TalentSeeded,
} from "./helpers/seed-talent";
import { makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
let ctx: Ctx;
let s: Seeded;
let t: TalentSeeded;
let hit: ReturnType<typeof talentHit>;
let early = 0;

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "skills");
  hit = talentHit(ctx, s);
  const w = await hit(s.hr, "POST", "/v1/skills", { name: "Word" });
  const r = await hit(s.employee, "PUT",
    `/v1/employees/${s.emp.report}/skills/${w.body.id}`, { selfLevel: 3 });
  early = r.status;
  expect(r.body.error.code).toBe("SKILL_SCALE_NOT_SET");
  t = await seedTalent(ctx, s);
});

const put = (who: "employee" | "manager" | "hr", emp: string,
  body: unknown) => hit(s[who], "PUT",
  `/v1/employees/${emp}/skills/${t.skillId}`, body);

describe("skills matrix", () => {
  it("skill_level_needs_scale", () => {
    expect(early).toBe(422);
  });

  it("skill_self_vs_confirmed", async () => {
    const a = await put("employee", s.emp.report, { selfLevel: 3 });
    expect(a.status, a.text).toBe(200);
    expect(a.body.selfLevel).toBe(3);
    const b = await put("employee", s.emp.report, { confirmedLevel: 5 });
    expect(b.status).toBe(403);
    const c = await put("manager", s.emp.report, { confirmedLevel: 4 });
    expect(c.status, c.text).toBe(200);
    expect(c.body).toMatchObject({ selfLevel: 3, confirmedLevel: 4,
      confirmedBy: s.manager.userId });
    const d = await put("manager", s.emp.report, { selfLevel: 2 });
    expect(d.status).toBe(403);
    const e = await put("hr", s.emp.report, { confirmedLevel: 9 });
    expect(e.status).toBe(422);
    expect(e.body.error.code).toBe("RATING_NOT_IN_SCALE");
  });

  it("skill_manager_non_report_404", async () => {
    const r = await put("manager", s.emp.outsider, { confirmedLevel: 2 });
    expect(r.status).toBe(404);
  });

  it("skill_matrix_scoped", async () => {
    const m = await hit(s.manager, "GET", "/v1/skills-matrix");
    expect(m.status, m.text).toBe(200);
    expect(m.body.rows.map((r: { employeeId: string }) => r.employeeId)
      .sort()).toEqual([s.emp.manager, s.emp.report, s.emp.report2].sort());
    const e = await hit(s.employee, "GET", "/v1/skills-matrix");
    expect(e.body.rows.length).toBe(1);
    const lv = e.body.rows[0].levels.find((l: { skillId: string }) =>
      l.skillId === t.skillId);
    expect(lv).toEqual({ skillId: t.skillId, selfLevel: 3,
      confirmedLevel: 4 });
    expect(e.body.scale.length).toBe(5);
  });

  it("skill_name_unique", async () => {
    const r = await hit(s.hr, "POST", "/v1/skills", { name: "excel" });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("SKILL_NAME_TAKEN");
  });

  it("skill_retired_409", async () => {
    const k = await hit(s.hr, "POST", "/v1/skills", { name: "Old" });
    await hit(s.hr, "PATCH", `/v1/skills/${k.body.id}`,
      { status: "retired" });
    const r = await hit(s.employee, "PUT",
      `/v1/employees/${s.emp.report}/skills/${k.body.id}`, { selfLevel: 1 });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("SKILL_RETIRED");
  });

  it("skill_audit_has_no_level", async () => {
    const rows = await ctx.deps.db.query<{ data: unknown }>(
      "SELECT data FROM audit_events WHERE action = $1",
      ["employee.skill.updated"]);
    expect(rows.length).toBeGreaterThan(0);
    const text = JSON.stringify(rows);
    expect(text).not.toContain("selfLevel");
    expect(text).not.toContain("confirmedLevel");
  });
});
