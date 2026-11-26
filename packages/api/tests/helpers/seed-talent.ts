import { TALENT_DEFAULTS } from "@payroll/contract";
import type { App } from "../../src/http/context";
import type { Seeded, SeedUser } from "./seed";
import { addMember } from "./seed-hr";
import { call, fakePdf, upload, type Clock } from "./test-app";

type Ctx = { app: App; clock: Clock };

/** What `seedTalent` made; later Plan 10 tasks add fields. */
export interface TalentSeeded {
  /** A five-level scale (1 to 5), the company's skill scale. */
  scaleId: string;
  /** Skill "Excel". */
  skillId: string;
  /** A succession plan with report as a candidate (owner and hr). */
  successionId: string;
  /** A company objective for 2026 Q1 (visible to everyone). */
  objectiveId: string;
  /** An employee-level KPI owned by report (baseline 0, target 200). */
  kpiId: string;
  /** An open cycle (peers on, maxPeers 3, q1 rating, q2 text). */
  cycleId: string;
  /** report's appraisal in it (manager: the seeded manager). */
  appraisalId: string;
  /** Three peers with logins, nominated on that appraisal. */
  peers: Peer[];
  /** The seeded cycle, closed: report's final 4 (CALIB_SENTINEL). */
  closedCycleId: string;
  /** report's bonus proposal, edited to BONUS_SENTINEL (owner, hr). */
  proposalId: string;
  /** Course "Fire safety" (validity 12 months). */
  courseId: string;
  /** All staff, due within 30 days (a company rule). */
  requirementId: string;
  /** Kudos from the manager to the employee user. */
  kudosId: string;
  /** A policy for all staff that asks for acknowledgement. */
  libraryId: string;
  /** A closed all-staff survey with one response (the employee's). */
  surveyId: string;
}

/** A pulse survey, answered by the employee user, then closed. */
async function seedSurvey(ctx: Ctx, s: Seeded) {
  const hit = talentHit(ctx, s);
  const v = await must(hit(s.hr, "POST", "/v1/surveys", { title: "Pulse",
    questions: [{ id: "q1", text: "Recommend us?", kind: "enps" }],
    audience: { allStaff: true, departmentIds: [], employeeIds: [],
      roles: [] } }), 201);
  await must(hit(s.hr, "POST", `/v1/surveys/${v.id}/open`), 200);
  await must(hit(s.employee, "POST", `/v1/surveys/${v.id}/responses`,
    { answers: [{ questionId: "q1", value: 7 }] }), 201);
  await must(hit(s.hr, "POST", `/v1/surveys/${v.id}/close`), 200);
  return v.id as string;
}

/** A policy document and one kudos. */
async function seedPolicyKudos(ctx: Ctx, s: Seeded) {
  const hit = talentHit(ctx, s);
  const f = await upload(ctx.app, s.hr.token, s.companyId, "policy.pdf",
    fakePdf("policy"));
  const d = await must(hit(s.hr, "POST", "/v1/library", { title: "Leave",
    category: "policy", fileId: f.id, requiresAck: true, audience: {
      allStaff: true, departmentIds: [], employeeIds: [], roles: [] } }),
  201);
  const k = await must(hit(s.manager, "POST", "/v1/kudos", {
    recipientEmployeeIds: [s.emp.report], message: "Great close",
    value: "Ownership" }), 201);
  return { kudosId: k.id as string, libraryId: d.id as string };
}

/** Course and requirement for every member (company rule). */
export async function seedTraining(ctx: Ctx, s: Seeded) {
  const hit = talentHit(ctx, s);
  const course = await must(hit(s.hr, "POST", "/v1/courses", {
    title: "Fire safety", deliveryMode: "in-person",
    certificateValidityMonths: 12 }), 201);
  const req = await must(hit(s.hr, "POST", "/v1/training-requirements", {
    courseId: course.id, dueWithinDays: 30, renewEveryMonths: 12,
    audience: { allStaff: true, departmentIds: [], jobTitles: [],
      employeeIds: [] } }), 201);
  return { courseId: course.id as string, requirementId: req.id as string };
}

/** The edited bonus amount: owner and hr only. */
export const BONUS_SENTINEL = "6666.01";

/** The seed's bonus plan: ratings 1..5, April 2026, HALF_UP. */
export const SEED_PLAN = {
  bpsByRating: [{ rating: 1, bps: 0 }, { rating: 2, bps: 0 },
    { rating: 3, bps: 5000 }, { rating: 4, bps: 10000 },
    { rating: 5, bps: 15000 }],
  rounding: "HALF_UP", payPeriod: { year: 2026, month: 4 },
  label: "2026 H1 bonus" };

/** Plan, generate, and edit report's proposal to the sentinel. */
async function seedBonus(ctx: Ctx, s: Seeded, cycleId: string) {
  const hit = talentHit(ctx, s);
  await must(hit(s.owner, "PUT", `/v1/appraisal-cycles/${cycleId}/bonus-plan`,
    SEED_PLAN), 200);
  const g = await must(hit(s.hr, "POST",
    `/v1/appraisal-cycles/${cycleId}/bonus-proposals`), 200);
  const mine = g.created.find((p: { employee: { employeeId: string } }) =>
    p.employee.employeeId === s.emp.report);
  await must(hit(s.hr, "PATCH", `/v1/bonus-proposals/${mine.id}`,
    { amount: BONUS_SENTINEL, reason: "Rounded by HR" }), 200);
  return mine.id as string;
}

/** A calibration reason: owner and hr only. */
export const CALIB_SENTINEL = "CALIB-SENTINEL";

/** Calibrates (no copy), sets finals (report 4, others 3), closes. */
export async function closeSeeded(ctx: Ctx, s: Seeded, cycleId: string,
  appraisals: Map<string, string>) {
  const hit = talentHit(ctx, s);
  await must(hit(s.hr, "POST", `/v1/appraisal-cycles/${cycleId}/calibrate`,
    { copyManagerRatings: false }), 200);
  for (const [emp, id] of appraisals) {
    const own = emp === s.emp.report;
    await must(hit(s.hr, "PUT", `/v1/appraisals/${id}/final-rating`, {
      rating: own ? 4 : 3, reason: own ? CALIB_SENTINEL : "Agreed" }), 200);
  }
  await must(hit(s.owner, "POST", `/v1/appraisal-cycles/${cycleId}/close`),
    200);
}

export interface Peer extends SeedUser {
  employeeId: string;
}

/** Peers: active employees with an employee login each. */
export async function addPeers(ctx: Ctx, s: Seeded, n: number,
  tag: string): Promise<Peer[]> {
  const out: Peer[] = [];
  for (let i = 1; i <= n; i++) {
    const e = await must(call(ctx.app, s.owner.token, s.companyId, "POST",
      "/v1/employees", { number: `P-${tag}-${i}`,
        fullName: `Peer ${tag} ${i}`, jobTitle: "Clerk", nationality: "IN",
        workerClass: "expat-full-time", joiningDate: "2020-01-01" }), 201);
    const u = await addMember(ctx, s,
      `peer.${tag}.${i}.${s.companyId.slice(-4)}@example.com`, "employee",
      e.id);
    out.push({ ...u, employeeId: e.id });
  }
  return out;
}

export const QUESTIONS = [
  { id: "q1", text: "Quality of work", kind: "rating",
    appliesTo: ["self", "manager", "peer"] },
  { id: "q2", text: "Main achievement", kind: "text",
    appliesTo: ["self", "manager"] },
];

/** A draft cycle body for 2026 H1 on the given scale. */
export function cycleBody(scaleId: string,
  extra: Record<string, unknown> = {}) {
  return { name: "2026 H1", periodStart: "2026-01-01",
    periodEnd: "2026-06-30", ratingScaleId: scaleId, selfReview: true,
    peerReview: { enabled: true, maxPeers: 3 }, questions: QUESTIONS,
    participants: { allActive: true }, ...extra };
}

/** Creates and opens a cycle; returns its id and appraisal ids. */
export async function openCycle(ctx: Ctx, s: Seeded, scaleId: string,
  extra: Record<string, unknown> = {}) {
  const hit = talentHit(ctx, s);
  const c = await must(hit(s.hr, "POST", "/v1/appraisal-cycles",
    cycleBody(scaleId, extra)), 201);
  await must(hit(s.hr, "POST", `/v1/appraisal-cycles/${c.id}/open`), 200);
  const l = await must(hit(s.hr, "GET",
    `/v1/appraisals?cycleId=${c.id}`), 200);
  const by = new Map<string, string>(l.items.map((a: { id: string;
    employee: { employeeId: string } }) => [a.employee.employeeId, a.id]));
  return { cycleId: c.id as string, appraisals: by };
}

export async function must(p: Promise<{ status: number; text: string;
  body: any }>, want: number) {
  const r = await p;
  if (r.status !== want) throw new Error(`${r.status} ${r.text}`);
  return r.body;
}

export const FIVE_LEVELS = [
  { value: 1, label: "Needs improvement" },
  { value: 2, label: "Developing" },
  { value: 3, label: "Meets expectations" },
  { value: 4, label: "Exceeds expectations" },
  { value: 5, label: "Outstanding" },
];

/** A request helper bound to one company. */
export function talentHit(ctx: Ctx, s: Seeded) {
  return (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
}

/** A succession note: owner and hr only. */
export const READINESS_SENTINEL = "READINESS-SENTINEL";

/** Plan 10 fixtures on top of `seedCompany`. */
export async function seedTalent(ctx: Ctx, s: Seeded)
  : Promise<TalentSeeded> {
  const hit = talentHit(ctx, s);
  const scale = await must(hit(s.hr, "POST", "/v1/rating-scales",
    { name: "Five levels", levels: FIVE_LEVELS }), 201);
  const skill = await must(hit(s.hr, "POST", "/v1/skills",
    { name: "Excel" }), 201);
  const cur = await must(hit(s.owner, "GET", "/v1/talent-settings"), 200);
  await must(hit(s.owner, "PUT", "/v1/talent-settings", {
    ...TALENT_DEFAULTS, version: cur.version, skillScaleId: scale.id,
    companyValues: ["Ownership", "Care"] }), 200);
  const plan = await must(hit(s.hr, "POST", "/v1/succession-plans", {
    title: "Seed lead", requiredSkills: [{ skillId: skill.id, level: 4 }],
    candidates: [{ employeeId: s.emp.report, readiness: "ready-later",
      note: READINESS_SENTINEL }] }), 201);
  const obj = await must(hit(s.hr, "POST", "/v1/objectives", {
    title: "Grow revenue", level: "company",
    period: { year: 2026, quarter: 1 } }), 201);
  const kpi = await must(hit(s.employee, "POST", "/v1/kpis", {
    title: "Invoices sent", unit: "count", direction: "increase",
    baseline: "0", target: "200", period: { year: 2026, quarter: 1 } }),
  201);
  const peers = await addPeers(ctx, s, 3, "seed");
  const cyc = await openCycle(ctx, s, scale.id);
  const appraisalId = cyc.appraisals.get(s.emp.report)!;
  await must(hit(s.manager, "PUT", `/v1/appraisals/${appraisalId}/peers`,
    { peerEmployeeIds: peers.map((p) => p.employeeId) }), 200);
  await closeSeeded(ctx, s, cyc.cycleId, cyc.appraisals);
  return { scaleId: scale.id, skillId: skill.id, successionId: plan.id,
    objectiveId: obj.id, kpiId: kpi.id, cycleId: cyc.cycleId, appraisalId,
    peers, closedCycleId: cyc.cycleId,
    proposalId: await seedBonus(ctx, s, cyc.cycleId),
    ...await seedTraining(ctx, s), ...await seedPolicyKudos(ctx, s),
    surveyId: await seedSurvey(ctx, s) };
}
