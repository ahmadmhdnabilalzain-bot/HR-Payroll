import { TALENT_DEFAULTS } from "@payroll/contract";
import type { Hitter } from "./conformance-time";

/** The caller's inputs; the employee of earlier flows has left. */
export interface TalentFlowIn {
  hit: Hitter;
  owner: string;
  owner2: string;
  c: string;
}

export interface TalentFlowCtx extends TalentFlowIn {
  /** A fresh employee user and its employee record. */
  emp: string;
  employeeId: string;
}

/** A new active employee with an employee login. */
async function staff(f: TalentFlowIn, n: number) {
  const { hit, owner, c } = f;
  const e = await hit("createEmployee", owner, c, {}, { number: `T-${n}`,
    fullName: `Talent ${n}`, jobTitle: "Clerk", nationality: "IN",
    workerClass: "expat-full-time", joiningDate: "2020-01-01" });
  const inv = await hit("inviteUser", owner, c, {}, {
    email: `talent${n}@example.com`, role: "employee",
    employeeId: e.body.id });
  const acc = await hit("acceptInvite", null, null, {}, {
    setupToken: inv.body.setupToken, password: "correct horse battery " +
      "staple", displayName: `Talent ${n}` });
  return { id: e.body.id as string, token: acc.body.token as string };
}

const LEVELS = [{ value: 1, label: "Low" }, { value: 2, label: "Mid" },
  { value: 3, label: "High" }];

/** Task 1: settings and scales. Returns the scale id. */
async function settingsFlow(f: TalentFlowCtx): Promise<string> {
  const { hit, owner, emp, c } = f;
  await hit("getTalentSettings", owner, c);
  const s = await hit("createRatingScale", owner, c, {}, { name: "Three",
    levels: LEVELS });
  await hit("updateRatingScale", owner, c, { id: s.body.id },
    { name: "Three levels" });
  await hit("listRatingScales", emp, c);
  await hit("putTalentSettings", owner, c, {}, { ...TALENT_DEFAULTS,
    version: 0, skillScaleId: s.body.id, companyValues: ["Ownership"] });
  return s.body.id as string;
}

/** Task 2: org chart, skills, succession. Returns the skill id. */
async function orgFlow(f: TalentFlowCtx): Promise<string> {
  const { hit, owner, emp, c, employeeId } = f;
  await hit("getOrgChart", emp, c);
  const k = await hit("createSkill", owner, c, {}, { name: "Excel" });
  await hit("updateSkill", owner, c, { id: k.body.id }, { category: "IT" });
  await hit("listSkills", emp, c);
  await hit("putEmployeeSkill", emp, c, { id: employeeId,
    skillId: k.body.id }, { selfLevel: 2 });
  await hit("getSkillsMatrix", emp, c);
  const p = await hit("createSuccessionPlan", owner, c, {}, {
    title: "Lead", requiredSkills: [{ skillId: k.body.id, level: 3 }],
    candidates: [{ employeeId, readiness: "ready-later" }] });
  await hit("updateSuccessionPlan", owner, c, { id: p.body.id },
    { title: "Team lead" });
  await hit("getSuccessionPlan", owner, c, { id: p.body.id });
  await hit("listSuccessionPlans", owner, c);
  return k.body.id as string;
}

/** Task 3: objectives and KPIs. */
async function okrFlow(f: TalentFlowCtx): Promise<void> {
  const { hit, owner, emp, c } = f;
  const period = { year: 2026, quarter: 1 };
  const o = await hit("createObjective", owner, c, {}, {
    title: "Grow", level: "company", period });
  await hit("updateObjective", owner, c, { id: o.body.id },
    { description: "More" });
  const k = await hit("createKpi", emp, c, {}, { title: "Calls",
    unit: "count", direction: "increase", baseline: "0", target: "10",
    objectiveId: o.body.id, period });
  await hit("updateKpi", emp, c, { id: k.body.id }, { target: "20" });
  await hit("addKpiReading", emp, c, { id: k.body.id }, { value: "5",
    asOf: "2026-02-01" });
  await hit("getKpi", emp, c, { id: k.body.id });
  await hit("listKpis", emp, c);
  await hit("getObjective", emp, c, { id: o.body.id });
  await hit("listObjectives", emp, c);
}

/** Task 4: a cycle, a self review and a peer review. */
async function appraisalFlow(f: TalentFlowCtx, scaleId: string) {
  const { hit, owner, emp, c } = f;
  const peer = await staff(f, 2);
  const cy = await hit("createAppraisalCycle", owner, c, {}, {
    name: "H1", periodStart: "2026-01-01", periodEnd: "2026-06-30",
    ratingScaleId: scaleId, selfReview: true,
    peerReview: { enabled: true, maxPeers: 2 },
    questions: [{ id: "q1", text: "Quality", kind: "rating",
      appliesTo: ["self", "manager", "peer"] }],
    participants: { allActive: true } });
  const id = cy.body.id as string;
  await hit("updateAppraisalCycle", owner, c, { id }, { name: "2026 H1" });
  await hit("listAppraisalCycles", emp, c);
  await hit("getAppraisalCycle", emp, c, { id });
  await hit("openAppraisalCycle", owner, c, { id });
  const l = await hit("listAppraisals", emp, c, {}, undefined,
    { query: `?cycleId=${id}` });
  const a = l.body.items[0].id as string;
  await hit("nominatePeers", owner, c, { id: a },
    { peerEmployeeIds: [peer.id] });
  const answers = [{ questionId: "q1", rating: 2 }];
  await hit("saveReview", emp, c, { id: a, kind: "self" },
    { submit: true, answers });
  await hit("saveReview", peer.token, c, { id: a, kind: "peer" },
    { submit: true, answers });
  await hit("listMyPeerReviews", peer.token, c);
  await hit("getAppraisal", emp, c, { id: a });
  await calibrationFlow(f, id, a);
  return { cycleId: id, appraisalId: a };
}

/** Task 5: calibrate with copy, set the final, close. */
async function calibrationFlow(f: TalentFlowCtx, id: string, a: string) {
  const { hit, owner, c } = f;
  await hit("startCalibration", owner, c, { id },
    { copyManagerRatings: true });
  await hit("getCalibration", owner, c, { id });
  await hit("setFinalRating", owner, c, { id: a },
    { rating: 2, reason: "Agreed in calibration" });
  const all = await hit("listAppraisals", owner, c, {}, undefined,
    { query: `?cycleId=${id}` });
  for (const x of all.body.items as { id: string }[]) {
    if (x.id === a) continue;
    await hit("setFinalRating", owner, c, { id: x.id },
      { rating: 1, reason: "Agreed" });
  }
  await hit("closeAppraisalCycle", owner, c, { id });
}

/** One happy-path call per Plan 10 route, in a working order. */
export async function talentFlow(fin: TalentFlowIn): Promise<void> {
  const me = await staff(fin, 1);
  const f: TalentFlowCtx = { ...fin, emp: me.token, employeeId: me.id };
  const scaleId = await settingsFlow(f);
  await orgFlow(f);
  await okrFlow(f);
  await appraisalFlow(f, scaleId);
}
