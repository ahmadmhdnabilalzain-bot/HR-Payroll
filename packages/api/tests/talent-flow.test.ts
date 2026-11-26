import { TALENT_DEFAULTS } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import {
  addOwner,
  postRun,
  salaryOf,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { seedCrowd } from "./helpers/seed-crowd";
import {
  addPeers,
  FIVE_LEVELS,
  must,
  openCycle,
  SEED_PLAN,
  seedTraining,
  talentHit,
  type Peer,
} from "./helpers/seed-talent";
import { fakePdf, makeApp, upload } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
type Hit = ReturnType<typeof talentHit>;

/** Peers can be paid too: salary, bank and labour id. */
async function payable(hit: Hit, s: Seeded, peers: Peer[]) {
  for (const [i, p] of peers.entries()) {
    await must(hit(s.owner, "PUT", `/v1/employees/${p.employeeId}/salary`,
      salaryOf("3000.00")), 200);
    await must(hit(s.owner, "PUT", `/v1/employees/${p.employeeId}/bank`, {
      routingCode: "803320101", iban: `AE5500000000000000000${i}${i}` }),
    200);
    await must(hit(s.owner, "PATCH", `/v1/employees/${p.employeeId}`,
      { labourPersonId: `0000000000009${i}` }), 200);
  }
}

async function okrs(hit: Hit, s: Seeded) {
  const period = { year: 2026, quarter: 1 };
  const o = await must(hit(s.hr, "POST", "/v1/objectives",
    { title: "Grow", level: "company", period }), 201);
  const g = await must(hit(s.employee, "POST", "/v1/goals",
    { title: "Calls" }), 201);
  const k = await must(hit(s.employee, "POST", "/v1/kpis", { title: "Calls",
    unit: "count", direction: "increase", baseline: "0", target: "10",
    objectiveId: o.id, goalId: g.id, period }), 201);
  await must(hit(s.employee, "POST", `/v1/kpis/${k.id}/readings`,
    { value: "5", asOf: "2026-03-01", checkInGoal: true }), 201);
  const goal = await must(hit(s.employee, "GET", `/v1/goals/${g.id}`), 200);
  expect(goal.lastCheckIn.progress).toBe(50);
}

async function appraisal(ctx: Ctx, hit: Hit, s: Seeded, peers: Peer[]) {
  const scale = await must(hit(s.hr, "POST", "/v1/rating-scales",
    { name: "Five", levels: FIVE_LEVELS }), 201);
  const c = await openCycle(ctx, s, scale.id);
  const a = c.appraisals.get(s.emp.report)!;
  await must(hit(s.manager, "PUT", `/v1/appraisals/${a}/peers`,
    { peerEmployeeIds: peers.map((p) => p.employeeId) }), 200);
  const review = (u: SeedUser, kind: string, rating: number,
    comment: string | null = null) => must(hit(u, "PUT",
    `/v1/appraisals/${a}/reviews/${kind}`, { submit: true,
      overallRating: rating, answers: [{ questionId: "q1", rating,
        comment }] }), 200);
  await review(s.employee, "self", 4);
  await review(s.manager, "manager", 4);
  for (const [i, p] of peers.entries()) {
    await review(p, "peer", 3, `PEER-SENTINEL-${i}`);
  }
  await must(hit(s.hr, "POST", `/v1/appraisal-cycles/${c.cycleId}/calibrate`,
    { copyManagerRatings: true }), 200);
  for (const [emp, id] of c.appraisals) {
    const reason = emp === s.emp.report ? "CALIB-SENTINEL" : "Agreed";
    await must(hit(s.hr, "PUT", `/v1/appraisals/${id}/final-rating`,
      { rating: emp === s.emp.report ? 4 : 3, reason }), 200);
  }
  await must(hit(s.owner, "POST", `/v1/appraisal-cycles/${c.cycleId}/close`),
    200);
  return c.cycleId;
}

async function bonus(ctx: Ctx, hit: Hit, s: Seeded, cycleId: string,
  owner2: SeedUser) {
  await must(hit(s.owner, "PUT", `/v1/appraisal-cycles/${cycleId}/bonus-plan`,
    SEED_PLAN), 200);
  const g = await must(hit(s.hr, "POST",
    `/v1/appraisal-cycles/${cycleId}/bonus-proposals`), 200);
  const p = g.created.find((x: { employee: { employeeId: string } }) =>
    x.employee.employeeId === s.emp.report);
  await must(hit(s.hr, "PATCH", `/v1/bonus-proposals/${p.id}`,
    { amount: "6666.01", reason: "Rounded" }), 200);
  await must(hit(owner2, "POST", `/v1/bonus-proposals/${p.id}/approve`),
    200);
  const inputs = await must(hit(s.hr, "GET",
    "/v1/bonus-pay-inputs?year=2026&month=4"), 200);
  const run = await postRun(ctx, s.hr, s, "flow-april", { period:
    { year: 2026, month: 4 }, entries: [inputs.items[0].entry] });
  expect(run.status, run.text).toBe(201);
  await must(hit(owner2, "POST", `/v1/pay-runs/${run.body.id}/approve`),
    200);
  const m = await must(hit(s.hr, "POST",
    `/v1/bonus-proposals/${p.id}/mark-included`,
    { payRunId: run.body.id }), 200);
  expect(m.status).toBe("included");
}

async function training(ctx: Ctx, hit: Hit, s: Seeded) {
  const t = await seedTraining(ctx, s);
  const a = await must(hit(s.hr, "POST", "/v1/training-assignments",
    { courseId: t.courseId, employeeIds: [s.emp.report] }), 201);
  await must(hit(s.employee, "PATCH",
    `/v1/training-assignments/${a.created[0].id}`,
    { status: "completed", completedOn: "2026-03-01" }), 200);
  const c = await must(hit(s.hr, "GET", "/v1/training-compliance"), 200);
  const row = c.rows.find((r: { employee: { employeeId: string } }) =>
    r.employee.employeeId === s.emp.report);
  expect(row.status).toBe("compliant");
}

async function policyAndKudos(ctx: Ctx, hit: Hit, s: Seeded) {
  const f = await upload(ctx.app, s.hr.token, s.companyId, "p.pdf",
    fakePdf("p"));
  const d = await must(hit(s.hr, "POST", "/v1/library", { title: "Code",
    category: "policy", fileId: f.id, requiresAck: true, audience: {
      allStaff: true, departmentIds: [], employeeIds: [], roles: [] } }),
  201);
  await must(hit(s.employee, "POST", `/v1/library/${d.id}/acknowledge`,
    { versionId: d.current.id }), 200);
  const due = await must(hit(s.employee, "GET",
    "/v1/me/acknowledgements-due"), 200);
  expect(due.items).toEqual([]);
  await must(hit(s.manager, "POST", "/v1/kudos", { recipientEmployeeIds:
    [s.emp.report], message: "KUDOS-FLOW thanks" }), 201);
}

async function survey(ctx: Ctx, hit: Hit, s: Seeded) {
  const crowd = await seedCrowd(ctx, s, [{ department: "Sales", size: 5 }]);
  const v = await must(hit(s.hr, "POST", "/v1/surveys", { title: "Pulse",
    questions: [{ id: "q1", text: "Recommend us?", kind: "enps" }],
    audience: { allStaff: false, departmentIds: [crowd[0]!.departmentId],
      employeeIds: [], roles: [] } }), 201);
  await must(hit(s.hr, "POST", `/v1/surveys/${v.id}/open`), 200);
  for (const [i, t] of crowd[0]!.tokens.entries()) {
    await must(hit({ token: t, userId: "", email: "" }, "POST",
      `/v1/surveys/${v.id}/responses`, { answers: [{ questionId: "q1",
        value: 3 + i }] }), 201);
  }
  await must(hit(s.hr, "POST", `/v1/surveys/${v.id}/close`), 200);
  const r = await must(hit(s.hr, "GET", `/v1/surveys/${v.id}/results`), 200);
  expect(r.responseCount).toBe(5);
  expect(r.overall[0].enps.detractors).toBe(4);
}

describe("talent flow", () => {
  it("talent_flow_end_to_end", async () => {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "tflow");
    const hit = talentHit(ctx, s);
    const owner2 = await addOwner(ctx, s);
    await must(hit(s.owner, "PUT", "/v1/talent-settings",
      { ...TALENT_DEFAULTS, version: 0 }), 200);
    await okrs(hit, s);
    const peers = await addPeers(ctx, s, 3, "flow");
    await payable(hit, s, peers);
    const cycleId = await appraisal(ctx, hit, s, peers);
    await bonus(ctx, hit, s, cycleId, owner2);
    await training(ctx, hit, s);
    await policyAndKudos(ctx, hit, s);
    await survey(ctx, hit, s);
    const v = await must(hit(s.owner, "GET", "/v1/audit-events/verify"),
      200);
    expect(v.ok).toBe(true);
    const data = JSON.stringify(await ctx.deps.db.query(
      "SELECT data FROM audit_events"));
    for (const x of ["6666.01", "666601", "CALIB-SENTINEL",
      "PEER-SENTINEL", "KUDOS-FLOW", "Recommend"]) {
      expect(data, x).not.toContain(x);
    }
  });
});
