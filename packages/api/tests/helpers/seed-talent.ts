import { TALENT_DEFAULTS } from "@payroll/contract";
import type { App } from "../../src/http/context";
import type { Seeded, SeedUser } from "./seed";
import { call, type Clock } from "./test-app";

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
  return { scaleId: scale.id, skillId: skill.id, successionId: plan.id,
    objectiveId: obj.id, kpiId: kpi.id };
}
