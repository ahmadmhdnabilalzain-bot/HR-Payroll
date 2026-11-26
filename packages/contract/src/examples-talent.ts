import { IDS } from "./examples-people";
import { SUCCESSION_NOTE } from "./skills";
import { TALENT_DEFAULTS, TALENT_DEFAULTS_NOTE } from "./talent-settings";

/** Example ids for Plan 10's records. All invented. */
export const TALENT_IDS = {
  scale: "00000000-0000-4000-8000-000000000a01",
  skill: "00000000-0000-4000-8000-000000000a02",
  succession: "00000000-0000-4000-8000-000000000a03",
  objective: "00000000-0000-4000-8000-000000000a04",
  kpi: "00000000-0000-4000-8000-000000000a05",
  reading: "00000000-0000-4000-8000-000000000a06",
} as const;

const AT = "2026-03-01T08:00:00Z";

const scale = {
  id: TALENT_IDS.scale, name: "Five levels",
  levels: [
    { value: 1, label: "Needs improvement" },
    { value: 2, label: "Developing" },
    { value: 3, label: "Meets expectations" },
    { value: 4, label: "Exceeds expectations" },
    { value: 5, label: "Outstanding" },
  ],
  status: "active", inUse: false, createdAt: AT,
};

const skill = { id: TALENT_IDS.skill, name: "Excel", nameAr: null,
  category: "Office", status: "active" };

const person = { employeeId: IDS.employee, name: "Example Person" };

const succession = {
  id: TALENT_IDS.succession, title: "Finance lead", incumbent: null,
  departmentId: IDS.department,
  requiredSkills: [{ skillId: TALENT_IDS.skill, level: 4 }],
  candidates: [{ ...person, readiness: "ready-1-2-years", note: null,
    gaps: [{ skillId: TALENT_IDS.skill, required: 4, confirmed: 3 }] }],
  coverage: "at-risk", status: "active", updatedAt: AT,
  note: SUCCESSION_NOTE,
};

const orgChart = { asOf: "2026-03-01", roots: [IDS.employee],
  nodes: [{ employeeId: IDS.employee, fullName: "Example Person",
    fullNameAr: null, jobTitle: "Clerk", departmentId: IDS.department,
    departmentName: "Ops", managerId: null, directReportCount: 0,
    depth: 0 }], brokenLinks: [] };

const kpiSummary = { id: TALENT_IDS.kpi, title: "Invoices sent",
  unit: "count", direction: "increase", baseline: "0", target: "200",
  current: "50", progress: 25, owner: person,
  objectiveId: TALENT_IDS.objective, goalId: null,
  period: { year: 2026, quarter: 1 }, status: "active",
  lastReadingOn: "2026-03-01" };

const kpi = { ...kpiSummary, readings: [{ id: TALENT_IDS.reading,
  value: "50", asOf: "2026-03-01", note: null, authorUserId: IDS.user,
  at: AT }], createdBy: IDS.user, createdAt: AT };

const objective = { id: TALENT_IDS.objective, title: "Grow revenue",
  description: null, level: "company", departmentId: null,
  employeeId: null, owner: null, period: { year: 2026, quarter: 1 },
  parentId: null, status: "active", progress: 25,
  keyResults: [kpiSummary], createdBy: IDS.user, createdAt: AT };

/** One valid example per Plan 10 response schema. */
export const TALENT_EXAMPLES: Readonly<Record<string, unknown>> = {
  TalentSettings: { ...TALENT_DEFAULTS, version: 0,
    note: TALENT_DEFAULTS_NOTE },
  RatingScale: scale,
  RatingScaleList: { items: [scale] },
  OrgChart: orgChart,
  Skill: skill,
  SkillList: { items: [skill] },
  EmployeeSkill: { employeeId: IDS.employee, skillId: TALENT_IDS.skill,
    selfLevel: 3, confirmedLevel: null, confirmedBy: null, updatedAt: AT },
  SkillsMatrix: { scale: scale.levels, skills: [skill], rows: [{
    employeeId: IDS.employee, name: "Example Person",
    departmentId: IDS.department, jobTitle: "Clerk", levels: [{
      skillId: TALENT_IDS.skill, selfLevel: 3, confirmedLevel: null }] }] },
  SuccessionPlan: succession,
  SuccessionPlanList: { items: [succession] },
  Objective: objective,
  ObjectiveList: { items: [objective] },
  Kpi: kpi,
  KpiList: { items: [kpiSummary] },
};
