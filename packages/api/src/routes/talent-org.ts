import type { OrgChart } from "@payroll/contract";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { co, today } from "../talent/ctx";
import { buildOrgChart } from "../talent/org-chart";
import { people } from "../talent/people";
import {
  createSkill,
  listSkills,
  putEmployeeSkill,
  skillsMatrix,
  updateSkill,
} from "../talent/skills";
import {
  createPlan,
  getPlan,
  listPlans,
  updatePlan,
} from "../talent/succession";

/** Every member sees the projection of active employees (Ruling 24). */
async function orgChart(ctx: ReqCtx<unknown, { rootId?: string }>)
  : Promise<OrgChart> {
  const asOf = today(ctx);
  const rows = (await people(ctx.tx, co(ctx), asOf)).map((p) => ({
    employeeId: p.employeeId, fullName: p.fullName,
    fullNameAr: p.fullNameAr, jobTitle: p.jobTitle,
    departmentId: p.departmentId, departmentName: p.departmentName,
    managerId: p.managerId, active: p.active }));
  const tree = buildOrgChart(rows, ctx.query.rootId);
  if (ctx.query.rootId !== undefined && tree.nodes.length === 0) {
    throw new ApiError("NOT_FOUND");
  }
  return { asOf, ...tree };
}

/** Plan 10 Task 2: org chart, skills matrix, succession. */
export function registerTalentOrgRoutes(app: App, deps: AppDeps) {
  register(app, deps, "getOrgChart", orgChart);
  register(app, deps, "listSkills", listSkills);
  register(app, deps, "createSkill", createSkill);
  register(app, deps, "updateSkill", updateSkill);
  register(app, deps, "putEmployeeSkill", putEmployeeSkill);
  register(app, deps, "getSkillsMatrix", skillsMatrix);
  register(app, deps, "listSuccessionPlans", listPlans);
  register(app, deps, "createSuccessionPlan", createPlan);
  register(app, deps, "getSuccessionPlan", getPlan);
  register(app, deps, "updateSuccessionPlan", updatePlan);
}
