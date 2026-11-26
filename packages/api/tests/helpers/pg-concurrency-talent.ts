import { expect, it } from "vitest";
import { seedCompany } from "./seed";
import {
  closeSeeded,
  FIVE_LEVELS,
  must,
  openCycle,
  SEED_PLAN,
  talentHit,
} from "./seed-talent";
import { call, makeApp } from "./test-app";
import type { DbPair } from "./test-db";

/** Plan 10 races that pglite cannot show (one transaction at a time). */
export function pgTalentConcurrencyCases(open: () => Promise<DbPair>)
  : void {
  it("bonus generated twice at once: one proposal per appraisal",
    async () => {
      const pair = await open();
      const ctx = await makeApp({ db: pair.db });
      const s = await seedCompany(ctx, "bonusrace");
      const hit = talentHit(ctx, s);
      const scale = await must(hit(s.hr, "POST", "/v1/rating-scales",
        { name: "Five", levels: FIVE_LEVELS }), 201);
      const c = await openCycle(ctx, s, scale.id);
      await closeSeeded(ctx, s, c.cycleId, c.appraisals);
      await must(hit(s.owner, "PUT",
        `/v1/appraisal-cycles/${c.cycleId}/bonus-plan`, SEED_PLAN), 200);
      const path = `/v1/appraisal-cycles/${c.cycleId}/bonus-proposals`;
      const rs = await Promise.all([1, 2].map(() =>
        hit(s.hr, "POST", path)));
      expect(rs.map((r) => r.status)).toEqual([200, 200]);
      const made = rs.map((r) => r.body.created.length).sort();
      expect(made).toEqual([0, c.appraisals.size]);
      const rows = await pair.admin.query(
        "SELECT 1 FROM bonus_proposals WHERE cycle_id = $1", [c.cycleId]);
      expect(rows.length).toBe(c.appraisals.size);
    });

  it("one survey answered twice at once: one response", async () => {
    const pair = await open();
    const ctx = await makeApp({ db: pair.db });
    const s = await seedCompany(ctx, "surveyrace");
    const hit = talentHit(ctx, s);
    const v = await must(hit(s.hr, "POST", "/v1/surveys", { title: "P",
      questions: [{ id: "q1", text: "Ok?", kind: "yes-no" }],
      audience: { allStaff: true, departmentIds: [], employeeIds: [],
        roles: [] } }), 201);
    await must(hit(s.hr, "POST", `/v1/surveys/${v.id}/open`), 200);
    const body = { answers: [{ questionId: "q1", value: 1 }] };
    const rs = await Promise.all([1, 2].map(() => call(ctx.app,
      s.employee.token, s.companyId, "POST",
      `/v1/surveys/${v.id}/responses`, body)));
    expect(rs.map((r) => r.status).sort()).toEqual([201, 409]);
    const rows = await pair.admin.query(
      "SELECT 1 FROM survey_responses WHERE survey_id = $1", [v.id]);
    expect(rows.length).toBe(1);
  });
}
