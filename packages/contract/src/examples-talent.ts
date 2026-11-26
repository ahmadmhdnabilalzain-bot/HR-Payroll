import { IDS } from "./examples-people";
import { SUCCESSION_NOTE } from "./skills";
import { TALENT_DEFAULTS, TALENT_DEFAULTS_NOTE } from "./talent-settings";

/** Example ids for Plan 10's records. All invented. */
export const TALENT_IDS = {
  scale: "00000000-0000-4000-8000-000000000a01",
  skill: "00000000-0000-4000-8000-000000000a02",
  succession: "00000000-0000-4000-8000-000000000a03",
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
};
