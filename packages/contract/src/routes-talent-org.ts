import { OrgChart, OrgChartQuery } from "./org";
import { IdParams } from "./primitives";
import { ALL_ROLES, PAYROLL, ten, type RouteDef } from "./route-def";
import {
  EmployeeSkill,
  EmployeeSkillParams,
  EmployeeSkillPut,
  Skill,
  SkillCreate,
  SkillList,
  SkillsMatrix,
  SkillsMatrixQuery,
  SkillUpdate,
  SuccessionPlan,
  SuccessionPlanCreate,
  SuccessionPlanList,
  SuccessionPlanUpdate,
} from "./skills";

const one = { params: IdParams };

/** Plan 10 Task 2: org chart, skills matrix, succession. */
export const TALENT_ORG_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "getOrgChart", method: "GET", path: "/v1/org-chart",
    query: OrgChartQuery, response: OrgChart }),
  ten(ALL_ROLES, { id: "listSkills", method: "GET", path: "/v1/skills",
    response: SkillList }),
  ten(PAYROLL, { id: "createSkill", method: "POST", path: "/v1/skills",
    body: SkillCreate, response: Skill, status: 201 }),
  ten(PAYROLL, { id: "updateSkill", method: "PATCH",
    path: "/v1/skills/{id}", ...one, body: SkillUpdate, response: Skill }),
  ten(ALL_ROLES, { id: "putEmployeeSkill", method: "PUT",
    path: "/v1/employees/{id}/skills/{skillId}",
    params: EmployeeSkillParams, body: EmployeeSkillPut,
    response: EmployeeSkill }),
  ten(ALL_ROLES, { id: "getSkillsMatrix", method: "GET",
    path: "/v1/skills-matrix", query: SkillsMatrixQuery,
    response: SkillsMatrix }),
  ten(PAYROLL, { id: "listSuccessionPlans", method: "GET",
    path: "/v1/succession-plans", response: SuccessionPlanList }),
  ten(PAYROLL, { id: "createSuccessionPlan", method: "POST",
    path: "/v1/succession-plans", body: SuccessionPlanCreate,
    response: SuccessionPlan, status: 201 }),
  ten(PAYROLL, { id: "getSuccessionPlan", method: "GET",
    path: "/v1/succession-plans/{id}", ...one, response: SuccessionPlan }),
  ten(PAYROLL, { id: "updateSuccessionPlan", method: "PATCH",
    path: "/v1/succession-plans/{id}", ...one, body: SuccessionPlanUpdate,
    response: SuccessionPlan }),
];
