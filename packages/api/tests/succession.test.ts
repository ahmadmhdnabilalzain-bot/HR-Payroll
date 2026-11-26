import { SUCCESSION_NOTE, SuccessionPlan } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { skillGaps } from "../src/talent/skill-gaps";
import { seedCompany, type Seeded } from "./helpers/seed";
import {
  seedTalent,
  talentHit,
  type TalentSeeded,
} from "./helpers/seed-talent";
import { makeApp } from "./helpers/test-app";

let ctx: Awaited<ReturnType<typeof makeApp>>;
let s: Seeded;
let t: TalentSeeded;
let hit: ReturnType<typeof talentHit>;
let planId = "";

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "succ");
  hit = talentHit(ctx, s);
  t = await seedTalent(ctx, s);
});

describe("succession readiness", () => {
  it("skill_gaps_pure", () => {
    const g = skillGaps([{ skillId: "excel", level: 4 },
      { skillId: "sql", level: 3 }], new Map([["excel", 4]]));
    expect(g).toEqual([{ skillId: "sql", required: 3, confirmed: null }]);
    expect(skillGaps([{ skillId: "a", level: 4 }], new Map([["a", 2]])))
      .toEqual([{ skillId: "a", required: 4, confirmed: 2 }]);
  });

  it("succession_coverage", async () => {
    const c = await hit(s.hr, "POST", "/v1/succession-plans", {
      title: "Team lead", incumbentEmployeeId: s.emp.manager,
      requiredSkills: [{ skillId: t.skillId, level: 4 }],
      candidates: [{ employeeId: s.emp.report,
        readiness: "ready-1-2-years" }] });
    expect(c.status, c.text).toBe(201);
    planId = c.body.id;
    expect(c.body.coverage).toBe("at-risk");
    expect(c.body.incumbent.employeeId).toBe(s.emp.manager);
    expect(c.body.candidates[0].gaps).toEqual([{ skillId: t.skillId,
      required: 4, confirmed: null }]);
    const u = await hit(s.hr, "PATCH", `/v1/succession-plans/${planId}`,
      { candidates: [{ employeeId: s.emp.report, readiness: "ready-now" }] });
    expect(u.status, u.text).toBe(200);
    expect(u.body.coverage).toBe("covered");
  });

  it("succession_candidate_is_incumbent_422", async () => {
    const r = await hit(s.hr, "POST", "/v1/succession-plans", {
      title: "Bad", incumbentEmployeeId: s.emp.manager, requiredSkills: [],
      candidates: [{ employeeId: s.emp.manager, readiness: "ready-now" }] });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("CANDIDATE_INVALID");
    const twice = await hit(s.hr, "POST", "/v1/succession-plans", {
      title: "Bad", requiredSkills: [], candidates: [
        { employeeId: s.emp.report, readiness: "ready-now" },
        { employeeId: s.emp.report, readiness: "ready-later" }] });
    expect(twice.status).toBe(422);
  });

  it("succession_owner_hr_only", async () => {
    const l = await hit(s.manager, "GET", "/v1/succession-plans");
    expect(l.status).toBe(403);
    const g = await hit(s.manager, "GET", `/v1/succession-plans/${planId}`);
    expect(g.status).toBe(403);
  });

  it("succession_candidates_sealed", async () => {
    const rows = await ctx.deps.db.query("SELECT * FROM succession_plans");
    const text = JSON.stringify(rows);
    expect(text).not.toContain("READINESS-SENTINEL");
    expect(text).not.toContain("ready-now");
    const r = await hit(s.hr, "GET", `/v1/succession-plans/${t.successionId}`);
    expect(r.body.candidates[0].note).toBe("READINESS-SENTINEL");
  });

  it("succession_note_text", async () => {
    const r = await hit(s.owner, "GET", `/v1/succession-plans/${planId}`);
    expect(r.body.note).toBe(SUCCESSION_NOTE);
    expect(Object.keys(SuccessionPlan.shape).filter((k) => /score/i.test(k)))
      .toEqual([]);
  });
});
