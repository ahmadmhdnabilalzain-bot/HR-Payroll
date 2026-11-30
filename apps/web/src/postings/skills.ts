/**
 * The skills a job asks for, from a fixed table (fictional, kept by HR
 * in the demo). The demo has no CV parsing and no skill tags on people:
 * a person's skills are those of the last role they held, so the match
 * is the same for everyone and can be checked by reading this table.
 */
export const SKILL_IDS = ["clients", "sales", "credit", "modelling",
  "risk", "payments", "reconciliation", "service", "cash", "aml",
  "reporting", "controls", "people", "systems", "security",
  "leadership"] as const;

export type SkillId = (typeof SKILL_IDS)[number];

const DEPT: Readonly<Record<string, readonly SkillId[]>> = {
  "dept-corp": ["clients", "sales", "credit"],
  "dept-credit": ["credit", "modelling", "risk"],
  "dept-ops": ["payments", "reconciliation", "controls"],
  "dept-retail": ["service", "cash", "sales"],
  "dept-compliance": ["aml", "risk", "reporting"],
  "dept-fin": ["reporting", "reconciliation", "controls"],
  "dept-hr": ["people", "reporting"],
  "dept-it": ["systems", "security"],
  "dept-exec": ["leadership", "risk"],
};

const JOB: Readonly<Record<string, readonly SkillId[]>> = {
  "relationship-officer": ["clients", "sales", "service"],
  "relationship-manager": ["clients", "sales", "credit"],
  "credit-analyst": ["credit", "modelling", "risk"],
  "operations-officer": ["payments", "reconciliation", "controls"],
  "aml-analyst": ["aml", "risk", "reporting"],
  "systems-engineer": ["systems", "security"],
  "teller": ["service", "cash"],
};

/** The skills of a job: its own line, else its department's. */
export const skillsOf = (jobKey: string, departmentId: string)
  : readonly SkillId[] => JOB[jobKey] ?? DEPT[departmentId] ?? [];
