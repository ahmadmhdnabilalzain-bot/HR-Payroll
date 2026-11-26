import { ANONYMITY_NOTE, TALENT_DEFAULTS } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { seedCrowd, type CrowdGroup } from "./helpers/seed-crowd";
import { addMember } from "./helpers/seed-hr";
import { must, talentHit } from "./helpers/seed-talent";
import { keepSessions } from "./helpers/seed-time";
import { call, makeApp } from "./helpers/test-app";

let ctx: Awaited<ReturnType<typeof makeApp>>;
let s: Seeded;
let hit: ReturnType<typeof talentHit>;
let crowd: CrowdGroup[] = [];

const QS = [{ id: "q1", text: "Recommend us?", kind: "enps" },
  { id: "q2", text: "Mood", kind: "scale-5" }];
const ANSWER = { answers: [{ questionId: "q1", value: 9 },
  { questionId: "q2", value: 4 }] };
const NONE = { allStaff: false, departmentIds: [], employeeIds: [],
  roles: [] };

async function setMin(n: number) {
  const cur = await must(hit(s.owner, "GET", "/v1/talent-settings"), 200);
  await must(hit(s.owner, "PUT", "/v1/talent-settings", {
    ...TALENT_DEFAULTS, ...cur, note: undefined, surveyMinGroupSize: n }),
  200);
}

async function survey(audience: unknown, extra: object = {}) {
  const v = await must(hit(s.hr, "POST", "/v1/surveys", { title: "Pulse",
    questions: QS, audience, ...extra }), 201);
  return v.id as string;
}

const respond = (token: string, id: string, body: unknown = ANSWER) =>
  call(ctx.app, token, s.companyId, "POST", `/v1/surveys/${id}/responses`,
    body);
const open = (id: string) => must(hit(s.hr, "POST",
  `/v1/surveys/${id}/open`), 200);
const close = (id: string) => must(hit(s.hr, "POST",
  `/v1/surveys/${id}/close`), 200);

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "survey");
  hit = talentHit(ctx, s);
  await setMin(3);
  crowd = await seedCrowd(ctx, s, [{ department: "D1", size: 4 },
    { department: "D2", size: 3 }, { department: "D3", size: 1 },
    { department: "E", size: 2 }]);
});

describe("pulse surveys", () => {
  let main = "";

  it("survey_results_closed_only", async () => {
    main = await survey({ ...NONE, departmentIds: crowd.slice(0, 3)
      .map((g) => g.departmentId) });
    await open(main);
    const early = await hit(s.hr, "GET", `/v1/surveys/${main}/results`);
    expect(early.status).toBe(409);
    expect(early.body.error.code).toBe("SURVEY_NOT_CLOSED");
  });

  it("survey_receipt_echoes_nothing", async () => {
    const r = await respond(crowd[0]!.tokens[0]!, main);
    expect(r.status, r.text).toBe(201);
    expect(r.body).toEqual({ received: true, note: ANONYMITY_NOTE });
  });

  it("survey_double_response_once", async () => {
    const t = crowd[0]!.tokens[1]!;
    const rs = await Promise.all([respond(t, main), respond(t, main)]);
    expect(rs.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(rs.find((r) => r.status === 409)!.body.error.code)
      .toBe("ALREADY_RESPONDED");
  });

  it("survey_answers_cover_all", async () => {
    const t = crowd[0]!.tokens[2]!;
    const missing = await respond(t, main, { answers: [ANSWER.answers[0]] });
    expect(missing.body.error.code).toBe("ANSWER_INVALID");
    const eleven = await respond(t, main, { answers: [
      { questionId: "q1", value: 11 }, { questionId: "q2", value: 3 }] });
    expect(eleven.body.error.code).toBe("ANSWER_INVALID");
  });

  it("survey_not_invited_404 and survey_owner_without_link_422",
    async () => {
      const r = await respond(crowd[3]!.tokens[0]!, main);
      expect(r.status).toBe(404);
      const o = await respond(s.owner.token, main);
      expect(o.status).toBe(422);
      expect(o.body.error.code).toBe("NO_EMPLOYEE_LINK");
      const g = await hit(s.employee, "GET", `/v1/surveys/${main}`);
      expect(g.status).toBe(404);
    });

  it("survey_joiner_after_open_404", async () => {
    const e = await must(hit(s.owner, "POST", "/v1/employees", {
      number: "J-9", fullName: "Late Joiner", jobTitle: "Clerk",
      nationality: "IN", workerClass: "expat-full-time",
      joiningDate: "2020-01-01", departmentId: crowd[0]!.departmentId }),
    201);
    const u = await addMember(ctx, s, "late.survey@example.com", "employee",
      e.id);
    const r = await respond(u.token, main);
    expect(r.status).toBe(404);
  });

  it("survey_results_by_team", async () => {
    for (const g of crowd.slice(0, 3)) {
      for (const t of g.tokens) await respond(t, main);
    }
    await close(main);
    const r = await must(hit(s.hr, "GET", `/v1/surveys/${main}/results`),
      200);
    expect(r).toMatchObject({ responseCount: 8, invitedCount: 8,
      responseRate: 100, minGroupSize: 3, hiddenGroupCount: 0 });
    expect(r.overall).not.toBeNull();
    expect(r.groups.map((x: { name: string; responseCount: number;
      mergedGroups: string[] }) => [x.name, x.responseCount,
      x.mergedGroups])).toEqual([["D1", 4, []],
      ["Other teams", 4, ["D2", "D3"]]]);
    const enps = r.overall.find((q: { questionId: string }) =>
      q.questionId === "q1").enps;
    expect(enps).toEqual({ promoters: 8, passives: 0, detractors: 0,
      score: 100 });
  });

  it("survey_small_survey_overall_hidden", async () => {
    const id = await survey({ ...NONE,
      departmentIds: [crowd[3]!.departmentId] });
    await open(id);
    for (const t of crowd[3]!.tokens) {
      expect((await respond(t, id)).status).toBe(201);
    }
    await close(id);
    const r = await must(hit(s.hr, "GET", `/v1/surveys/${id}/results`), 200);
    expect(r.overall).toBeNull();
    expect(r.groups).toEqual([]);
    expect(r.hiddenGroupCount).toBe(1);
  });

  it("survey_min_group_snapshot", async () => {
    await setMin(5);
    const id = await survey({ ...NONE,
      departmentIds: [crowd[0]!.departmentId] });
    await open(id);
    await setMin(3);
    await close(id);
    const r = await must(hit(s.hr, "GET", `/v1/surveys/${id}/results`), 200);
    expect(r.minGroupSize).toBe(5);
  });

  it("survey_closes_on_passed", async () => {
    const id = await survey({ ...NONE,
      departmentIds: [crowd[0]!.departmentId] }, { closesOn: "2026-03-01" });
    await open(id);
    await keepSessions(ctx);
    ctx.clock.now = new Date("2026-03-01T20:30:00.000Z");
    const r = await respond(crowd[0]!.tokens[0]!, id);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("SURVEY_NOT_OPEN");
  });

  it("survey_manager_no_results", async () => {
    const id = await survey({ ...NONE, allStaff: true });
    await open(id);
    const g = await must(hit(s.manager, "GET", `/v1/surveys/${id}`), 200);
    expect(g.audience).toBeNull();
    expect(g.invitedCount).toBeNull();
    expect(g.myStatus).toBe("not-responded");
    await close(id);
    const r = await hit(s.manager, "GET", `/v1/surveys/${id}/results`);
    expect(r.status).toBe(403);
  });

  it("survey_response_row_has_no_identity", async () => {
    const cols = async (t: string) => (await ctx.deps.db.query<{
      column_name: string }>(`SELECT column_name FROM
      information_schema.columns WHERE table_schema = current_schema()
      AND table_name = $1 ORDER BY ordinal_position`, [t]))
      .map((c) => c.column_name);
    expect(await cols("survey_responses")).toEqual(["id", "company_id",
      "survey_id", "group_key", "answers"]);
    expect(await cols("survey_participation")).toEqual(["company_id",
      "survey_id", "employee_id"]);
    const text = JSON.stringify(await ctx.deps.db.query(
      "SELECT * FROM survey_responses"));
    for (const g of crowd) {
      for (const e of g.employeeIds) expect(text).not.toContain(e);
    }
    expect(text).not.toContain(s.employee.userId);
    const acts = await ctx.deps.db.query<{ action: string }>(
      "SELECT action FROM audit_events WHERE action LIKE 'survey.%'");
    expect(acts.filter((a) => a.action.startsWith("survey.respon")))
      .toEqual([]);
  });
});
